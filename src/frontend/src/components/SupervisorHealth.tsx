import type { SupervisorInfo } from '../types/solar'

interface Props {
  supervisor: SupervisorInfo
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-slate-700 last:border-0">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className="text-white text-sm font-medium">{value}</span>
    </div>
  )
}

function ordinalSuffix(n: number): string {
  if (n >= 11 && n <= 13) return 'th'
  switch (n % 10) {
    case 1: return 'st'
    case 2: return 'nd'
    case 3: return 'rd'
    default: return 'th'
  }
}

function formatLastDataTime(raw: string | null): string {
  if (!raw) return 'N/A'

  // Handle comma-separated format: YEAR,MONTH,DAY,HOUR,MINUTES,SECONDS
  const parts = raw.split(',')
  if (parts.length === 6) {
    const [yearStr, monthStr2, dayStr] = parts
    const year = Number(yearStr)
    const month = Number(monthStr2)
    const day = Number(dayStr)
    const months = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.']
    const monthStr = months[month - 1] ?? 'N/A'
    return `${monthStr} ${day}${ordinalSuffix(day)}, ${year}`
  }

  const date = new Date(raw)
  if (isNaN(date.getTime())) return raw
  return date.toLocaleString()
}

export function SupervisorHealth({ supervisor }: Props) {
  const state = supervisor.state ?? 'Unknown'
  const isWorking = state.toLowerCase() === 'working'

  return (
    <div className="bg-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-slate-400 text-sm font-medium uppercase tracking-wide">
          Gateway Health
        </h2>
        <span
          className={`text-xs px-3 py-1 rounded-full font-semibold ${
            isWorking
              ? 'bg-green-900 text-green-300'
              : 'bg-yellow-900 text-yellow-300'
          }`}
        >
          {state}
        </span>
      </div>
      <div className="flex flex-col">
        <Row label="Firmware" value={supervisor.firmware ?? 'N/A'} />
        <Row label="Uptime" value={supervisor.uptime_human} />
        <Row label="CPU Load" value={`${supervisor.cpu_load.toFixed(1)}%`} />
        <Row label="Memory Used" value={`${supervisor.memory_used_kb.toLocaleString()} KB`} />
        <Row label="Flash Available" value={`${supervisor.flash_available_kb.toLocaleString()} KB`} />
        <Row label="Comm Errors" value={supervisor.comm_errors} />
        <Row label="Last Data" value={formatLastDataTime(supervisor.last_data_time)} />
      </div>
    </div>
  )
}
