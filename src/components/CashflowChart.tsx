'use client'

export interface MonthData {
  label: string
  revenue: number
  invoiced: number
}

interface CashflowChartProps {
  months: MonthData[]
}

export function CashflowChart({ months }: CashflowChartProps) {
  const maxVal = Math.max(...months.map(m => Math.max(m.revenue, m.invoiced)), 1)
  const chartHeight = 120
  const barWidth = 18
  const gap = 12
  const groupWidth = barWidth * 2 + gap
  const svgWidth = months.length * (groupWidth + 16)

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex gap-4 mb-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-green-600" />
          Zaplaceno
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-gray-300" />
          Fakturováno
        </span>
      </div>
      <svg width={svgWidth} height={chartHeight + 28} className="min-w-full">
        {months.map((m, i) => {
          const x = i * (groupWidth + 16) + 8
          const revenueH = Math.round((m.revenue / maxVal) * chartHeight)
          const invoicedH = Math.round((m.invoiced / maxVal) * chartHeight)

          return (
            <g key={m.label}>
              <rect
                x={x}
                y={chartHeight - revenueH}
                width={barWidth}
                height={revenueH || 2}
                rx={3}
                fill="#16a34a"
                opacity={0.9}
              />
              <rect
                x={x + barWidth + 4}
                y={chartHeight - invoicedH}
                width={barWidth}
                height={invoicedH || 2}
                rx={3}
                fill="#d1d5db"
              />
              <text
                x={x + barWidth}
                y={chartHeight + 16}
                textAnchor="middle"
                className="fill-slate-400"
                style={{ fontSize: 10, fontFamily: 'inherit' }}
              >
                {m.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
