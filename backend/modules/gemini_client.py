"""Gemini API client with multi-key pooling and automatic quota failover.

Collects all Gemini API keys configured in backend/.env:
- GEMINI_API_KEY
- GEMINI_API_KEY_1, GEMINI_API_KEY_2, GEMINI_API_KEY_3, GEMINI_API_KEY_4, ...
- GEMINI_API_KEYS (comma or newline separated)

When a key hits quota limits (HTTP 429 / RESOURCE_EXHAUSTED), it automatically
rotates to the next key and retries seamlessly.
"""
import os
import re
import asyncio
import httpx
from dotenv import load_dotenv

load_dotenv()

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
_active_key_index = 0
_lock = asyncio.Lock()


def get_api_keys() -> list[str]:
    """Extract and deduplicate all non-empty Gemini API keys from environment."""
    load_dotenv(override=True)
    keys = []

    # 1. GEMINI_API_KEYS list
    multi = os.getenv("GEMINI_API_KEYS", "")
    if multi:
        for k in re.split(r"[,;\n\r\t]+", multi):
            k = k.strip().strip('"\'')
            if k and k not in keys:
                keys.append(k)

    # 2. GEMINI_API_KEY (single or comma-separated)
    main_key = os.getenv("GEMINI_API_KEY", "")
    if main_key:
        for k in re.split(r"[,;\n\r\t]+", main_key):
            k = k.strip().strip('"\'')
            if k and k not in keys:
                keys.append(k)

    # 3. Numbered keys GEMINI_API_KEY_1 .. GEMINI_API_KEY_99
    # Sort numbered keys so order is deterministic
    numbered_keys = []
    for var_name, val in os.environ.items():
        m = re.match(r"^GEMINI_API_KEY_(\d+)$", var_name, re.IGNORECASE)
        if m and val:
            idx = int(m.group(1))
            val_clean = val.strip().strip('"\'')
            if val_clean:
                numbered_keys.append((idx, val_clean))

    numbered_keys.sort(key=lambda x: x[0])
    for _, val_clean in numbered_keys:
        if val_clean not in keys:
            keys.append(val_clean)

    return keys


def _is_quota_or_auth_error(status_code: int, response_json: dict) -> bool:
    """Check if the response indicates rate limiting, quota exhaustion, or key failure."""
    if status_code in (429, 403, 401):
        return True
    error = response_json.get("error", {})
    code = error.get("code")
    status = error.get("status", "")
    msg = error.get("message", "").lower()

    if code in (429, 403, 401) or status in ("RESOURCE_EXHAUSTED", "PERMISSION_DENIED"):
        return True
    if any(term in msg for term in ["quota", "rate limit", "exceeded", "resource_exhausted", "api key"]):
        return True

    return False


async def generate_content(
    prompt: str,
    system_instruction: str = "",
    max_output_tokens: int = 700,
    thinking_level: str = "low",
    timeout: float = 15.0,
) -> dict:
    """Calls Gemini with automatic key rotation across all configured keys.

    Returns:
      {"ok": True, "text": "..."} or
      {"ok": False, "error": "...", "reason": "no_api_key" | "all_quota_exceeded" | "api_error" | "empty_response"}
    """
    global _active_key_index

    keys = get_api_keys()
    if not keys:
        return {
            "ok": False,
            "text": "",
            "reason": "no_api_key",
            "error": "No GEMINI_API_KEY configured in backend/.env.",
        }

    model = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    payload = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "maxOutputTokens": max_output_tokens,
            "thinkingConfig": {"thinkingLevel": thinking_level},
        },
    }
    if system_instruction:
        payload["system_instruction"] = {
            "parts": [{"text": system_instruction}]
        }

    total_keys = len(keys)
    attempts = 0

    async with httpx.AsyncClient(timeout=timeout) as client:
        while attempts < total_keys:
            async with _lock:
                current_idx = _active_key_index % total_keys
                current_key = keys[current_idx]

            attempts += 1
            masked_key = f"{current_key[:8]}...{current_key[-4:]}" if len(current_key) > 12 else "key"

            try:
                r = await client.post(
                    url,
                    headers={
                        "x-goog-api-key": current_key,
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                data = r.json()

                if _is_quota_or_auth_error(r.status_code, data):
                    err_msg = data.get("error", {}).get("message", f"HTTP {r.status_code}")
                    print(f"[gemini] Key #{current_idx + 1} ({masked_key}) quota/error: {err_msg}")

                    # Rotate to next key
                    async with _lock:
                        if _active_key_index % total_keys == current_idx:
                            _active_key_index = (_active_key_index + 1) % total_keys
                            next_idx = _active_key_index % total_keys
                            print(f"[gemini] Switched active key to #{next_idx + 1}/{total_keys}")
                    continue

                candidates = data.get("candidates", [])
                if not candidates:
                    err_msg = data.get("error", {}).get("message")
                    if err_msg:
                        print(f"[gemini] API error from key #{current_idx + 1}: {err_msg}")
                    return {
                        "ok": False,
                        "text": "",
                        "reason": "empty_response",
                        "error": err_msg or "No response candidates returned.",
                    }

                parts = candidates[0].get("content", {}).get("parts", [])
                text = "".join(p.get("text", "") for p in parts).strip()
                if not text:
                    finish_reason = candidates[0].get("finishReason")
                    return {
                        "ok": False,
                        "text": "",
                        "reason": "empty_response",
                        "error": f"Empty response with finishReason={finish_reason}",
                    }

                return {"ok": True, "text": text, "key_index": current_idx + 1}

            except httpx.TimeoutException:
                print(f"[gemini] Timeout on key #{current_idx + 1}")
                # Try next key on timeout
                async with _lock:
                    if _active_key_index % total_keys == current_idx:
                        _active_key_index = (_active_key_index + 1) % total_keys
                continue
            except Exception as e:
                print(f"[gemini] Unexpected error on key #{current_idx + 1}: {e}")
                return {"ok": False, "text": "", "reason": "api_error", "error": str(e)}

    return {
        "ok": False,
        "text": "",
        "reason": "all_quota_exceeded",
        "error": f"All {total_keys} Gemini API key(s) exceeded quota limits.",
    }
