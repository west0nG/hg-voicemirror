import { useState } from 'react'

export default function BriefForm({ userProfile, onSave, onCancel }) {
  const [form, setForm] = useState({
    caregiverName: userProfile?.caregiverName ?? '',
    careRecipientCondition: userProfile?.careRecipientCondition ?? '',
    clinicianName: userProfile?.clinicianName ?? '',
    appointmentDate: userProfile?.appointmentDate ?? '',
  })
  const [errors, setErrors] = useState({})

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }))
    }
  }

  const validate = () => {
    const next = {}
    if (!form.caregiverName.trim()) {
      next.caregiverName = 'Your name is required.'
    }
    if (!form.careRecipientCondition.trim()) {
      next.careRecipientCondition = "Care recipient's condition is required."
    }
    return next
  }

  const handleSave = () => {
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    onSave({ ...(userProfile ?? {}), ...form })
  }

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}
    >
      {/* Card */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative">
        <h2 className="text-lg font-bold text-gray-800 mb-1">Your Profile</h2>
        <p className="text-sm text-gray-500 mb-5">
          Used to personalise your clinician brief.
        </p>

        {/* Caregiver name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="caregiverName">
            Your name <span className="text-red-500">*</span>
          </label>
          <input
            id="caregiverName"
            name="caregiverName"
            type="text"
            value={form.caregiverName}
            onChange={handleChange}
            placeholder="e.g. Maria"
            className={`
              w-full rounded-lg border px-3 py-2 text-sm outline-none
              focus:ring-2 focus:ring-blue-400 transition
              ${errors.caregiverName ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          />
          {errors.caregiverName && (
            <p className="text-xs text-red-500 mt-1">{errors.caregiverName}</p>
          )}
        </div>

        {/* Care recipient condition */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="careRecipientCondition">
            Care recipient's condition <span className="text-red-500">*</span>
          </label>
          <input
            id="careRecipientCondition"
            name="careRecipientCondition"
            type="text"
            value={form.careRecipientCondition}
            onChange={handleChange}
            placeholder="e.g. Dementia, Parkinson's"
            className={`
              w-full rounded-lg border px-3 py-2 text-sm outline-none
              focus:ring-2 focus:ring-blue-400 transition
              ${errors.careRecipientCondition ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          />
          {errors.careRecipientCondition && (
            <p className="text-xs text-red-500 mt-1">{errors.careRecipientCondition}</p>
          )}
        </div>

        {/* Clinician name (optional) */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="clinicianName">
            Clinician's name <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            id="clinicianName"
            name="clinicianName"
            type="text"
            value={form.clinicianName}
            onChange={handleChange}
            placeholder="e.g. Dr. Chen"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 transition"
          />
        </div>

        {/* Appointment date (optional) */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="appointmentDate">
            Next appointment <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            id="appointmentDate"
            name="appointmentDate"
            type="date"
            value={form.appointmentDate}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 transition"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
