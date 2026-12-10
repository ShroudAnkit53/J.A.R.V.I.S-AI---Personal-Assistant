import datetime
import platform

import psutil
from dotenv import load_dotenv

load_dotenv()  # must run before importing modules/* so they see GEMINI_API_KEY at import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from modules import weather as weather_mod
from modules import wiki as wiki_mod
from modules import commands as commands_mod
from modules import chat as chat_mod
from modules import os_tasks
from modules import system_info
from modules import network_info
from modules import history as history_mod

app = FastAPI(title="JARVIS AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- schemas ----------
class CommandRequest(BaseModel):
    text: str
    user_name: str = "sir"


class PersonRequest(BaseModel):
    name: str


class VolumeRequest(BaseModel):
    level: int


class ShutdownRequest(BaseModel):
    confirm: bool = False


# ---------- basic ----------
@app.get("/api/health")
async def health():
    return {"status": "online", "system": platform.system()}


@app.get("/api/time")
async def get_time():
    now = datetime.datetime.now()
    return {"time": now.strftime("%I:%M:%S %p"), "date": now.strftime("%A, %B %d, %Y")}


# ---------- system stats (real, via psutil) ----------
@app.get("/api/stats")
async def stats():
    cpu = psutil.cpu_percent(interval=0.2)
    mem = psutil.virtual_memory()
    net = psutil.net_io_counters()
    disk = psutil.disk_usage("/")
    try:
        temps = psutil.sensors_temperatures()
        cpu_temp = None
        for entries in temps.values():
            if entries:
                cpu_temp = entries[0].current
                break
    except Exception:
        cpu_temp = None

    battery_info = None
    try:
        b = psutil.sensors_battery()
        if b is not None:
            battery_info = {
                "percent": round(b.percent),
                "power_plugged": bool(b.power_plugged),
                "secsleft": b.secsleft if b.secsleft not in (psutil.POWER_TIME_UNLIMITED, psutil.POWER_TIME_UNKNOWN) else None,
            }
    except Exception:
        battery_info = None

    return {
        "cpu_percent": cpu,
        "ram_percent": mem.percent,
        "ram_used_gb": round(mem.used / (1024 ** 3), 1),
        "ram_total_gb": round(mem.total / (1024 ** 3), 1),
        "disk_percent": disk.percent,
        "net_sent_mb": round(net.bytes_sent / (1024 ** 2), 1),
        "net_recv_mb": round(net.bytes_recv / (1024 ** 2), 1),
        "cpu_temp": cpu_temp,
        "boot_time": psutil.boot_time(),
        "battery": battery_info,
    }


# ---------- weather + location ----------
@app.get("/api/weather")
async def get_weather(lat: float, lon: float):
    data = await weather_mod.get_weather(lat, lon)
    return data


@app.get("/api/location")
async def get_location(lat: float, lon: float):
    data = await weather_mod.reverse_geocode(lat, lon)
    return data


# ---------- personalities ----------
@app.post("/api/person")
async def person(req: PersonRequest):
    return await wiki_mod.get_person_summary(req.name)


# ---------- main command pipeline (multi-intent) ----------
@app.post("/api/command")
async def command(req: CommandRequest):
    result = await commands_mod.process_utterance(req.text)

    # resolve special placeholder replies
    final_replies = []
    for r in result["replies"]:
        if r == "__TIME__":
            final_replies.append(f"It's {datetime.datetime.now().strftime('%I:%M %p')}.")
        elif r == "__DATE__":
            final_replies.append(f"Today is {datetime.datetime.now().strftime('%A, %B %d, %Y')}.")
        elif r == "__GREETING__":
            user_title = req.user_name.strip() if req.user_name and req.user_name.strip() else "sir"
            final_replies.append(f"{chat_mod.time_based_greeting()}, {user_title}! How can I help you today?")
        else:
            final_replies.append(r)

    # anything unresolved gets passed to the chat fallback (LLM or canned)
    user_title = req.user_name.strip() if req.user_name and req.user_name.strip() else "sir"
    for frag in result["unresolved"]:
        reply = await chat_mod.get_reply(frag, user_name=user_title)
        final_replies.append(reply)

    speak = " ".join(final_replies) if final_replies else f"I'm not sure how to help with that yet, {user_title}."

    history_mod.log_command(req.text, speak, result["actions"])

    return {
        "speak": speak,
        "actions": result["actions"],
        "fragments": result["fragments"],
    }


# ---------- OS tasks ----------
@app.post("/api/os/volume")
async def volume(req: VolumeRequest):
    return os_tasks.set_volume(req.level)


@app.post("/api/os/lock")
async def lock():
    return os_tasks.lock_screen()


@app.post("/api/os/shutdown")
async def shutdown(req: ShutdownRequest):
    return os_tasks.shutdown(confirm=req.confirm)


@app.post("/api/os/terminal")
async def open_terminal():
    return os_tasks.open_terminal()


@app.post("/api/os/settings")
async def open_settings():
    return os_tasks.open_settings()


@app.get("/api/os/diagnostics")
async def diagnostics():
    return os_tasks.run_diagnostics()


@app.get("/api/os/network")
async def network():
    return os_tasks.network_snapshot()


@app.get("/api/os/battery")
async def battery():
    return os_tasks.battery_status()


# ---------- dashboard sections: System / Network / Database ----------
@app.get("/api/system/detailed")
async def system_detailed():
    return system_info.get_detailed_stats()


@app.get("/api/network/detailed")
async def network_detailed():
    return network_info.get_detailed_network()


@app.get("/api/history")
async def get_history(limit: int = 50):
    return {"items": history_mod.get_history(limit), "stats": history_mod.get_stats()}
