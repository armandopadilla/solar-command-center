import type { SolarSummary } from '../types/solar'

interface Props {
  summary: SolarSummary
}

function formatKW(watts: number): string {
  return `${(watts / 1000).toFixed(2)} kW`
}

function FlowParticles({
  path,
  color,
  duration = 1.8,
}: {
  path: string
  color: string
  duration?: number
}) {
  return (
    <>
      {[0, 0.6, 1.2].map((offset) => (
        <circle key={offset} r="4" fill={color} opacity="0.85">
          <animateMotion
            dur={`${duration}s`}
            repeatCount="indefinite"
            begin={`${offset}s`}
            path={path}
          />
        </circle>
      ))}
    </>
  )
}

export function EnergyFlow({ summary }: Props) {
  const productionW = summary.production.current_w
  const consumptionW = summary.consumption.current_w ?? 0
  // Match MetricCards formulas exactly
  const homeConsumptionW = productionW + consumptionW
  const gridExportW = productionW - homeConsumptionW

  const netGrid = productionW - consumptionW // positive = exporting, negative = importing
  const isProducing = productionW > 50
  const isImporting = netGrid < -50
  const isExporting = netGrid > 50

  // Layout: Solar (left) → House (center) → Grid (right), all on same horizontal axis
  // Nodes centered vertically in the 280px viewBox
  const NODE_R = 42
  const sy = 110,
    sx = 80  // Solar (left)
  const hy = 110,
    hx = 200 // House (center)
  const gy = 110,
    gx = 320 // Grid (right)

  const solarToHousePath = `M${sx + NODE_R},${sy} L${hx - NODE_R},${hy}`
  const houseToGridPath = `M${hx + NODE_R},${hy} L${gx - NODE_R},${gy}`
  const gridToHousePath = `M${gx - NODE_R},${gy} L${hx + NODE_R},${hy}`

  const gridLineColor = isImporting || isExporting ? '#f59e0b' : '#334155'

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h2 className="text-lg font-semibold mb-1 text-white">Energy Flow</h2>
      <p className="text-slate-400 text-sm mb-4">Real-time power distribution</p>

      <svg
        viewBox="0 0 400 280"
        className="w-full max-w-lg mx-auto block"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Connection line: Solar to House */}
        <line
          x1={sx + NODE_R}
          y1={sy}
          x2={hx - NODE_R}
          y2={hy}
          stroke={isProducing ? '#22c55e' : '#334155'}
          strokeWidth="2"
          strokeDasharray="6 4"
        />

        {/* Connection line: House to/from Grid */}
        <line
          x1={hx + NODE_R}
          y1={hy}
          x2={gx - NODE_R}
          y2={gy}
          stroke={gridLineColor}
          strokeWidth="2"
          strokeDasharray="6 4"
        />

        {/* Animated flow particles */}
        {isProducing && <FlowParticles path={solarToHousePath} color="#22c55e" />}
        {isImporting && <FlowParticles path={gridToHousePath} color="#f59e0b" />}
        {isExporting && <FlowParticles path={houseToGridPath} color="#22c55e" />}

        {/* ── Solar Panel Node ── */}
        <g transform={`translate(${sx}, ${sy})`}>
          <circle
            r={NODE_R}
            fill="#0f172a"
            stroke={isProducing ? '#22c55e' : '#334155'}
            strokeWidth="2"
          />
          {/* Sun */}
          <circle cx="0" cy="-22" r="8" fill={isProducing ? '#fbbf24' : '#334155'} />
          {/* Solar panel grid */}
          <rect
            x="-22"
            y="-8"
            width="44"
            height="28"
            rx="3"
            fill={isProducing ? '#1d4ed8' : '#1e293b'}
            stroke={isProducing ? '#3b82f6' : '#475569'}
            strokeWidth="1.5"
          />
          <line
            x1="-8"
            y1="-8"
            x2="-8"
            y2="20"
            stroke={isProducing ? '#60a5fa' : '#475569'}
            strokeWidth="1"
          />
          <line
            x1="8"
            y1="-8"
            x2="8"
            y2="20"
            stroke={isProducing ? '#60a5fa' : '#475569'}
            strokeWidth="1"
          />
          <line
            x1="-22"
            y1="6"
            x2="22"
            y2="6"
            stroke={isProducing ? '#60a5fa' : '#475569'}
            strokeWidth="1"
          />
        </g>
        {/* Solar labels */}
        <text
          x={sx}
          y={sy + NODE_R + 18}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="13"
          fontFamily="sans-serif"
        >
          Solar
        </text>
        <text
          x={sx}
          y={sy + NODE_R + 35}
          textAnchor="middle"
          fill={isProducing ? '#22c55e' : '#64748b'}
          fontSize="15"
          fontWeight="bold"
          fontFamily="sans-serif"
        >
          {formatKW(productionW)}
        </text>

        {/* ── House Node ── */}
        <g transform={`translate(${hx}, ${hy})`}>
          <circle r={NODE_R} fill="#0f172a" stroke="#475569" strokeWidth="2" />
          {/* Roof */}
          <polygon points="0,-28 -24,-8 24,-8" fill="#334155" />
          {/* Walls */}
          <polygon points="-20,-8 -20,18 20,18 20,-8" fill="#1e293b" />
          {/* Door */}
          <rect x="-7" y="4" width="14" height="14" rx="2" fill="#0f172a" />
          {/* Windows */}
          <rect
            x="-19"
            y="-4"
            width="9"
            height="9"
            rx="1"
            fill={isProducing ? '#fbbf24' : '#334155'}
            fillOpacity="0.6"
          />
          <rect
            x="10"
            y="-4"
            width="9"
            height="9"
            rx="1"
            fill={isProducing ? '#fbbf24' : '#334155'}
            fillOpacity="0.6"
          />
        </g>
        {/* House labels */}
        <text
          x={hx}
          y={hy + NODE_R + 18}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="13"
          fontFamily="sans-serif"
        >
          Home
        </text>
        <text
          x={hx}
          y={hy + NODE_R + 35}
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize="15"
          fontWeight="bold"
          fontFamily="sans-serif"
        >
          {formatKW(homeConsumptionW)}
        </text>

        {/* ── Grid Node ── */}
        <g transform={`translate(${gx}, ${gy})`}>
          <circle
            r={NODE_R}
            fill="#0f172a"
            stroke={isImporting ? '#f59e0b' : isExporting ? '#22c55e' : '#334155'}
            strokeWidth="2"
          />
          {/* Power pole */}
          <line x1="0" y1="-28" x2="0" y2="22" stroke="#64748b" strokeWidth="3" />
          <line x1="-18" y1="-10" x2="18" y2="-10" stroke="#64748b" strokeWidth="2" />
          <line x1="-10" y1="2" x2="10" y2="2" stroke="#64748b" strokeWidth="2" />
          {/* Insulators */}
          <circle cx="-18" cy="-10" r="3.5" fill={isImporting ? '#f59e0b' : '#334155'} />
          <circle cx="18" cy="-10" r="3.5" fill={isImporting ? '#f59e0b' : '#334155'} />
          <circle cx="-10" cy="2" r="3" fill={isImporting ? '#f59e0b' : '#334155'} />
          <circle cx="10" cy="2" r="3" fill={isImporting ? '#f59e0b' : '#334155'} />
        </g>
        {/* Grid labels */}
        <text
          x={gx}
          y={gy + NODE_R + 18}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="13"
          fontFamily="sans-serif"
        >
          Grid
        </text>
        <text
          x={gx}
          y={gy + NODE_R + 35}
          textAnchor="middle"
          fill={isImporting ? '#f59e0b' : isExporting ? '#22c55e' : '#64748b'}
          fontSize="15"
          fontWeight="bold"
          fontFamily="sans-serif"
        >
          {formatKW(gridExportW)}
        </text>

        {/* Status text */}
        <text
          x="200"
          y="211"
          textAnchor="middle"
          fill={isImporting ? '#f59e0b' : isExporting ? '#22c55e' : '#64748b'}
          fontSize="12"
          fontFamily="sans-serif"
        >
          {isImporting
            ? 'Importing from grid'
            : isExporting
              ? 'Exporting to grid'
              : 'Grid balanced'}
        </text>
      </svg>
    </div>
  )
}
