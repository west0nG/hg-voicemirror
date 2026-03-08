import { useRef, useCallback } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import annotationPlugin from 'chartjs-plugin-annotation'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  annotationPlugin
)

const DIMENSION_COLORS = {
  speechTempo: 'rgb(59, 130, 246)',      // blue
  pitchVariance: 'rgb(147, 51, 234)',    // purple
  vocalEnergy: 'rgb(34, 197, 94)',       // green
  monotoneIndex: 'rgb(249, 115, 22)',    // orange
  pauseFrequency: 'rgb(239, 68, 68)',    // red
}

const DIMENSION_LABELS = {
  speechTempo: 'Speech Tempo',
  pitchVariance: 'Pitch Variance',
  vocalEnergy: 'Vocal Energy',
  monotoneIndex: 'Monotone Index',
  pauseFrequency: 'Pause Frequency',
}

export default function TimelineChart({
  sessions,
  anomalySignals,
  baseline,
  selectedDimensions,
  dateRange = 30,
  onDayHover,
}) {
  const chartRef = useRef(null)

  // Need at least 7 sessions and a baseline to render the chart
  if (!sessions || sessions.length < 7 || !baseline) {
    return (
      <div className="flex flex-col items-center justify-center h-48 bg-gray-50 rounded-xl border border-dashed border-gray-200">
        <span className="text-3xl mb-2">📊</span>
        <p className="text-sm text-gray-500 font-medium">Building your baseline…</p>
        <p className="text-xs text-gray-400 mt-1">
          {sessions ? sessions.length : 0} of 7 sessions recorded
        </p>
      </div>
    )
  }

  // Slice to dateRange most-recent sessions
  const sliced = sessions.slice(-dateRange)
  const labels = sliced.map((s) => (s.date ? s.date.slice(0, 10) : ''))

  // Build anomaly signal lookup by date for hover
  const signalByDate = {}
  if (anomalySignals) {
    for (const sig of anomalySignals) {
      const key = sig.date ? sig.date.slice(0, 10) : sig.date
      signalByDate[key] = sig
    }
  }

  // Build datasets — one per selected dimension
  const activeDimensions = selectedDimensions
    ? [...selectedDimensions]
    : Object.keys(DIMENSION_COLORS)

  const datasets = activeDimensions.map((dim) => {
    const color = DIMENSION_COLORS[dim] || 'rgb(107, 114, 128)'
    const data = sliced.map((s) => {
      const mean = baseline.mean[dim]
      const std = baseline.std[dim]
      if (std === 0 || std == null) return 0
      return (s[dim] - mean) / std
    })

    return {
      label: DIMENSION_LABELS[dim] || dim,
      data,
      borderColor: color,
      backgroundColor: color.replace('rgb', 'rgba').replace(')', ', 0.08)'),
      borderWidth: 2,
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.3,
      fill: false,
    }
  })

  // Annotation bands — watch zone (|z| 1.5–2.5) amber, alert zone (|z| > 2.5) red
  const annotations = {
    watchUpper: {
      type: 'box',
      yMin: 1.5,
      yMax: 2.5,
      backgroundColor: 'rgba(251, 191, 36, 0.15)',
      borderWidth: 0,
    },
    alertUpper: {
      type: 'box',
      yMin: 2.5,
      yMax: 4,
      backgroundColor: 'rgba(239, 68, 68, 0.2)',
      borderWidth: 0,
    },
    watchLower: {
      type: 'box',
      yMin: -2.5,
      yMax: -1.5,
      backgroundColor: 'rgba(251, 191, 36, 0.15)',
      borderWidth: 0,
    },
    alertLower: {
      type: 'box',
      yMin: -4,
      yMax: -2.5,
      backgroundColor: 'rgba(239, 68, 68, 0.2)',
      borderWidth: 0,
    },
    zeroLine: {
      type: 'line',
      yMin: 0,
      yMax: 0,
      borderColor: 'rgba(107, 114, 128, 0.4)',
      borderWidth: 1,
      borderDash: [4, 4],
    },
  }

  const handleHover = useCallback(
    (event, elements) => {
      if (!onDayHover) return
      if (!elements || elements.length === 0) {
        onDayHover(null, null)
        return
      }
      const idx = elements[0].index
      const date = labels[idx]
      const signal = signalByDate[date] ?? null
      onDayHover(signal, date)
    },
    [labels, signalByDate, onDayHover]
  )

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    onHover: handleHover,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          boxWidth: 12,
          font: { size: 11 },
        },
      },
      tooltip: {
        callbacks: {
          title: (items) => {
            const date = items[0]?.label ?? ''
            return date
          },
          label: (item) => {
            const z = item.parsed.y.toFixed(2)
            return `${item.dataset.label}: z=${z}`
          },
        },
      },
      annotation: { annotations },
    },
    scales: {
      x: {
        ticks: {
          maxTicksLimit: 8,
          font: { size: 10 },
          maxRotation: 0,
        },
        grid: { display: false },
      },
      y: {
        title: {
          display: true,
          text: 'Z-score vs. baseline',
          font: { size: 11 },
        },
        min: -4,
        max: 4,
        ticks: {
          stepSize: 1,
          font: { size: 10 },
        },
      },
    },
  }

  return (
    <div className="w-full">
      <Line ref={chartRef} data={{ labels, datasets }} options={options} />
    </div>
  )
}
