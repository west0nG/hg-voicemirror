import { useState } from 'react'
import { usePWAInstall } from '../hooks/usePWAInstall.js'

export default function InstallBanner() {
  const { canInstall, install } = usePWAInstall()
  const [dismissed, setDismissed] = useState(false)

  if (!canInstall || dismissed) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-between gap-3 bg-blue-600 text-white px-4 py-3 shadow-lg">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-xl shrink-0" role="img" aria-label="phone">📱</span>
        <p className="text-sm font-medium leading-tight">
          Add VoiceMirror to your home screen for easy daily access
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => install()}
          className="px-3 py-1.5 text-xs font-semibold bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition"
        >
          Install
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="p-1.5 text-blue-200 hover:text-white transition rounded-full hover:bg-blue-500"
          aria-label="Dismiss banner"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
