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

function MetricCard({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={`rounded-xl p-5 flex flex-col gap-1 bg-slate-800 ${className}`}>
      <span className="text-slate-400 text-sm font-medium uppercase tracking-wide">{label}</span>
      <span className="text-2xl font-bold text-white">{value}</span>
    </div>
  )
}

export function MetricCards({ summary }: Props) {
  const productionW = summary.production.current_w
  const consumptionW = summary.consumption.current_w ?? 0
  const netW = productionW - consumptionW
  const isExporting = netW >= 0

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <MetricCard label="Solar Production" value={formatPower(productionW)} />
      <MetricCard label="Home Consumption" value={formatPower(consumptionW)} />
      <MetricCard
        label={isExporting ? 'Net Grid (Exporting)' : 'Net Grid (Importing)'}
        value={formatPower(Math.abs(netW))}
        className={isExporting ? 'border border-green-500' : 'border border-red-500'}
      />
    </div>
  )
}
