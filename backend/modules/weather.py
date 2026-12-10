"""Real-time weather + reverse geocoding using the free Open-Meteo APIs (no API key needed)."""
import httpx

WEATHER_CODES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Depositing rime fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow",
    80: "Rain showers", 81: "Rain showers", 82: "Violent rain showers",
    95: "Thunderstorm", 96: "Thunderstorm w/ hail", 99: "Thunderstorm w/ heavy hail",
}


async def reverse_geocode(lat: float, lon: float) -> dict:
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            r = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lon, "format": "json"},
                headers={"User-Agent": "jarvis-ai-assistant"},
            )
            data = r.json()
            addr = data.get("address", {})
            city = addr.get("city") or addr.get("town") or addr.get("village") or addr.get("county") or ""
            country = addr.get("country", "")
            return {"city": city, "country": country, "display_name": data.get("display_name", "")}
        except Exception:
            return {"city": "", "country": "", "display_name": ""}


async def get_weather(lat: float, lon: float) -> dict:
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min",
                "timezone": "auto",
                "forecast_days": 6,
            },
        )
        data = r.json()

    current = data.get("current", {})
    daily = data.get("daily", {})

    forecast = []
    days = daily.get("time", [])
    for i in range(len(days)):
        forecast.append({
            "date": days[i],
            "max": daily["temperature_2m_max"][i],
            "min": daily["temperature_2m_min"][i],
            "code": daily["weather_code"][i],
            "condition": WEATHER_CODES.get(daily["weather_code"][i], "Unknown"),
        })

    return {
        "temperature": current.get("temperature_2m"),
        "feels_like": current.get("apparent_temperature"),
        "humidity": current.get("relative_humidity_2m"),
        "wind_speed": current.get("wind_speed_10m"),
        "condition": WEATHER_CODES.get(current.get("weather_code"), "Unknown"),
        "code": current.get("weather_code"),
        "forecast": forecast,
    }
