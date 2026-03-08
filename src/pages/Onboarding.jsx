import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDataStore } from '../hooks/useDataStore.js'

export default function Onboarding() {
  const navigate = useNavigate()
  const { userProfile, updateUserProfile } = useDataStore()

  useEffect(() => {
    if (userProfile?.onboardingComplete) {
      navigate('/checkin')
    }
  }, [userProfile, navigate])

  const handleGetStarted = () => {
    updateUserProfile({ ...userProfile, onboardingComplete: true })
    navigate('/checkin')
  }

  // Don't render if already onboarded (avoids flash before redirect)
  if (userProfile?.onboardingComplete) return null

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-blue-50 flex flex-col items-center justify-center px-6">
      <div className="max-w-sm w-full flex flex-col items-center text-center gap-8">

        {/* Icon */}
        <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center shadow-inner">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-10 h-10 text-blue-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </div>

        {/* Headline */}
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold text-slate-800 leading-snug">
            VoiceMirror helps you see how you're actually doing
          </h1>
          <p className="text-base text-slate-500 leading-relaxed">
            Each morning, speak for 90 seconds.{' '}
            We analyze how you sound — not what you say.{' '}
            No audio is ever stored or sent anywhere.
          </p>
        </div>

        {/* Feature hints */}
        <div className="w-full flex flex-col gap-3">
          {[
            { label: 'Daily voice check-in', detail: '90 seconds, any time of day' },
            { label: 'Mood & energy patterns', detail: 'Visible after 7 days' },
            { label: 'Fully private', detail: 'All analysis happens on your device' },
          ].map(({ label, detail }) => (
            <div
              key={label}
              className="flex items-start gap-3 bg-white rounded-xl px-4 py-3 shadow-sm text-left"
            >
              <span className="mt-0.5 w-2 h-2 rounded-full bg-blue-300 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-700">{label}</p>
                <p className="text-xs text-slate-400">{detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={handleGetStarted}
          className="w-full py-4 rounded-2xl bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white text-base font-semibold shadow-md transition-colors duration-150 focus:outline-none focus:ring-4 focus:ring-blue-300 focus:ring-offset-2"
        >
          Get Started
        </button>

        <p className="text-xs text-slate-400">No account required. Works offline.</p>
      </div>
    </div>
  )
}
