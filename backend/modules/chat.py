"""Fast local replies for greetings/small talk, with Gemini API multi-key pool fallback
for open-ended conversations.
"""
import datetime
from . import gemini_client


def time_based_greeting() -> str:
    hour = datetime.datetime.now().hour
    if hour < 12:
        return "Good morning"
    if hour < 17:
        return "Good afternoon"
    return "Good evening"


async def get_reply(text: str, user_name: str = "sir") -> str:
    keys = gemini_client.get_api_keys()
    if not keys:
        return (
            f"I heard: \"{text}\". I don't have a language model connected yet — "
            f"set GEMINI_API_KEY in backend/.env to let me answer open-ended questions."
        )

    system_instruction = (
        f"You are JARVIS, a concise, witty personal AI assistant addressing the user as {user_name}. "
        "Keep replies short (1-3 sentences) since they will be spoken aloud."
    )

    res = await gemini_client.generate_content(
        prompt=text,
        system_instruction=system_instruction,
        max_output_tokens=700,
        thinking_level="low",
        timeout=20.0,
    )

    if res.get("ok") and res.get("text"):
        return res["text"]

    if res.get("reason") == "all_quota_exceeded":
        return "All configured Gemini API keys have currently exceeded their rate or quota limits. Please retry in a moment."

    return "I'm having trouble reaching my language model right now."