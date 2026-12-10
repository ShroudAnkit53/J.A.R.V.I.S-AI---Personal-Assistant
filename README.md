
# JARVIS AI --- Personal AI Desktop Assistant

```{=html}
<p align="center">
```
`<strong>`{=html}A futuristic AI-powered desktop assistant with a 3D HUD
interface, voice interaction, system monitoring, and desktop
automation.`</strong>`{=html}
```{=html}
</p>
```
JARVIS AI is a full-stack personal assistant built with **React, Vite,
Python, and FastAPI**. It combines a futuristic dashboard with voice and
text commands, AI-powered conversational responses, real-time system
information, weather updates, and operating-system actions.

The backend is designed to run locally on your computer so that
supported desktop actions are performed on the machine hosting the API.

## Features

### AI and conversation

-   Gemini API integration for open-ended conversational responses.
-   Configurable Gemini model through an environment variable.
-   Automatic API-key rotation when configured keys encounter quota or
    authentication errors.
-   Command parsing for supported tasks, with unresolved requests passed
    to the chat fallback.
-   Personalized greetings using the operator name.

### Voice interaction

-   Browser-based speech recognition for voice commands.
-   Text-to-speech responses using the browser Speech Synthesis API.
-   Text command input as an alternative to microphone interaction.
-   Visual assistant states, including idle, listening, thinking, and
    speaking.

### Desktop automation

-   Open supported desktop applications, including Notepad, Calculator,
    File Explorer, and Terminal (depending on operating system).
-   Open websites and perform Google searches.
-   Search for and open YouTube results.
-   Set system volume where supported.
-   Lock the computer screen.
-   Open system settings and run system diagnostics.
-   Shutdown endpoint includes an explicit confirmation flag.

### System and network monitoring

-   CPU, RAM, disk, and network usage.
-   Detailed system information and network information.
-   Battery and power status where supported.
-   System diagnostics and network traffic summaries.
-   Dedicated System, Network, Database, and Terminal dashboard views.

### Weather and information

-   Current weather conditions and a multi-day forecast using
    Open-Meteo.
-   Browser geolocation with reverse geocoding through OpenStreetMap
    Nominatim.
-   Wikipedia summaries for person-related queries.
-   Current date and time responses.

### Command history

-   SQLite database for storing command input, assistant response, and
    associated actions.
-   Dashboard statistics for total commands and commands executed today.
-   Recent command history through the backend API.

## Tech Stack

  Layer               Technologies
  ------------------- -------------------------------------------
  Frontend            React 18, Vite
  Styling and UI      CSS, custom HUD components and animations
  3D graphics         Three.js
  Hand tracking       MediaPipe Hands, MediaPipe Camera Utils
  Voice input         Web Speech API
  Voice output        Browser Speech Synthesis API
  Backend             Python, FastAPI, Uvicorn
  AI integration      Google Gemini API
  System monitoring   psutil
  HTTP requests       httpx
  Data validation     Pydantic
  Local database      SQLite
  Weather             Open-Meteo API
  Reverse geocoding   OpenStreetMap Nominatim
  Knowledge lookup    Wikipedia

## Project Structure

``` text
JARVIS AI/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── .env                 # Create locally; do not commit
│   ├── data/
│   │   └── history.db       # Created/used for command history
│   └── modules/
│       ├── chat.py
│       ├── commands.py
│       ├── gemini_client.py
│       ├── history.py
│       ├── network_info.py
│       ├── os_tasks.py
│       ├── system_info.py
│       ├── weather.py
│       └── wiki.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure you have installed:

-   Python 3.10 or later.
-   Node.js and npm.
-   Git (optional, for cloning the repository).
-   A modern browser with microphone and geolocation support.

### 1. Clone the repository

``` bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd YOUR_REPOSITORY
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Set up the backend

Open a terminal in the project root:

``` bash
cd backend
```

Create a virtual environment:

``` bash
python -m venv venv
```

Activate it on Windows:

``` bash
venv\Scripts\activate
```

On macOS/Linux:

``` bash
source venv/bin/activate
```

Install the dependencies:

``` bash
pip install -r requirements.txt
```

### 3. Configure environment variables

Create a file named `.env` inside the `backend` directory.

``` env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.6-flash
```

The Gemini API key is optional for non-AI commands, but it is required
for Gemini-powered conversational responses.

You can obtain an API key from [Google AI
Studio](https://aistudio.google.com/apikey).

For multiple keys, the backend also supports:

``` env
GEMINI_API_KEY_1=your_first_api_key
GEMINI_API_KEY_2=your_second_api_key
GEMINI_API_KEY_3=your_third_api_key
```

Alternatively, use the comma-separated `GEMINI_API_KEYS` variable.

**Important:** Never commit `.env` or expose API keys in your GitHub
repository.

### 4. Start the backend server

From the `backend` directory, run:

``` bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

``` text
http://localhost:8000
```

Interactive API documentation:

``` text
http://localhost:8000/docs
```

### 5. Set up the frontend

Open a second terminal and navigate to the frontend directory:

``` bash
cd frontend
```

Install dependencies:

``` bash
npm install
```

Start the development server:

``` bash
npm run dev
```

Frontend URL:

``` text
http://localhost:5173
```

The frontend uses `http://localhost:8000` as its default backend URL.

To configure a different backend URL, create `frontend/.env`:

``` env
VITE_API_URL=http://localhost:8000
```

Restart the Vite development server after changing environment
variables.

## API Reference

The backend exposes the following REST API endpoints.

### General and command APIs

  -----------------------------------------------------------------------
  Method                  Endpoint                Description
  ----------------------- ----------------------- -----------------------
  GET                     `/api/health`           Check backend status
                                                  and operating system.

  GET                     `/api/time`             Get the current time
                                                  and date.

  POST                    `/api/command`          Process a text command
                                                  and return a spoken
                                                  response and actions.

  POST                    `/api/person`           Retrieve a
                                                  Wikipedia-based summary
                                                  for a person.
  -----------------------------------------------------------------------

**POST `/api/command` request body:**

``` json
{
  "text": "Open YouTube",
  "user_name": "Sir"
}
```

**Example response:**

``` json
{
  "speak": "Opening YouTube.",
  "actions": [
    {
      "type": "open_url",
      "url": "https://www.youtube.com"
    }
  ],
  "fragments": ["Open YouTube"]
}
```

The response's `actions` array may contain different action types
depending on the command.

### Weather and location APIs

  -----------------------------------------------------------------------
  Method            Endpoint          Parameters        Description
  ----------------- ----------------- ----------------- -----------------
  GET               `/api/weather`    `lat`, `lon`      Get current
                                                        weather and
                                                        forecast.

  GET               `/api/location`   `lat`, `lon`      Reverse geocode
                                                        coordinates into
                                                        a location.
  -----------------------------------------------------------------------

Example:

``` text
GET /api/weather?lat=20.2961&lon=85.8245
GET /api/location?lat=20.2961&lon=85.8245
```

### System and operating-system APIs

  ------------------------------------------------------------------------
  Method                  Endpoint                 Description
  ----------------------- ------------------------ -----------------------
  GET                     `/api/stats`             Get CPU, RAM, disk,
                                                   network, and available
                                                   system telemetry.

  GET                     `/api/system/detailed`   Retrieve detailed
                                                   system information.

  POST                    `/api/os/volume`         Set the system volume.

  POST                    `/api/os/lock`           Lock the system screen.

  POST                    `/api/os/shutdown`       Request system shutdown
                                                   with explicit
                                                   confirmation.

  POST                    `/api/os/terminal`       Open the system
                                                   terminal.

  POST                    `/api/os/settings`       Open system settings.

  GET                     `/api/os/diagnostics`    Run system diagnostics.

  GET                     `/api/os/network`        Retrieve network
                                                   traffic statistics.

  GET                     `/api/os/battery`        Retrieve battery and
                                                   power status.
  ------------------------------------------------------------------------

**POST `/api/os/volume` request body:**

``` json
{
  "level": 50
}
```

**POST `/api/os/shutdown` request body:**

``` json
{
  "confirm": true
}
```

### Network and command-history APIs

  -------------------------------------------------------------------------------
  Method            Endpoint                  Parameters        Description
  ----------------- ------------------------- ----------------- -----------------
  GET               `/api/network/detailed`   None              Retrieve detailed
                                                                network
                                                                information.

  GET               `/api/history`            `limit`           Retrieve recent
                                              (optional,        command history
                                              default: 50)      and usage
                                                                statistics.
  -------------------------------------------------------------------------------

Example:

``` text
GET /api/history?limit=20
```

The API documentation at `/docs` provides an interactive way to inspect
and test the available endpoints.

## Example Commands

Try the following commands after starting both servers:

  Command                         Expected functionality
  ------------------------------- -------------------------------------------
  `Hello JARVIS`                  Personalized greeting.
  `What time is it?`              Announces the current time.
  `What is today's date?`         Announces the current date.
  `Open YouTube`                  Opens YouTube.
  `Search for Python tutorials`   Searches Google.
  `Play a song on YouTube`        Opens YouTube search results.
  `Who is Nikola Tesla?`          Retrieves a Wikipedia summary.
  `Open Calculator`               Opens Calculator, if supported.
  `Open Terminal`                 Opens the system terminal.
  `Set volume to 50`              Attempts to set system volume.
  `Lock the screen`               Locks the computer.
  `Run diagnostics`               Reports system resource usage.
  `Check network status`          Reports network traffic statistics.
  `What is the weather?`          Uses the available weather/location data.

You can enter commands through the text command bar or use the
microphone after granting browser permission.

## Important Notes

-   **Run locally:** The backend can launch applications and perform
    operating-system actions. Run it only on a trusted computer that you
    control. Do not expose it directly to the public internet.
-   **Browser permissions:** Microphone access is needed for voice
    recognition, and location access is needed for automatic
    weather/location detection.
-   **Browser support:** Speech recognition availability depends on the
    browser. Text commands remain available as an alternative.
-   **Operating-system compatibility:** Desktop actions depend on the
    operating system and installed applications. Some actions may be
    best-effort or unsupported on particular systems.
-   **Volume control:** The implementation is platform-dependent;
    Windows volume control is not fully implemented in the current
    backend.
-   **External services:** Gemini, Open-Meteo, Nominatim, and Wikipedia
    features depend on their respective services and network
    availability.
-   **Privacy:** Location coordinates are obtained through browser
    geolocation when permission is granted. Command history is stored
    locally in SQLite.
-   **API security:** The current backend configuration is intended for
    local development. Review CORS, authentication, and endpoint
    permissions before deploying or exposing it to other devices.

## Future Improvements

Potential enhancements for future versions include:

-   More natural multi-turn conversations and contextual memory.
-   Expanded desktop automation and customizable commands.
-   Improved cross-platform system controls.
-   Additional gesture-based interactions.
-   Stronger authentication and API security.
-   More detailed system analytics and personalized dashboards.

## Contributing

Contributions, suggestions, and bug reports are welcome.

1.  Fork the repository.
2.  Create a feature branch.
3.  Make your changes.
4.  Test the frontend and backend.
5.  Submit a pull request.

## License

No license is specified in the current project files. Add a `LICENSE`
file if you intend to distribute or accept contributions under a
particular open-source license.

