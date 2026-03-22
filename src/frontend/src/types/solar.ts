export interface SupervisorInfo {
  serial: string | null
  model: string | null
  firmware: string | null
  hardware_version: string | null
  state: string | null
  uptime_seconds: number
  uptime_human: string
  cpu_load: number
  memory_used_kb: number
  flash_available_kb: number
  comm_errors: number
  skipped_scans: number
  untransmitted: number
  last_data_time: string | null
  current_time: string | null
}

export interface Meter {
  serial: string | null
  meter_type: 'production' | 'consumption'
  model: string | null
  state: string | null
  power_w: number
  power_kw: number
  lifetime_kwh: number
  reactive_power_kvar: number
  apparent_power_kva: number
  power_factor: number
  voltage_v: number | null
  frequency_hz: number | null
  ct_scale_factor: string | null
  last_data_time: string | null
}

export interface Inverter {
  serial: string | null
  model: string | null
  state: string | null
  is_producing: boolean
  power_w: number
  power_kw: number
  lifetime_kwh: number
  heatsink_temp_c: number | null
  dc_voltage_v: number | null
  frequency_hz: number | null
  error_count: number
  comm_errors: number
  last_data_time: string | null
}

export interface SolarSummary {
  timestamp: string
  production: {
    current_w: number
    current_kw: number
    lifetime_kwh: number
  }
  consumption: {
    current_w: number | null
    lifetime_kwh: number | null
  }
  panels: {
    total: number
    online: number
    offline: number
    offline_serials: string[]
  }
}
