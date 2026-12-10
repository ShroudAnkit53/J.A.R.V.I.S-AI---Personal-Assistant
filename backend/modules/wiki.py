"""Look up information about a person / notable personality.

Primary source: Gemini with multi-key pool & failover (so it can answer
confidently about anyone it knows). Wikipedia is queried in parallel to attach
a thumbnail image + source link, and serves as an instant fallback if Gemini
is unavailable or all API keys are exhausted.
"""
import asyncio
import urllib.parse
import httpx

from . import gemini_client

WIKI_HEADERS = {
    "User-Agent": "JARVIS-AI-Assistant/1.0 (https://github.com/jarvis; jarvis@local.dev)"
}


async def _wiki_metadata(name: str) -> dict:
    """Thumbnail/url/extract lookup. Never raises; returns {} if nothing found.
    The `extract` here also serves as a fallback answer if Gemini fails or is blocked."""
    async with httpx.AsyncClient(timeout=8, follow_redirects=True, headers=WIKI_HEADERS) as client:
        try:
            # 1. Search Wikipedia first to find the canonical page title
            search = await client.get(
                "https://en.wikipedia.org/w/api.php",
                params={"action": "query", "list": "search", "srsearch": name, "format": "json"},
            )
            target_title = None
            if search.status_code == 200:
                results = search.json().get("query", {}).get("search", [])
                if results:
                    target_title = results[0]["title"]

            title_to_fetch = target_title or name
            encoded_title = urllib.parse.quote(title_to_fetch.replace(" ", "_"))
            r = await client.get(f"https://en.wikipedia.org/api/rest_v1/page/summary/{encoded_title}")

            if r.status_code != 200 and target_title and target_title != name:
                encoded_fallback = urllib.parse.quote(name.replace(" ", "_"))
                r = await client.get(f"https://en.wikipedia.org/api/rest_v1/page/summary/{encoded_fallback}")

            if r.status_code == 200:
                data = r.json()
                if data.get("type") != "disambiguation":
                    return {
                        "title": data.get("title"),
                        "thumbnail": (data.get("thumbnail") or {}).get("source"),
                        "url": (data.get("content_urls") or {}).get("desktop", {}).get("page"),
                        "extract": data.get("extract", ""),
                    }
            return {}
        except Exception as e:
            print(f"[wiki.py] Wikipedia lookup error for '{name}': {e}")
            return {}


async def _gemini_person_summary(name: str) -> dict:
    """Ask Gemini via gemini_client with multi-key pool and automatic quota failover."""
    prompt = (
        f"In 2-3 concise sentences, tell me who \"{name}\" is: their field, why they're "
        "known, and one notable achievement or fact. If this is not a real, identifiable "
        "person, say clearly that you don't recognize the name instead of guessing."
    )
    system_instruction = "You are a factual biography assistant. Be concise and accurate."

    res = await gemini_client.generate_content(
        prompt=prompt,
        system_instruction=system_instruction,
        max_output_tokens=700,
        thinking_level="low",
        timeout=15.0,
    )

    if res.get("ok"):
        return {"found": True, "extract": res["text"], "key_index": res.get("key_index")}
    
    return {
        "found": False,
        "reason": res.get("reason", "unknown"),
        "error": res.get("error", ""),
        "extract": "",
    }


async def get_person_summary(name: str) -> dict:
    name = name.strip()
    gemini_result, meta = await asyncio.gather(
        _gemini_person_summary(name), _wiki_metadata(name)
    )

    found = gemini_result["found"]
    extract = gemini_result.get("extract", "")

    # If Gemini succeeded
    if found and extract:
        pass
    # If Gemini failed/rate-limited/blocked, fallback to Wikipedia summary
    elif meta.get("extract"):
        found = True
        extract = meta["extract"]
        print(f"[wiki.py] Used Wikipedia extract fallback for '{name}'.")
    else:
        found = False
        extract = f"I couldn't find information about {name}."

    return {
        "found": found,
        "title": meta.get("title") or name.title(),
        "description": "",
        "extract": extract,
        "thumbnail": meta.get("thumbnail"),
        "url": meta.get("url"),
    }