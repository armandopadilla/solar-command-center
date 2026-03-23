import type { Inverter, SolarSummary } from '../types/solar'

interface Props {
  inverters: Inverter[]
  panels: SolarSummary['panels']
}

function formatKW(watts: number): string {
  return `${(watts / 1000).toFixed(2)} kW`
}

function InverterCard({ inverter }: { inverter: Inverter }) {
  const shortSerial = inverter.serial ? inverter.serial.slice(-6) : '------'
  const isProducing = inverter.is_producing

  return (
    <div
      className={`rounded-xl p-4 flex flex-col gap-2 ${
        isProducing
          ? 'bg-slate-800'
          : 'bg-slate-900 border border-red-800 opacity-75'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-bold text-white">{shortSerial}</span>
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            isProducing ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
          }`}
        >
          {inverter.state ?? 'Unknown'}
        </span>
      </div>
      <div className="text-xl font-bold text-white">{formatKW(inverter.power_w)}</div>
      <div className="text-slate-400 text-xs flex flex-col gap-1">
        {inverter.heatsink_temp_c !== null && (
          <span>Temp: {inverter.heatsink_temp_c}°C</span>
        )}
        <span>Lifetime: {inverter.lifetime_kwh.toFixed(1)} kWh</span>
      </div>
    </div>
  )
}

export function InverterGrid({ inverters, panels }: Props) {
  const { total, online, offline, offline_serials } = panels

  return (
    <div className="bg-slate-800 rounded-xl p-5">
      <h2 className="text-slate-400 text-sm font-medium uppercase tracking-wide mb-4">
        Solar Panels
      </h2>

      {/* Panel Status summary */}
      <div className="flex gap-6 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-green-500 inline-block" />
          <span className="text-white font-bold text-xl">{online}</span>
          <span className="text-slate-400 text-sm">Online</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
          <span className="text-white font-bold text-xl">{offline}</span>
          <span className="text-slate-400 text-sm">Offline</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-sm">Total:</span>
          <span className="text-white font-bold text-xl">{total}</span>
        </div>
      </div>

      {offline_serials.length > 0 && (
        <div className="mb-4">
          <p className="text-slate-400 text-sm mb-2">Offline panels:</p>
          <ul className="flex flex-wrap gap-2">
            {offline_serials.map((serial) => (
              <li
                key={serial}
                className="bg-red-900 text-red-300 text-xs px-2 py-1 rounded font-mono"
              >
                {serial}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {inverters.map((inv, i) => (
          <InverterCard key={inv.serial ?? i} inverter={inv} />
        ))}
      </div>
    </div>
  )
}
