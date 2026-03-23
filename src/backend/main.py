"""
SunPower PVS6 FastAPI Monitor
------------------------------
Exposes your local PVS6 data as a clean REST API.

Setup:
    pip install fastapi uvicorn requests

Run:
    uvicorn sunpower_api:app --host 0.0.0.0 --port 8000 --reload

Endpoints:
    GET /solar              - Full system snapshot (supervisor + meters + inverters)
    GET /solar/supervisor   - PVS6 health: firmware, uptime, CPU, flash
    GET /solar/meters       - Power meter data (production + consumption)
    GET /solar/inverters    - Per-panel inverter data
    GET /solar/summary      - Quick totals: current watts, lifetime kWh, panel count
"""

import base64
import urllib3
from datetime import datetime
from typing import Optional

import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# -------------------------------------------------------------------
# CONFIG — update these two values
# -------------------------------------------------------------------
PVS_IP = "192.168.1.234"          # Your PVS6's local IP address
PVS_SERIAL = "ZT230585000549F4038"  # Your full serial number
# -------------------------------------------------------------------

PASSWORD = PVS_SERIAL[-5:]       # Last 5 chars of serial: "F4038"
BASE_URL = f"https://{PVS_IP}"

app = FastAPI(
    title="SunPower PVS6 Monitor",
    description="Local REST API for your SunPower solar system",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------------------------------------------------------
# Session management with auto re-auth
# -------------------------------------------------------------------

_session: Optional[requests.Session] = None


def get_session() -> requests.Session:
    """Return an authenticated session, creating/re-authing as needed."""
    global _session
    if _session is None:
        _session = requests.Session()
        _session.verify = False
    _authenticate(_session)
    return _session


def _authenticate(session: requests.Session) -> None:
    auth_str = base64.b64encode(f"ssm_owner:{PASSWORD}".encode()).decode()
    resp = session.get(
        f"{BASE_URL}/auth?login",
        headers={"Authorization": f"basic {auth_str}"},
        timeout=10,
    )
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail="PVS6 authentication failed")


def pvs_get(endpoint: str) -> dict:
    """GET a PVS6 endpoint, re-authenticating once on 401."""
    global _session
    session = get_session()
    resp = session.get(f"{BASE_URL}{endpoint}", timeout=15)

    if resp.status_code == 401:
        _authenticate(session)
        resp = session.get(f"{BASE_URL}{endpoint}", timeout=15)

    if not resp.ok:
        raise HTTPException(
            status_code=502,
            detail=f"PVS6 returned {resp.status_code} for {endpoint}",
        )
    return resp.json()


# -------------------------------------------------------------------
# Data parsers
# -------------------------------------------------------------------

def parse_supervisor(device: dict) -> dict:
    uptime_sec = int(device.get("dl_uptime", 0))
    hours, remainder = divmod(uptime_sec, 3600)
    minutes = remainder // 60
    return {
        "serial": device.get("SERIAL"),
        "model": device.get("MODEL"),
        "firmware": device.get("SWVER"),
        "hardware_version": device.get("HWVER"),
        "state": device.get("STATEDESCR"),
        "uptime_seconds": uptime_sec,
        "uptime_human": f"{hours}h {minutes}m",
        "cpu_load": float(device.get("dl_cpu_load", 0)),
        "memory_used_kb": int(device.get("dl_mem_used", 0)),
        "flash_available_kb": int(device.get("dl_flash_avail", 0)),
        "comm_errors": int(device.get("dl_comm_err", 0)),
        "skipped_scans": int(device.get("dl_skipped_scans", 0)),
        "untransmitted": int(device.get("dl_untransmitted", 0)),
        "last_data_time": device.get("DATATIME"),
        "current_time": device.get("CURTIME"),
    }


def parse_meter(device: dict) -> dict:
    raw_type = device.get("TYPE", "")
    meter_kind = "production" if raw_type.endswith("-P") else "consumption"
    return {
        "serial": device.get("SERIAL"),
        "meter_type": meter_kind,
        "model": device.get("MODEL"),
        "state": device.get("STATEDESCR"),
        "power_w": round(float(device.get("p_3phsum_kw", 0)) * 1000, 2),
        "power_kw": round(float(device.get("p_3phsum_kw", 0)), 4),
        "lifetime_kwh": round(float(device.get("net_ltea_3phsum_kwh", 0)), 3),
        "reactive_power_kvar": round(float(device.get("q_3phsum_kvar", 0)), 4),
        "apparent_power_kva": round(float(device.get("s_3phsum_kva", 0)), 4),
        "power_factor": round(float(device.get("tot_pf_rto", 0)), 4),
        "voltage_v": round(float(device.get("v12V", 0)), 2) if device.get("v12V") else None,
        "frequency_hz": round(float(device.get("freq_hz", 0)), 4) if device.get("freq_hz") else None,
        "ct_scale_factor": device.get("ct_scl_fctr"),
        "last_data_time": device.get("DATATIME"),
    }


def parse_inverter(device: dict) -> dict:
    return {
        "serial": device.get("SERIAL"),
        "model": device.get("MODEL"),
        "state": device.get("STATEDESCR"),
        "is_producing": device.get("STATEDESCR") == "Working",
        "power_w": round(float(device.get("p_3phsum_kw", 0)) * 1000, 2),
        "power_kw": round(float(device.get("p_3phsum_kw", 0)), 4),
        "lifetime_kwh": round(float(device.get("ltea_3phsum_kwh", 0)), 3),
        "heatsink_temp_c": round(float(device.get("t_htsnk_degc", 0)), 1) if device.get("t_htsnk_degc") else None,
        "dc_voltage_v": round(float(device.get("vln_3phavg_v", 0)), 2) if device.get("vln_3phavg_v") else None,
        "frequency_hz": round(float(device.get("freq_hz", 0)), 4) if device.get("freq_hz") else None,
        "error_count": int(device.get("dl_err_count", 0)),
        "comm_errors": int(device.get("dl_comm_err", 0)),
        "last_data_time": device.get("DATATIME"),
    }


def fetch_all_devices() -> tuple[dict, list, list]:
    """Fetch devices/list and return (supervisor, meters, inverters)."""
    data = pvs_get("/cgi-bin/dl_cgi/devices/list")
    devices = data.get("devices", [])

    supervisor = {}
    meters = []
    inverters = []

    for d in devices:
        dtype = d.get("DEVICE_TYPE", "")
        if dtype == "PVS":
            supervisor = parse_supervisor(d)
        elif dtype == "Power Meter":
            meters.append(parse_meter(d))
        elif dtype == "Inverter":
            inverters.append(parse_inverter(d))

    return supervisor, meters, inverters


# -------------------------------------------------------------------
# Routes
# -------------------------------------------------------------------

@app.get("/solar", summary="Full system snapshot")
def get_solar():
    """
    Returns the complete system state: supervisor health,
    all power meters, and all per-panel inverters.
    """
    supervisor, meters, inverters = fetch_all_devices()
    return {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "pvs_ip": PVS_IP,
        "supervisor": supervisor,
        "meters": meters,
        "inverters": inverters,
    }


@app.get("/solar/supervisor", summary="PVS6 supervisor health")
def get_supervisor():
    """Firmware version, uptime, CPU load, flash health."""
    supervisor, _, _ = fetch_all_devices()
    return {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "supervisor": supervisor,
    }


@app.get("/solar/meters", summary="Power meter readings")
def get_meters():
    """Production and consumption meter data with live wattage."""
    _, meters, _ = fetch_all_devices()
    return {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "meters": meters,
    }


@app.get("/solar/inverters", summary="Per-panel inverter data")
def get_inverters():
    """Live output, lifetime kWh, temp, and state for every inverter."""
    _, _, inverters = fetch_all_devices()
    return {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "inverter_count": len(inverters),
        "inverters": inverters,
    }


@app.get("/solar/summary", summary="Quick totals")
def get_summary():
    """
    High-level snapshot: total current production watts,
    total lifetime kWh, panel count, and any offline inverters.
    """
    _, meters, inverters = fetch_all_devices()

    production_meter = next((m for m in meters if m["meter_type"] == "production"), None)
    consumption_meter = next((m for m in meters if m["meter_type"] == "consumption"), None)

    total_current_w = sum(inv["power_w"] for inv in inverters)
    total_lifetime_kwh = round(sum(inv["lifetime_kwh"] for inv in inverters), 3)
    online = [inv for inv in inverters if inv["is_producing"]]
    offline = [inv for inv in inverters if not inv["is_producing"]]

    return {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "production": {
            "current_w": production_meter["power_w"] if production_meter else total_current_w,
            "current_kw": round((production_meter["power_w"] if production_meter else total_current_w) / 1000, 3),
            "lifetime_kwh": production_meter["lifetime_kwh"] if production_meter else total_lifetime_kwh,
        },
        "consumption": {
            "current_w": consumption_meter["power_w"] if consumption_meter else None,
            "lifetime_kwh": consumption_meter["lifetime_kwh"] if consumption_meter else None,
        },
        "panels": {
            "total": len(inverters),
            "online": len(online),
            "offline": len(offline),
            "offline_serials": [inv["serial"] for inv in offline],
        },
    }


@app.get("/health", summary="API health check")
def health():
    return {"status": "ok", "pvs_ip": PVS_IP}