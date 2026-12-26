<p align="center">
  <img src="frontend/public/assets/logo.png" alt="Project Anchor" width="120" />
</p>

<h1 align="center">Project Anchor</h1>

<p align="center">
  <strong>AI-Powered Intelligence Dashboard for the Sudan Conflict</strong>
</p>

<p align="center">
  Built for an Australian Government client
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11-blue?logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Ollama-LLM-black?logo=ollama&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white" />
</p>

---

## What is Project Anchor?

Project Anchor is an interactive web-based intelligence dashboard that helps analysts understand evolving international conflicts using publicly available data from [GDELT](https://www.gdeltproject.org/) (Global Database of Events, Language, and Tone).

The system focuses on the **2023-present Sudanese civil war** but is designed to be reconfigurable for any global conflict or event.

Analysts type natural language questions like _"Which actors are most active?"_ or _"How has violence changed over time?"_ and the system automatically generates SQL queries, executes them against the event database, and renders interactive visualisations.

### What it does

- **Natural Language Queries** - Ask questions in plain English. A local LLM converts your question into a database query and selects the right chart type automatically.
- **Interactive Charts** - Line charts, bar charts, scatter plots, stacked areas, grouped bars, and dual-axis charts. All with professional tooltips, legends, and axis labels.
- **Geographic Maps** - Location-based queries render as interactive maps with sized markers showing event density across Sudan and neighbouring regions.
- **Actor Network Graph** - A force-directed graph showing relationships between conflict actors (military groups, governments, organisations) based on event co-occurrence.
- **Chart Export** - Download any chart as a high-resolution PNG for reports and presentations.
- **Pin to Dashboard** - Save important charts to a persistent dashboard for quick reference.
- **Query History** - Every query is logged with timing, SQL, and results. Re-run past queries with one click.
- **Three Visual Themes** - Dark mode, light mode, and high contrast mode. Persists across sessions.
- **Live Data Updates** - Configurable GDELT polling interval (15 minutes to monthly) keeps the database current.
- **Fully Offline** - Once Docker containers are running, the entire system works without internet (except for GDELT data pulls).

### The Data

GDELT monitors news sources worldwide and codes every event into a structured record containing who did what to whom, where, when, and how it was reported. Project Anchor ingests these records, filters for Sudan-related events, normalises actor names (mapping hundreds of GDELT variations to canonical names like "RSF" and "SAF"), translates CAMEO event codes into human-readable categories, and stores everything in a local SQLite database.

The development database held **750,000+ events**, up to May 2026. It is too large for GitHub, so build your own with the backfill step below.

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/query_dark.png" alt="Query Page - Dark Mode" width="800" />
  <br />
  <em>Query page in dark mode with chart results</em>
</p>

<p align="center">
  <img src="docs/screenshots/map.png" alt="Map View" width="800" />
  <br />
  <em>Geographic view showing event density across Sudan</em>
</p>

<p align="center">
  <img src="docs/screenshots/network.png" alt="Network Graph" width="800" />
  <br />
  <em>Actor relationship network graph</em>
</p>

---

## Quick Start

The entire application runs in Docker. Three containers handle everything: the React frontend, the Python backend, and the Ollama LLM server.

### Prerequisites

You need two things installed:

1. **Docker Desktop** (includes Docker Compose)
2. **An NVIDIA GPU with drivers** (for LLM acceleration, optional but recommended)

### Step 1: Install Docker Desktop

**Windows**

1. Download Docker Desktop from [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/)
2. Run the installer and follow the prompts
3. Restart your computer when asked
4. Open Docker Desktop and wait for the whale icon in the system tray to stop animating
5. If prompted about WSL 2, follow the instructions to install it

**macOS**

1. Download Docker Desktop from [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/)
2. Open the `.dmg` file and drag Docker to Applications
3. Open Docker from Applications and wait for it to finish starting
4. You may need to grant permissions in System Settings > Privacy & Security

**Linux (Ubuntu/Debian)**

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Add your user to the docker group (avoids needing sudo)
sudo usermod -aG docker $USER

# Log out and back in, then verify
docker --version
```

### Step 2: Install NVIDIA Container Toolkit (GPU users only)

This is required for the LLM to use your GPU. Skip this if you only have a CPU.

**Windows**

- Docker Desktop automatically detects NVIDIA GPUs if you have up-to-date NVIDIA drivers installed
- Download the latest drivers from [nvidia.com/drivers](https://www.nvidia.com/drivers)

**Linux**

```bash
# Add the NVIDIA container toolkit repository
distribution=$(. /etc/os-release; echo $ID$VERSION_ID)
curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
curl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \
  sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
  sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list

# Install
sudo apt-get update
sudo apt-get install -y nvidia-container-toolkit
sudo systemctl restart docker
```

**macOS**

- macOS does not support NVIDIA GPUs in Docker. The LLM will run on CPU (slower but functional).

### Step 3: Clone and Start

```bash
# Clone the repository
git clone https://github.com/rohitritesh/project-anchor.git
cd project-anchor

# Run a small backfill (one-time, takes 2-3 minutes)
cd backend
pip install -r requirements.txt
python -m database.db
python -m ingestion.run_ingestion backfill 2023-04-15 2023-04-20
cd ..

# Start everything (first run downloads the LLM model, takes 5-15 minutes)
docker compose up --build -d

# Watch the model download progress
docker compose logs -f ollama
```

**Have an NVIDIA GPU?** Use the GPU override for faster LLM responses:

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up --build -d
```

Wait until you see:

```
[anchor] ✓ Ready to accept queries
```

Then open **http://localhost** in your browser.

### No GPU? No Problem

If you do not have an NVIDIA GPU, remove the `deploy` block from `docker-compose.yml`:

```yaml
ollama:
  image: ollama/ollama:latest
  container_name: anchor-ollama
  # DELETE everything from 'deploy:' to 'capabilities: [gpu]'
```

The LLM will run on CPU. Queries will take 30-60 seconds instead of 5-15 seconds, but everything else works identically.

---

## Running After First Setup

After the first setup, starting the application is one command:

```bash
cd project-anchor
docker compose up -d
```

No model download, no database setup. Everything is persisted in Docker volumes.

To stop:

```bash
docker compose down
```

To see logs:

```bash
docker compose logs -f backend    # Backend logs
docker compose logs -f ollama     # LLM logs
docker compose logs -f frontend   # Frontend logs
```

---

## Deploying on NVIDIA Jetson Orin Nano

Project Anchor was designed to run on the Jetson Orin Nano (8GB shared RAM). Use the Jetson-specific compose override:

```bash
docker compose -f docker-compose.yml -f docker-compose.jetson.yml up --build -d
```

Key differences on Jetson:

- Uses the NVIDIA runtime for GPU access
- Runs a smaller quantised model (q5_K_M) to fit in 8GB
- Backend memory is capped at 1GB to leave room for the LLM and OS
- GDELT update interval defaults to 60 minutes instead of 15

---

## Using the Dashboard

### Query Page

Type a question in natural language. The system supports questions like:

| Question                                                | Chart Type      |
| ------------------------------------------------------- | --------------- |
| How has the number of events changed week by week?      | Line chart      |
| Which actors are most active?                           | Bar chart       |
| Which regions have seen the most activity?              | Map             |
| How does RSF activity compare to SAF activity?          | Dual-line chart |
| How has conflict intensity in Darfur changed over time? | Dual-axis line  |
| What types of events have dominated the conflict?       | Bar chart       |
| Which actors are both highly active and highly hostile? | Scatter plot    |

After results appear, you can:

- **Pin** a chart to the dashboard for later
- **Export** a chart as a high-resolution PNG
- **Show SQL** to see the generated query
- **Edit SQL** to modify and re-run the query manually

### Overview Page

Shows database statistics: total events, unique actors, locations, and breakdowns by CAMEO event category.

### Dashboard

Displays all pinned charts. Charts can be unpinned with a confirmation prompt.

### Map Page

Full-screen interactive map showing all events with geographic coordinates. Circle sizes represent event density.

### Network Page

Force-directed graph of actor relationships. Nodes are sized by event count and coloured by type (military groups in red, leaders in orange, Sudan-related in yellow, others in teal). Use the slider to filter by minimum interaction count.

### Settings

- **Appearance** - Switch between dark, light, and high contrast themes
- **Backend Connection** - Live health status, model info, and event count
- **System Resources** - CPU, memory, and disk usage with colour-coded bars
- **Data Management** - Trigger a backfill or change the GDELT update frequency
- **LLM Model** - Switch between available Ollama models
- **System Prompt** - Edit the prompt template sent to the LLM
- **Conflict Configuration** - Change the conflict name, country codes, and filter keywords
- **Actor Name Mappings** - Add or remove GDELT-to-canonical name mappings
- **Location Actors** - Manage names that GDELT misclassifies as actors

---

## Technical Architecture

### Infrastructure


The system has three layers:

**Data Layer**

- GDELT event data is downloaded as CSV/TSV files via HTTP
- A Python ingestion pipeline filters for Sudan-related events, normalises actor names, translates CAMEO codes, deduplicates records, and writes cleaned events to SQLite
- APScheduler runs the pipeline on a configurable interval (default: every 15 minutes)

**Processing Layer**

- FastAPI serves the REST API, receiving natural language queries from the frontend
- Queries are sent to a local LLM (Phi-4 Mini Instruct) running on Ollama
- The LLM generates SQL which is validated (SELECT only, no dangerous keywords), auto-corrected (PostgreSQL syntax to SQLite, integer division fixes, missing GROUP BY columns, inline comment removal), and executed against the database
- Chart type is inferred from the question keywords and result structure

**Presentation Layer**

- React + TypeScript frontend with Tailwind CSS styling
- Recharts for all chart types (line, bar, area, scatter, grouped, stacked, dual-axis)
- React-Leaflet for interactive maps with CartoDB dark tiles
- react-force-graph-2d for the actor network visualisation
- Three theme modes using CSS custom properties

### Query Flow

When an analyst types a question:

1. The React frontend sends a POST request to `/api/query`
2. The backend builds a prompt containing the database schema, few-shot examples, and the user's question
3. The prompt is sent to the local LLM via Ollama's REST API
4. The LLM returns a SQL query
5. The SQL validator checks for safety (SELECT only) and auto-corrects common issues
6. The validated SQL runs against the SQLite database
7. Chart type is inferred from the question and result columns
8. The backend returns the data, SQL, chart config, and timing info
9. The frontend renders the appropriate chart with professional formatting
10. The query is logged for history and debugging

### Tech Stack

| Component        | Technology                   | Purpose                                      |
| ---------------- | ---------------------------- | -------------------------------------------- |
| Frontend         | React 18 + TypeScript        | User interface                               |
| Styling          | Tailwind CSS + CSS Variables | Theming and layout                           |
| Charts           | Recharts                     | Line, bar, area, scatter, dual-axis charts   |
| Maps             | React-Leaflet + Leaflet      | Geographic visualisations                    |
| Network          | react-force-graph-2d         | Actor relationship graph                     |
| Backend          | FastAPI (Python 3.11)        | REST API server                              |
| Database         | SQLite                       | Event storage, zero setup                    |
| LLM              | Phi-4 Mini Instruct (q8_0)   | Natural language to SQL                      |
| LLM Server       | Ollama                       | Local model hosting                          |
| Data Source      | GDELT Event Database         | Global event records                         |
| Containerisation | Docker + Docker Compose      | Deployment and portability                   |
| Build Tool       | Vite                         | Frontend bundling                            |
| Web Server       | nginx                        | Production frontend serving and API proxying |

### Project Structure

```
anchor/
├── docker-compose.yml              # Main orchestration
├── docker-compose.jetson.yml       # Jetson Orin Nano overrides
├── Dockerfile.backend              # Python backend container
├── Dockerfile.frontend             # React + nginx container
├── nginx.conf                      # API proxy and SPA routing
├── ollama-entrypoint.sh            # Auto model setup script
├── setup.sh                        # Quick start helper
│
├── backend/
│   ├── main.py                     # FastAPI entry point
│   ├── config.py                   # Central configuration
│   ├── requirements.txt            # Python dependencies
│   ├── api/
│   │   ├── routes.py               # All API endpoints
│   │   └── schemas.py              # Request/response models
│   ├── database/
│   │   └── db.py                   # SQLite setup and schema
│   ├── ingestion/
│   │   ├── cameo_codes.py          # CAMEO code translation
│   │   ├── gdelt_fetcher.py        # GDELT file downloader
│   │   ├── gdelt_processor.py      # Event filtering and normalisation
│   │   └── run_ingestion.py        # CLI for backfill/live modes
│   ├── llm/
│   │   ├── ollama_client.py        # Ollama API client
│   │   ├── prompt_templates.py     # System prompt and few-shot examples
│   │   └── response_parser.py      # SQL extraction from LLM output
│   └── utils/
│       ├── sql_validator.py        # Security gate and auto-correction
│       └── logger.py               # Dual output logging
│
├── frontend/
│   ├── package.json                # Node dependencies
│   ├── tailwind.config.js          # Tailwind with CSS variable colours
│   ├── vite.config.ts              # Vite build configuration
│   ├── public/
│   │   └── assets/                 # Logos (orange and white variants)
│   └── src/
│       ├── main.tsx                # App entry with providers
│       ├── App.tsx                 # Layout, routing, error boundary
│       ├── theme.tsx               # Dark/light/high-contrast context
│       ├── components/
│       │   ├── ChartRenderer.tsx   # All chart types with theming
│       │   ├── ChatInput.tsx       # Query input with auto-resize
│       │   ├── Sidebar.tsx         # Navigation with logo swap
│       │   └── Toast.tsx           # Notification system
│       ├── pages/
│       │   ├── QueryPage.tsx       # Main analyst interface
│       │   ├── StatsPage.tsx       # Database overview
│       │   ├── DashboardPage.tsx   # Pinned charts
│       │   ├── MapPage.tsx         # Full-screen map
│       │   ├── NetworkPage.tsx     # Actor network graph
│       │   ├── HistoryPage.tsx     # Query log viewer
│       │   └── SettingsPage.tsx    # Configuration panel
│       ├── services/
│       │   └── api.ts              # All API calls
│       └── types/
│           └── index.ts            # TypeScript interfaces
│
└── data/
    ├── anchor.db                   # SQLite database (created by the backfill)
    └── actor_config.json           # Actor name mappings and filters
```

### API Endpoints

| Method | Path                            | Description                                   |
| ------ | ------------------------------- | --------------------------------------------- |
| GET    | `/api/health`                   | Backend status, model info, event count       |
| GET    | `/api/stats`                    | Database statistics and breakdowns            |
| POST   | `/api/query`                    | Natural language query (main endpoint)        |
| POST   | `/api/sql`                      | Execute raw SQL directly                      |
| POST   | `/api/pin`                      | Pin a chart to the dashboard                  |
| GET    | `/api/pinned`                   | Get all pinned charts with refreshed data     |
| DELETE | `/api/pin/{id}`                 | Unpin a chart                                 |
| GET    | `/api/network`                  | Actor relationship data for the network graph |
| GET    | `/api/query-history`            | Last 100 query logs                           |
| GET    | `/api/settings/actor-config`    | Current actor configuration                   |
| PUT    | `/api/settings/actor-config`    | Update actor configuration                    |
| GET    | `/api/settings/prompt`          | Current system prompt                         |
| PUT    | `/api/settings/prompt`          | Update system prompt                          |
| GET    | `/api/settings/models`          | Available Ollama models                       |
| PUT    | `/api/settings/model`           | Switch active model                           |
| POST   | `/api/settings/backfill`        | Trigger GDELT backfill                        |
| GET    | `/api/settings/update-interval` | Current polling interval                      |
| PUT    | `/api/settings/update-interval` | Change polling interval                       |
| GET    | `/api/system`                   | CPU, memory, and disk usage                   |

---

## Troubleshooting

**"Cannot reach the backend"**

- Make sure all three containers are running: `docker compose ps`
- Check backend logs: `docker compose logs backend`

**Port already in use**

- Change the port with environment variables:

```bash
  FRONTEND_PORT=3000 docker compose up --build -d
```

Then open http://localhost:3000 instead.

- Available port variables: FRONTEND_PORT (default 80), BACKEND_PORT (default 8000), OLLAMA_PORT (default 11434).

**"LLM request failed: 500"**

- The model may not be loaded yet. Check: `docker compose logs -f ollama`
- Wait for `[anchor] ✓ Ready to accept queries`

**Queries return empty or wrong results**

- Click "Show SQL" to inspect the generated query
- Use "Edit SQL" to fix and re-run
- Check that data exists: go to Overview page and verify event count

**Charts look wrong or empty**

- Try rephrasing the question with more specifics
- Use the suggested queries on the welcome screen as templates

**Docker build fails on frontend**

- Run `cd frontend && npm run build` locally to see TypeScript errors
- Fix the errors, then rebuild: `docker compose up --build -d`

---

## Development (Running Without Docker)

If you want to develop locally without Docker:

**Backend**

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

**Ollama**

```bash
# Install Ollama: https://ollama.com
ollama pull MHKetbi/Unsloth-Phi-4-mini-instruct:q8_0
ollama create anchor-phi4 -f - <<< "FROM MHKetbi/Unsloth-Phi-4-mini-instruct:q8_0
PARAMETER num_ctx 4096"
```

The frontend dev server proxies `/api` requests to `localhost:8000` via Vite config.

---

## Credits

Team capstone project for the Master of Artificial Intelligence and Machine Learning at Adelaide University, built for an Australian Government client.

- **Rohit Ritesh Maini** - sole developer: system design, data pipeline, backend, LLM integration and frontend
- **Sahil Gangadia** - branding, graphics and early interface mock-ups
