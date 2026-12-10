"""Detailed network information for the 'Network' dashboard section (real data via psutil + a socket-based latency probe)."""
import socket
import time
import psutil


def _measure_latency(host: str = "8.8.8.8", port: int = 53, timeout: float = 1.0):
    """TCP-connect timing to a well-known host as a lightweight latency proxy
    (avoids needing raw-socket/ICMP privileges for a real ping)."""
    try:
        start = time.time()
        with socket.create_connection((host, port), timeout=timeout):
            pass
        return round((time.time() - start) * 1000, 1)  # ms
    except Exception:
        return None


def get_detailed_network() -> dict:
    per_nic = psutil.net_io_counters(pernic=True)
    addrs = psutil.net_if_addrs()
    stats = psutil.net_if_stats()

    interfaces = []
    for name, io in per_nic.items():
        ipv4 = [a.address for a in addrs.get(name, []) if a.family == socket.AF_INET]
        is_up = stats[name].isup if name in stats else False
        interfaces.append({
            "name": name,
            "is_up": is_up,
            "ip": ipv4[0] if ipv4 else None,
            "sent_mb": round(io.bytes_sent / (1024 ** 2), 1),
            "recv_mb": round(io.bytes_recv / (1024 ** 2), 1),
        })
    interfaces.sort(key=lambda i: i["sent_mb"] + i["recv_mb"], reverse=True)

    try:
        connections_count = len(psutil.net_connections(kind="inet"))
    except (psutil.AccessDenied, PermissionError):
        connections_count = None

    return {
        "interfaces": interfaces,
        "connections_count": connections_count,
        "latency_ms": _measure_latency(),
    }
