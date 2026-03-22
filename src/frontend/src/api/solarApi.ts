import type { SolarSummary, SupervisorInfo, Inverter, Meter } from '../types/solar'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`)
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${res.statusText}`)
  }
  return res.json() as Promise<T>
}

export async function fetchSummary(): Promise<SolarSummary> {
  return apiFetch<SolarSummary>('/solar/summary')
}

export async function fetchSupervisor(): Promise<{ timestamp: string; supervisor: SupervisorInfo }> {
  return apiFetch<{ timestamp: string; supervisor: SupervisorInfo }>('/solar/supervisor')
}

export async function fetchInverters(): Promise<{ timestamp: string; inverter_count: number; inverters: Inverter[] }> {
  return apiFetch<{ timestamp: string; inverter_count: number; inverters: Inverter[] }>('/solar/inverters')
}

export async function fetchMeters(): Promise<{ timestamp: string; meters: Meter[] }> {
  return apiFetch<{ timestamp: string; meters: Meter[] }>('/solar/meters')
}
