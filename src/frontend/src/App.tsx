import { useEffect, useRef, useState } from 'react'
import { fetchSummary, fetchSupervisor, fetchInverters } from './api/solarApi'
import type { SolarSummary, SupervisorInfo, Inverter } from './types/solar'
import { MetricCards } from './components/MetricCards'
import { InverterGrid } from './components/InverterGrid'
import { SupervisorHealth } from './components/SupervisorHealth'
import { EnergyFlow } from './components/EnergyFlow'

const REFRESH_INTERVAL_MS = 30_000

interface DashboardData {
  summary: SolarSummary
  supervisor: SupervisorInfo
  inverters: Inverter[]
}

export default function App() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      const [summaryRes, supervisorRes, invertersRes] = await Promise.all([
        fetchSummary(),
        fetchSupervisor(),
        fetchInverters(),
      ])
      setData({
        summary: summaryRes,
        supervisor: supervisorRes.supervisor,
        inverters: invertersRes.inverters,
      })
      setLastUpdated(new Date().toLocaleTimeString())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const fetchDataRef = useRef(fetchData)
  fetchDataRef.current = fetchData

  useEffect(() => {
    fetchDataRef.current()
    const interval = setInterval(() => fetchDataRef.current(), REFRESH_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-slate-900 text-white w-full">
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Solar Command Center</h1>
        {lastUpdated && (
          <span className="text-slate-400 text-sm">Last updated: {lastUpdated}</span>
        )}
      </header>

      <main className="max-w-screen-xl mx-auto px-4 py-6 flex flex-col gap-6">
        {error && (
          <div className="bg-red-900 border border-red-700 text-red-200 rounded-xl px-4 py-3 text-sm">
            Error: {error}
            {data && ' — showing last successful data'}
          </div>
        )}

        {loading && !data ? (
          <div className="flex items-center justify-center h-64 text-slate-400">
            Loading...
          </div>
        ) : data ? (
          <>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-full md:w-3/5">
                <EnergyFlow summary={data.summary} />
              </div>
              <div className="w-full md:w-2/5">
                <SupervisorHealth supervisor={data.supervisor} />
              </div>
            </div>
            <MetricCards summary={data.summary} />
            <InverterGrid inverters={data.inverters} panels={data.summary.panels} />
          </>
        ) : null}
      </main>
    </div>
  )
}
