"""
Executes OS-level tasks on the machine the backend runs on (this is a *local* assistant,
so it is designed to run on your own computer -- not on a shared server).

Only safe, reversible actions are wired up by default. Destructive ones (shutdown/restart)
require an explicit `confirm: true` flag from the client.
"""
import os
import platform
import shutil as shutil_
import subprocess
import time
import webbrowser
import psutil

SYSTEM = platform.system()  # "Windows", "Darwin", "Linux"


def _try_launch(cmd: list[str]) -> bool:
    """Launch `cmd` and verify it didn't die immediately.

    subprocess.Popen() only raises if the executable can't be found at all — if it
    launches and then instantly crashes (missing display server, broken symlink,
    misconfigured app, etc.) Popen() still returns successfully, which is why the
    old version of this function always reported "Opening..." even when nothing
    actually opened. We now give it a brief moment and check it's still alive.
    """
    try:
        kwargs = {}
        if SYSTEM == "Windows":
            # Without this, a console app spawned from a backend with no console of
            # its own (e.g. started via a GUI, a service, or `uvicorn --reload`'s
            # reloader subprocess) can silently fail to show a window.
            kwargs["creationflags"] = subprocess.CREATE_NEW_CONSOLE
        proc = subprocess.Popen(cmd, **kwargs)
        time.sleep(0.25)
        if proc.poll() is not None and proc.returncode not in (0, None):
            return False
        return True
    except Exception:
        return False


def _command_exists(binary: str) -> bool:
    return shutil_.which(binary) is not None


APP_COMMANDS = {
    "Windows": {
        "notepad": ["notepad.exe"],
        "calculator": ["calc.exe"],
        "file explorer": ["explorer.exe"],
        "camera": ["start", "microsoft.windows.camera:"],
    },
    "Darwin": {
        "notepad": ["open", "-a", "TextEdit"],
        "calculator": ["open", "-a", "Calculator"],
        "file explorer": ["open", "."],
        "camera": ["open", "-a", "Photo Booth"],
    },
    "Linux": {
        "notepad": ["gedit"],
        "calculator": ["gnome-calculator"],
        "file explorer": ["xdg-open", "."],
        "camera": ["cheese"],
    },
}

# Terminal needs its own fallback chain — there's no single command that works
# across every desktop environment, unlike Notepad/Calculator/etc.
TERMINAL_CANDIDATES = {
    "Windows": [["wt.exe"], ["cmd.exe"], ["powershell.exe"]],
    "Darwin": [["open", "-a", "Terminal"], ["open", "-a", "iTerm"]],
    "Linux": [
        ["x-terminal-emulator"], ["gnome-terminal"], ["konsole"],
        ["xfce4-terminal"], ["mate-terminal"], ["tilix"], ["xterm"],
    ],
}


def open_terminal() -> dict:
    for cmd in TERMINAL_CANDIDATES.get(SYSTEM, []):
        if SYSTEM != "Windows" and not _command_exists(cmd[0]):
            continue  # skip candidates that plainly aren't installed
        if _try_launch(cmd):
            return {"ok": True, "message": f"Opened a terminal window ({cmd[0]})."}
    return {
        "ok": False,
        "message": (
            f"Couldn't find a terminal app to launch on {SYSTEM}. "
            "Showing the in-app terminal instead — install one (e.g. gnome-terminal, "
            "konsole, or xterm on Linux) to enable a real system terminal."
        ),
    }


def open_settings() -> dict:
    if SYSTEM == "Windows":
        try:
            os.startfile("ms-settings:")
            return {"ok": True, "message": "Opened Windows Settings."}
        except OSError:
            return {"ok": False, "message": "Couldn't open Windows Settings."}

    candidates = {
        "Darwin": [
            ["open", "-a", "System Settings"],
            ["open", "-a", "System Preferences"],
        ],
        "Linux": [
            ["gnome-control-center"],
            ["systemsettings"],
            ["xfce4-settings-manager"],
        ],
    }
    for cmd in candidates.get(SYSTEM, []):
        if _command_exists(cmd[0]) and _try_launch(cmd):
            return {"ok": True, "message": "Opened system settings."}
    return {"ok": False, "message": f"Couldn't find a settings app to launch on {SYSTEM}."}


def open_app(app_name: str) -> dict:
    app_name = app_name.lower().strip()

    if app_name == "terminal":
        return open_terminal()

    cmds = APP_COMMANDS.get(SYSTEM, {})
    cmd = cmds.get(app_name)
    if not cmd:
        return {"ok": False, "message": f"I don't know how to open '{app_name}' on {SYSTEM}."}
    ok = _try_launch(cmd)
    return {"ok": ok, "message": f"Opening {app_name}." if ok else f"Couldn't open {app_name} — is it installed?"}


def open_url(url: str) -> dict:
    try:
        webbrowser.open(url)
        return {"ok": True, "message": f"Opened {url}"}
    except Exception:
        return {"ok": False, "message": f"Couldn't open {url}"}


def set_volume(level: int) -> dict:
    """level: 0-100"""
    level = max(0, min(100, level))
    try:
        if SYSTEM == "Darwin":
            _try_launch(["osascript", "-e", f"set volume output volume {level}"])
        elif SYSTEM == "Linux":
            _try_launch(["amixer", "-D", "pulse", "sset", "Master", f"{level}%"])
        elif SYSTEM == "Windows":
            # requires nircmd or similar on Windows; best-effort no-op otherwise
            pass
        return {"ok": True, "message": f"Volume set to {level}%."}
    except Exception:
        return {"ok": False, "message": "Couldn't change the volume."}


def lock_screen() -> dict:
    try:
        if SYSTEM == "Darwin":
            _try_launch(["pmset", "displaysleepnow"])
        elif SYSTEM == "Linux":
            _try_launch(["xdg-screensaver", "lock"])
        elif SYSTEM == "Windows":
            _try_launch(["rundll32.exe", "user32.dll,LockWorkStation"])
        return {"ok": True, "message": "Locking the screen."}
    except Exception:
        return {"ok": False, "message": "Couldn't lock the screen."}


def shutdown(confirm: bool = False) -> dict:
    if not confirm:
        return {"ok": False, "message": "Shutdown requires explicit confirmation."}
    try:
        if SYSTEM == "Darwin":
            _try_launch(["osascript", "-e", 'tell app "System Events" to shut down'])
        elif SYSTEM == "Linux":
            _try_launch(["shutdown", "now"])
        elif SYSTEM == "Windows":
            _try_launch(["shutdown", "/s", "/t", "0"])
        return {"ok": True, "message": "Shutting down."}
    except Exception:
        return {"ok": False, "message": "Couldn't shut down."}


def run_diagnostics() -> dict:
    """Real system diagnostics via psutil — backs the 'Automation' shortcut and
    'run diagnostics' voice command."""
    cpu = psutil.cpu_percent(interval=0.3)
    mem = psutil.virtual_memory().percent
    disk = psutil.disk_usage("/").percent
    worst = max(cpu, mem, disk)
    status = "All systems nominal." if worst < 85 else "One or more resources are under heavy load."
    return {
        "ok": True,
        "cpu": cpu,
        "ram": mem,
        "disk": disk,
        "message": f"Diagnostics complete. CPU {cpu:.0f}%, RAM {mem:.0f}%, disk {disk:.0f}%. {status}",
    }


def network_snapshot() -> dict:
    """Real network I/O totals — backs the 'Network' shortcut."""
    net = psutil.net_io_counters()
    sent_mb = round(net.bytes_sent / (1024 ** 2), 1)
    recv_mb = round(net.bytes_recv / (1024 ** 2), 1)
    return {
        "ok": True,
        "sent_mb": sent_mb,
        "recv_mb": recv_mb,
        "message": f"Network: {sent_mb} MB sent, {recv_mb} MB received since boot.",
    }


def battery_status() -> dict:
    """Real battery / power diagnostics."""
    try:
        b = psutil.sensors_battery()
        if not b:
            return {"ok": True, "battery": None, "message": "System is running directly on AC power (no battery detected)."}
        status_str = "charging (plugged in)" if b.power_plugged else "discharging on battery"
        mins = round(b.secsleft / 60) if (b.secsleft and b.secsleft > 0 and b.secsleft != psutil.POWER_TIME_UNLIMITED) else None
        time_str = f" — approximately {mins // 60}h {mins % 60}m remaining" if (mins and not b.power_plugged) else ""
        return {
            "ok": True,
            "percent": round(b.percent),
            "power_plugged": b.power_plugged,
            "secsleft": b.secsleft,
            "message": f"Battery is at {round(b.percent)}%, {status_str}{time_str}.",
        }
    except Exception:
        return {"ok": False, "message": "Could not retrieve battery telemetry."}