'use client'

import { useState } from 'react'
import type { BikeType, DurationType, ConfigType, QuoteState } from './EmbedForm'

function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('fr-BE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

export default function Step3({
  config,
  state,
  update,
  bikes,
  durations,
  estimatedTotal,
  priceOnRequest,
  primaryColor,
  onBack,
  onSubmit,
}: {
  config: ConfigType
  state: QuoteState
  update: (p: Partial<QuoteState>) => void
  bikes: BikeType[]
  durations: DurationType[]
  estimatedTotal: number
  priceOnRequest: boolean
  primaryColor: string
  onBack: () => void
  onSubmit: (id: number) => void
}) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function validate() {
    const e: Record<string, string> = {}
    if (!state.fullName.trim()) e.fullName = 'Nom requis'
    if (!state.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) e.email = 'Email invalide'
    if (!state.phone.trim()) e.phone = 'Téléphone requis'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    setLoading(true)
    setSubmitError('')

    const selectedDuration = durations.find((d) => d.code === state.selectedDuration)
    const bikesPayload = Object.entries(state.bikeQtys)
      .filter(([, qty]) => qty > 0)
      .map(([code, qty]) => {
        const bike = bikes.find((b) => b.code === code)!
        const priceUnit = selectedDuration?.isHalfDay ? bike.halfDayPrice : bike.fullDayPrice
        const days = selectedDuration?.nbDays || 1
        const discount = selectedDuration?.discountPct || 0
        const price = selectedDuration?.isHalfDay
          ? qty * priceUnit
          : qty * priceUnit * days * (1 - discount / 100)
        return { code, qty, price }
      })

    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: config.slug,
          bikes: bikesPayload,
          durationCode: state.selectedDuration,
          durationLabel: selectedDuration?.displayName || '',
          requestedDate: formatDate(state.requestedDate),
          arrivalTime: state.arrivalTime,
          helmetCount: state.helmetCount,
          deliveryType: state.deliveryType,
          deliveryAddress: state.deliveryAddress,
          deliveryKm: state.deliveryKm,
          deliveryCost: state.deliveryCost,
          estimatedTotal,
          fullName: state.fullName,
          email: state.email,
          phone: state.phone,
          message: state.message,
          priceOnRequest,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        onSubmit(data.quoteId)
      } else {
        setSubmitError(data.error || 'Erreur lors de l\'envoi. Veuillez réessayer.')
      }
    } catch {
      setSubmitError('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Vos coordonnées</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet *</label>
            <input
              type="text"
              value={state.fullName}
              onChange={(e) => { update({ fullName: e.target.value }); setErrors((p) => ({ ...p, fullName: '' })) }}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${errors.fullName ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="Jean Dupont"
            />
            {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={state.email}
              onChange={(e) => { update({ email: e.target.value }); setErrors((p) => ({ ...p, email: '' })) }}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${errors.email ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="jean@exemple.com"
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone *</label>
            <input
              type="tel"
              value={state.phone}
              onChange={(e) => { update({ phone: e.target.value }); setErrors((p) => ({ ...p, phone: '' })) }}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${errors.phone ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="+32 4XX XX XX XX"
            />
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message (optionnel)</label>
            <textarea
              value={state.message}
              onChange={(e) => update({ message: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 resize-none"
              placeholder="Informations complémentaires..."
            />
          </div>
        </div>
      </div>

      {submitError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">{submitError}</div>
      )}

      <div className="flex justify-between">
        <button onClick={onBack} disabled={loading} className="px-6 py-3 rounded-xl font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-all disabled:opacity-40">
          ← Retour
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="px-8 py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-60 flex items-center gap-2"
          style={{ backgroundColor: primaryColor }}
        >
          {loading && (
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          )}
          {loading ? 'Envoi en cours...' : 'Envoyer ma réservation →'}
        </button>
      </div>
    </div>
  )
}
