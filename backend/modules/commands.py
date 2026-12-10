"""
Turns a single spoken utterance (which may contain several chained instructions,
e.g. "open youtube then play believer by imagine dragons") into a list of
resolvable actions, plus a spoken reply.

Design: most actions (opening a website / searching / playing a song) are executed
*client-side* in the browser (window.open), since that's where the user's browser
lives. OS-level actions (opening local apps, volume, lock) are executed here on
the backend, since that's where the assistant is "installed".
"""
import re
from urllib.parse import quote_plus

from . import os_tasks
from . import wiki

SPLIT_PATTERN = re.compile(r"\b(?:and then|then|after that|,\s*and|\band\b)\b", re.IGNORECASE)

SITE_MAP = {
    "youtube": "https://www.youtube.com",
    "google": "https://www.google.com",
    "gmail": "https://mail.google.com",
    "github": "https://github.com",
    "spotify": "https://open.spotify.com",
    "netflix": "https://www.netflix.com",
    "wikipedia": "https://www.wikipedia.org",
    "twitter": "https://twitter.com",
    "x": "https://twitter.com",
    "instagram": "https://www.instagram.com",
    "facebook": "https://www.facebook.com",
    "reddit": "https://www.reddit.com",
    "amazon": "https://www.amazon.com",
    "chatgpt": "https://chat.openai.com",
    "claude": "https://claude.ai",
}

LOCAL_APPS = ["notepad", "calculator", "file explorer", "terminal", "camera"]


def _split_utterance(text: str) -> list[str]:
    parts = [p.strip() for p in SPLIT_PATTERN.split(text) if p.strip()]
    return parts or [text.strip()]


async def _resolve_single(fragment: str) -> tuple[dict, str]:
    """Returns (action_dict_or_none, spoken_reply_piece)."""
    f = fragment.lower().strip()
    f = re.sub(r"^(please|jarvis|hey jarvis|can you|could you)\s+", "", f).strip()

    # --- play a song / video on youtube ---
    m = re.match(r"play\s+(.+)", f)
    if m:
        query = m.group(1).strip()
        url = f"https://www.youtube.com/results?search_query={quote_plus(query)}"
        return {"type": "open_url", "url": url, "autoplay_hint": True}, f"Playing {query} on YouTube."

    # --- open a known website ---
    m = re.match(r"open\s+(.+)", f)
    if m:
        target = m.group(1).strip()
        for site, url in SITE_MAP.items():
            if site in target:
                return {"type": "open_url", "url": url}, f"Opening {site.title()}."
        for app in LOCAL_APPS:
            if app in target:
                result = os_tasks.open_app(app)
                return {"type": "os_task", "detail": result}, result["message"]
        # fallback: treat as a raw URL or a google search
        if "." in target and " " not in target:
            url = target if target.startswith("http") else f"https://{target}"
            return {"type": "open_url", "url": url}, f"Opening {target}."
        url = f"https://www.google.com/search?q={quote_plus(target)}"
        return {"type": "open_url", "url": url}, f"Searching for {target}."

    # --- search for X ---
    m = re.match(r"search(?: for)?\s+(.+)", f)
    if m:
        query = m.group(1).strip()
        url = f"https://www.google.com/search?q={quote_plus(query)}"
        return {"type": "open_url", "url": url}, f"Searching for {query}."

    # --- who is X / tell me about X ---
    m = re.match(r"(?:who is|who's|tell me about|what do you know about)\s+(.+)", f)
    if m:
        name = m.group(1).strip().rstrip("?")
        info = await wiki.get_person_summary(name)
        if info.get("found"):
            reply = info["extract"]
            return {"type": "person_info", "data": info}, reply
        return {"type": "person_info", "data": info}, info.get("extract") or f"I couldn't find reliable information about {name}."

    # --- volume ---
    m = re.match(r"(?:set )?volume(?: to)?\s+(\d+)", f)
    if m:
        level = int(m.group(1))
        result = os_tasks.set_volume(level)
        return {"type": "os_task", "detail": result}, result["message"]

    # --- lock screen ---
    if "lock" in f and "screen" in f:
        result = os_tasks.lock_screen()
        return {"type": "os_task", "detail": result}, result["message"]

    # --- diagnostics ---
    if "diagnostic" in f:
        result = os_tasks.run_diagnostics()
        return {"type": "os_task", "detail": result}, result["message"]

    # --- network status ---
    if "network" in f and ("status" in f or "stats" in f):
        result = os_tasks.network_snapshot()
        return {"type": "os_task", "detail": result}, result["message"]

    # --- battery / power status ---
    if any(k in f for k in ["battery", "power level", "charge level", "battery percent", "battery percentage", "power status"]):
        result = os_tasks.battery_status()
        return {"type": "os_task", "detail": result}, result["message"]

    # --- time / date ---
    if "time" in f and "what" in f:
        return {"type": "speak_time"}, "__TIME__"
    if "date" in f and "what" in f:
        return {"type": "speak_date"}, "__DATE__"

    # --- greetings ---
    if any(g in f for g in ["hello", "hi jarvis", "hey", "good morning", "good evening", "good afternoon"]):
        return None, "__GREETING__"

    if any(g in f for g in ["thank you", "thanks"]):
        return None, "You're welcome. Anything else?"

    return None, None  # unresolved fragment -> let the chat fallback handle it


async def process_utterance(text: str) -> dict:
    fragments = _split_utterance(text)
    actions = []
    replies = []
    unresolved = []

    for frag in fragments:
        action, reply = await _resolve_single(frag)
        if action:
            actions.append(action)
        if reply:
            replies.append(reply)
        elif reply is None:
            unresolved.append(frag)

    return {
        "actions": actions,
        "replies": replies,
        "unresolved": unresolved,
        "fragments": fragments,
    }