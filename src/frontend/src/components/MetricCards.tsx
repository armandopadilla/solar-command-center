import { useState } from 'react'
import type { SolarSummary } from '../types/solar'

interface Props {
  summary: SolarSummary
}

function formatPower(watts: number): string {
  if (Math.abs(watts) >= 1000) {
    return `${(watts / 1000).toFixed(2)} kW`
  }
  return `${Math.round(watts)} W`
}

function TooltipOverlay({ title, description, onClose }: { title: string; description: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl border border-slate-600"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-white font-semibold text-lg">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors text-xl leading-none mt-0.5"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <p className="text-slate-300 text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  className = '',
  tooltip,
}: {
  label: string
  value: string
  className?: string
  tooltip: { title: string; description: string }
}) {
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <>
      <div className={`rounded-xl p-5 flex flex-col gap-1 bg-slate-800 relative ${className}`}>
        <button
          onClick={() => setShowTooltip(true)}
          className="absolute top-3 right-3 w-5 h-5 rounded-full bg-slate-600 hover:bg-slate-500 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center transition-colors"
          aria-label={`Info about ${label}`}
        >
          ?
        </button>
        <span className="text-slate-400 text-sm font-medium uppercase tracking-wide">{label}</span>
        <span className="text-2xl font-bold text-white">{value}</span>
      </div>
      {showTooltip && (
        <TooltipOverlay
          title={tooltip.title}
          description={tooltip.description}
          onClose={() => setShowTooltip(false)}
        />
      )}
    </>
  )
}

function formatKW(watts: number): string {
  return `${(watts / 1000).toFixed(2)} kW`
}

export function MetricCards({ summary }: Props) {
  const productionW = summary.production.current_w
  const consumptionW = summary.consumption.current_w ?? 0
  const netW = productionW - consumptionW
  const exportW = Math.max(0, netW)
  const homeConsumptionW = productionW - consumptionW

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <MetricCard
        label="Solar Production"
        value={formatPower(productionW)}
        tooltip={{
          title: 'Solar Production',
          description:
            'The total amount of electricity your solar panels are currently generating. This is the real-time output from all panels combined, measured in watts (W) or kilowatts (kW).',
        }}
      />
      <MetricCard
        label="Home Consumption"
        value={formatKW(homeConsumptionW)}
        tooltip={{
          title: 'Home Consumption',
          description:
            'The net power difference between solar production and home usage, shown in kilowatts (kW). A positive value means you are producing more than consuming; negative means drawing from the grid.',
        }}
      />
      <MetricCard
        label="Grid Export"
        value={formatPower(exportW)}
        className={exportW > 0 ? 'border border-green-500' : ''}
        tooltip={{
          title: 'Grid Export',
          description:
            'The amount of surplus solar electricity currently being sent back to the utility grid. This occurs when your panels produce more power than your home needs. A positive value means you are actively exporting.',
        }}
      />
    </div>
  )
}
