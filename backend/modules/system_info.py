"""Detailed system information for the 'System' dashboard section (real data via psutil)."""
import platform
import time
import psutil


def get_detailed_stats() -> dict:
    per_core = psutil.cpu_percent(percpu=True, interval=0.2)
    mem = psutil.virtual_memory()
    swap = psutil.swap_memory()

    partitions = []
    for p in psutil.disk_partitions(all=False):
        try:
            usage = psutil.disk_usage(p.mountpoint)
            partitions.append({
                "device": p.device,
                "mountpoint": p.mountpoint,
                "fstype": p.fstype,
                "total_gb": round(usage.total / (1024 ** 3), 1),
                "used_gb": round(usage.used / (1024 ** 3), 1),
                "percent": usage.percent,
            })
        except (PermissionError, OSError):
            continue

    processes = []
    for p in psutil.process_iter(["pid", "name", "cpu_percent", "memory_percent"]):
        try:
            processes.append(p.info)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    top_cpu = sorted(processes, key=lambda p: p.get("cpu_percent") or 0, reverse=True)[:6]
    top_mem = sorted(processes, key=lambda p: p.get("memory_percent") or 0, reverse=True)[:6]

    boot_time = psutil.boot_time()
    uptime_seconds = time.time() - boot_time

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
        "per_core_cpu": per_core,
        "core_count_logical": psutil.cpu_count(logical=True),
        "core_count_physical": psutil.cpu_count(logical=False),
        "ram_total_gb": round(mem.total / (1024 ** 3), 1),
        "ram_used_gb": round(mem.used / (1024 ** 3), 1),
        "ram_available_gb": round(mem.available / (1024 ** 3), 1),
        "ram_percent": mem.percent,
        "swap_total_gb": round(swap.total / (1024 ** 3), 1),
        "swap_used_gb": round(swap.used / (1024 ** 3), 1),
        "swap_percent": swap.percent,
        "partitions": partitions,
        "process_count": len(processes),
        "top_cpu_processes": [
            {"pid": p["pid"], "name": p["name"], "cpu_percent": round(p.get("cpu_percent") or 0, 1)}
            for p in top_cpu
        ],
        "top_mem_processes": [
            {"pid": p["pid"], "name": p["name"], "memory_percent": round(p.get("memory_percent") or 0, 1)}
            for p in top_mem
        ],
        "platform": platform.platform(),
        "python_version": platform.python_version(),
        "uptime_seconds": uptime_seconds,
        "battery": battery_info,
    }
