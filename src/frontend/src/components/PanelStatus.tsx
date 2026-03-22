import type { SolarSummary } from '../types/solar'

interface Props {
  panels: SolarSummary['panels']
}

export function PanelStatus({ panels }: Props) {
  const { total, online, offline, offline_serials } = panels

  return (
    <div className="bg-slate-800 rounded-xl p-5">
      <h2 className="text-slate-400 text-sm font-medium uppercase tracking-wide mb-4">Panel Status</h2>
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
        <div>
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
    </div>
  )
}
