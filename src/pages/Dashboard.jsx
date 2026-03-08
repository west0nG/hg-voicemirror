import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDataStore } from '../hooks/useDataStore'
import TimelineChart from '../components/TimelineChart'
import TrendSummary from '../components/TrendSummary'
import StreakIndicator from '../components/StreakIndicator'
import DayTooltip from '../components/DayTooltip'
import BriefForm from '../components/BriefForm'
import Navigation from '../components/Navigation'

const ALL_DIMENSIONS = ['speechTempo', 'pitchVariance', 'vocalEnergy', 'monotoneIndex', 'pauseFrequency']

const DIMENSION_LABELS = {
  speechTempo: 'Speech Tempo',
  pitchVariance: 'Pitch Variance',
  vocalEnergy: 'Vocal Energy',
  monotoneIndex: 'Monotone',
  pauseFrequency: 'Pause Freq',
}

export default function Dashboard() {
  const { sessions, baseline, anomalySignals, gapMap, streak, userProfile, updateUserProfile } =
    useDataStore()

  const [hoveredSignal, setHoveredSignal] = useState(null)
  const [hoveredDate, setHoveredDate] = useState(null)
  const [selectedDimensions, setSelectedDimensions] = useState(
    new Set(ALL_DIMENSIONS)
  )
  const [dateRange] = useState(30)
  const [showBriefForm, setShowBriefForm] = useState(false)

  const handleDayHover = (signal, date) => {
    setHoveredSignal(signal)
    setHoveredDate(date)
  }

  const toggleDimension = (dim) => {
    setSelectedDimensions((prev) => {
      const next = new Set(prev)
      if (next.has(dim)) {
        if (next.size === 1) return prev // keep at least one selected
        next.delete(dim)
      } else {
        next.add(dim)
      }
      return next
    })
  }

  const handleForYourDoctor = () => {
    if (userProfile?.caregiverName) {
      window.open('/brief', '_blank')
    } else {
      setShowBriefForm(true)
    }
  }

  const handleBriefFormSave = (profile) => {
    updateUserProfile(profile)
    setShowBriefForm(false)
    window.open('/brief', '_blank')
  }

  // Baseline not yet ready (fewer than 7 sessions)
  if (!baseline) {
    const count = sessions.length
    const needed = 7
    const remaining = Math.max(0, needed - count)
    const progress = Math.min(1, count / needed)

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 w-full max-w-md p-8 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>

            <h2 className="text-xl font-bold text-slate-800 mb-1">Building Your Baseline</h2>
            <p className="text-sm text-slate-500 mb-6">
              {count} of {needed} sessions recorded
            </p>

            {/* Progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-2.5 mb-6 overflow-hidden">
              <div
                className="bg-blue-500 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${progress * 100}%` }}
              />
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Come back each day. Your personalized voice baseline will be ready in{' '}
              <span className="font-semibold text-blue-600">
                {remaining} more {remaining === 1 ? 'day' : 'days'}
              </span>
              . Once established, the timeline will show meaningful patterns over time.
            </p>

            <Link
              to="/checkin"
              className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition-colors"
            >
              <span>Go to Check-in</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>

        <Navigation activePage="dashboard" />
      </div>
    )
  }

  // Main dashboard
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="flex-1 pb-24 px-4 pt-6 max-w-2xl mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Your Timeline</h1>
            <p className="text-xs text-slate-500 mt-0.5">Voice pattern history</p>
          </div>
          <button
            onClick={handleForYourDoctor}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium px-3.5 py-2 rounded-xl transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            For Your Doctor
          </button>
        </div>

        {/* Trend Summary */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-4">
          <TrendSummary sessions={sessions} baseline={baseline} />
        </div>

        {/* Timeline Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-4">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">30-Day Voice Timeline</h2>
          <TimelineChart
            sessions={sessions}
            anomalySignals={anomalySignals}
            baseline={baseline}
            selectedDimensions={selectedDimensions}
            dateRange={dateRange}
            onDayHover={handleDayHover}
          />

          {/* Dimension toggles */}
          <div className="mt-4 flex flex-wrap gap-2">
            {ALL_DIMENSIONS.map((dim) => {
              const active = selectedDimensions.has(dim)
              return (
                <button
                  key={dim}
                  onClick={() => toggleDimension(dim)}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                    active
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${active ? 'bg-blue-500' : 'bg-slate-300'}`}
                  />
                  {DIMENSION_LABELS[dim]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Streak */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <StreakIndicator streak={streak} />
        </div>
      </div>

      {/* Day tooltip overlay */}
      {hoveredSignal && (
        <DayTooltip
          signal={hoveredSignal}
          date={hoveredDate}
          onClose={() => {
            setHoveredSignal(null)
            setHoveredDate(null)
          }}
        />
      )}

      {/* Brief form modal */}
      {showBriefForm && (
        <BriefForm
          userProfile={userProfile}
          onSave={handleBriefFormSave}
          onCancel={() => setShowBriefForm(false)}
        />
      )}

      <Navigation activePage="dashboard" />
    </div>
  )
}
