import AnomalyBadge from './AnomalyBadge.jsx'
import { interpretSession } from '../services/briefTemplates.js'

export default function DayTooltip({ signal, date, onClose }) {
  if (!signal || !date) return null

  const interpretation = interpretSession(signal)

  // Format date string nicely
  let displayDate = date
  try {
    const d = new Date(date + 'T00:00:00')
    displayDate = d.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  } catch (_) {
    // leave as-is
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 pointer-events-none">
      <div className="pointer-events-auto bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-sm p-5 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
          aria-label="Close tooltip"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {/* Date */}
        <p className="text-sm font-semibold text-gray-500 mb-2">{displayDate}</p>

        {/* Anomaly badge */}
        <div className="mb-3">
          <AnomalyBadge level={signal.level} />
        </div>

        {/* Interpretation */}
        <p className="text-sm text-gray-700 leading-relaxed">{interpretation}</p>
      </div>
    </div>
  )
}
