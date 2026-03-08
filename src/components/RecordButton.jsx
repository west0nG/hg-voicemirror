import ProgressArc from './ProgressArc.jsx'

export default function RecordButton({ isRecording, elapsed, total = 60, onStart, onStop }) {
  const RECORD_DURATION = total
  const handleClick = () => {
    if (isRecording) {
      onStop()
    } else {
      onStart()
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        onClick={handleClick}
        className={`
          relative flex items-center justify-center
          w-40 h-40 rounded-full
          shadow-lg transition-all duration-200
          focus:outline-none focus:ring-4 focus:ring-offset-2
          ${isRecording
            ? 'bg-red-500 hover:bg-red-600 focus:ring-red-300'
            : 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-300'
          }
        `}
        aria-label={isRecording ? 'Stop recording' : 'Start recording'}
      >
        {/* Progress arc, visible while recording */}
        {isRecording && (
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <ProgressArc elapsed={elapsed} total={RECORD_DURATION} />
          </span>
        )}

        {/* Pulse ring — shown only when recording */}
        {isRecording && (
          <span className="absolute inset-0 rounded-full animate-ping bg-red-400 opacity-30 pointer-events-none" />
        )}

        {/* Icon / elapsed time */}
        <span className="relative z-10 flex flex-col items-center select-none">
          {isRecording ? (
            <>
              <span className="text-white text-2xl font-bold leading-none">
                {String(Math.floor(elapsed / 60)).padStart(2, '0')}:
                {String(elapsed % 60).padStart(2, '0')}
              </span>
              <span className="text-red-100 text-xs mt-1">tap to stop</span>
            </>
          ) : (
            <span className="text-white text-5xl leading-none" role="img" aria-label="microphone">
              🎙️
            </span>
          )}
        </span>
      </button>

      {!isRecording && (
        <p className="text-sm text-gray-500">Tap to record your daily check-in</p>
      )}
    </div>
  )
}
