# Solar Command

A local, real-time dashboard for SunPower PVS6 solar systems. Solar Command talks directly to your PVS6 gateway on your home network — no cloud, no third-party account, no data leaving your house.

## Screenshot

![Solar Command Center](public/solar%20command%20center.png)

---

## What It Shows

| Section | What you see |
|---|---|
| **Energy Flow** | Animated SVG diagram — solar panels → home → grid. Particles flow in real time showing direction of power. Green = solar producing, amber = importing from grid. |
| **Solar Production** | Current output of all panels combined (W or kW) |
| **Home Usage** | Total power your home is consuming right now |
| **Grid Export** | Surplus power being sent back to the utility grid |
| **Solar Panels** | Per-panel inverter cards: output (kW), state, heatsink temp, lifetime kWh. Offline panels are visually flagged. |
| **Gateway Health** | PVS6 firmware version, uptime, CPU load, memory, flash, comm errors, last data timestamp |

All data auto-refreshes every **30 seconds**.

---

## Architecture

```
┌─────────────────────┐        HTTPS (local network)        ┌──────────┐
│  React Frontend     │ ──────────────────────────────────► │  PVS6    │
│  (Vite + Tailwind)  │                                      │ Gateway  │
│  localhost:5173     │                                      └──────────┘
│         │           │
│         ▼           │
│  FastAPI Backend    │
│  localhost:8000     │
└─────────────────────┘
```

- The **backend** authenticates with the PVS6 using Basic Auth (serial-derived password), fetches device data from `/cgi-bin/dl_cgi/devices/list`, and exposes clean REST endpoints.
- The **frontend** polls those endpoints with `Promise.all` every 30 seconds and renders the live dashboard.
- All communication stays on your local network. No external services involved.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, FastAPI, Uvicorn, Requests |
| Frontend | React 18, TypeScript, Vite, TailwindCSS |
| Data source | SunPower PVS6 local API (HTTPS, self-signed cert) |

**Frontend component breakdown:**

- `EnergyFlow.tsx` — Animated SVG power flow diagram (solar → home → grid)
- `MetricCards.tsx` — Solar Production / Home Usage / Grid Export stat cards with tooltip overlays
- `InverterGrid.tsx` — Responsive grid of per-panel inverter cards
- `SupervisorHealth.tsx` — PVS6 gateway diagnostics card
- `api/solarApi.ts` — Typed fetch client (configurable base URL via `VITE_API_URL`)
- `types/solar.ts` — TypeScript interfaces for all API response shapes

**Backend endpoint summary:**

| Endpoint | Returns |
|---|---|
| `GET /health` | API liveness check |
| `GET /solar` | Full snapshot: supervisor + meters + inverters |
| `GET /solar/summary` | Totals: current watts, lifetime kWh, panel online/offline counts |
| `GET /solar/supervisor` | PVS6 health: firmware, uptime, CPU, memory, flash |
| `GET /solar/meters` | Production and consumption meter readings |
| `GET /solar/inverters` | Per-panel inverter data (power, state, temp, lifetime kWh) |

---

## Requirements

- Python 3.10+
- Node.js 18+ and npm
- SunPower PVS6 gateway on your local network

---

## Setup

### 1) Find Your PVS6 on the Network

1. Log in to your router (commonly `192.168.1.1` or `192.168.1.254`).
2. Open the connected devices list and look for a device named `pvs6-<SERIAL>`.
3. Note the **IP address** and the **full serial number** from the device name.

### 2) Configure the Backend

Edit `src/backend/main.py` and update lines 35–36:

```python
PVS_IP = "192.168.1.XXX"           # your PVS6's local IP
PVS_SERIAL = "ZT2305XXXXXXXXXX"    # your full serial number
```

The password is derived automatically from the last 5 characters of the serial.

### 3) Run the Backend

```bash
cd src/backend
python3 -m venv .venv
source .venv/bin/activate
pip install fastapi "uvicorn[standard]" requests urllib3 pydantic
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Verify it's working:

```bash
curl http://localhost:8000/health
# {"status":"ok","pvs_ip":"192.168.1.XXX"}

curl http://localhost:8000/solar/summary
```

### 4) Run the Frontend

```bash
cd src/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

**Optional — custom API URL:** If your backend runs on a different host or port, create `src/frontend/.env`:

```bash
VITE_API_URL=http://192.168.1.XXX:8000
```

---

## Running Both Services

**Terminal 1 — backend:**

```bash
cd src/backend
source .venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 — frontend:**

```bash
cd src/frontend
npm run dev
```

---

## Project Structure

```
solar_command/
├── public/
│   └── solar command center.png   # dashboard screenshot
├── src/
│   ├── backend/
│   │   └── main.py                # FastAPI app + PVS6 client
│   └── frontend/
│       └── src/
│           ├── api/
│           │   └── solarApi.ts    # typed fetch client
│           ├── components/
│           │   ├── EnergyFlow.tsx
│           │   ├── InverterGrid.tsx
│           │   ├── MetricCards.tsx
│           │   └── SupervisorHealth.tsx
│           ├── types/
│           │   └── solar.ts       # TypeScript interfaces
│           └── App.tsx            # dashboard shell + polling
└── scripts/
    └── ralph/
        └── prd.json               # Ralph agent task list
```
