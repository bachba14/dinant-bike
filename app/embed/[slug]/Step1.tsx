'use client'

import BikeIcon from './BikeIcon'
import DatePicker from './DatePicker'
import type { BikeType, DurationType, QuoteState } from './EmbedForm'

export default function Step1({
  bikes,
  durations,
  state,
  update,
  primaryColor,
  onNext,
  totalBikes,
}: {
  bikes: BikeType[]
  durations: DurationType[]
  state: QuoteState
  update: (p: Partial<QuoteState>) => void
  primaryColor: string
  onNext: () => void
  totalBikes: number
}) {
  const selectedDuration = durations.find((d) => d.code === state.selectedDuration)

  const timeSlots: string[] = []
  for (let h = 8; h <= 18; h++) {
    timeSlots.push(`${String(h).padStart(2, '0')}:00`)
    if (h < 18) timeSlots.push(`${String(h).padStart(2, '0')}:30`)
  }

  const today = new Date().toISOString().split('T')[0]

  function setBikeQty(code: string, delta: number) {
    const current = state.bikeQtys[code] || 0
    const next = Math.max(0, current + delta)
    update({ bikeQtys: { ...state.bikeQtys, [code]: next } })
  }

  const canContinue = totalBikes > 0 && state.selectedDuration && state.requestedDate

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Sélectionnez vos vélos</h2>
        <div className="grid grid-cols-1 gap-3">
          {bikes.map((bike) => {
            const qty = state.bikeQtys[bike.code] || 0
            const selected = qty > 0
            return (
              <div
                key={bike.code}
                className="rounded-xl border-2 p-4 transition-all"
                style={{
                  borderColor: selected ? primaryColor : '#e5e7eb',
                  backgroundColor: selected ? `${primaryColor}08` : 'white',
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: '#F5F5F4', width: 52, height: 52, color: '#6b7280' }}
                  >
                    <BikeIcon icon={bike.icon} size={28} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-800 text-sm">{bike.displayName}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{bike.subtitle}</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {bike.halfDayPrice}€/demi-j · {bike.fullDayPrice}€/j
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    <button
                      onClick={() => setBikeQty(bike.code, -1)}
                      disabled={qty === 0}
                      className="w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all disabled:opacity-30"
                      style={{ borderColor: primaryColor, color: primaryColor }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <line x1="5" y1="12" x2="19" y2="12"/>
                      </svg>
                    </button>
                    <span className="w-6 text-center font-semibold text-gray-800">{qty}</span>
                    <button
                      onClick={() => setBikeQty(bike.code, 1)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white transition-all"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <line x1="12" y1="5" x2="12" y2="19"/>
                        <line x1="5" y1="12" x2="19" y2="12"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        {totalBikes > 0 && (
          <p className="text-sm mt-3" style={{ color: primaryColor }}>
            {totalBikes} vélo{totalBikes > 1 ? 's' : ''} sélectionné{totalBikes > 1 ? 's' : ''}
          </p>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Durée de location</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {durations.map((d) => (
            <button
              key={d.code}
              onClick={() => update({ selectedDuration: d.code })}
              className="rounded-xl border-2 p-3 text-left transition-all"
              style={{
                borderColor: state.selectedDuration === d.code ? primaryColor : '#e5e7eb',
                backgroundColor: state.selectedDuration === d.code ? `${primaryColor}10` : 'white',
              }}
            >
              <div className="font-semibold text-sm text-gray-800">{d.displayName}</div>
              <div className="text-xs text-gray-500 mt-0.5">{d.subtitle}</div>
              {d.discountPct > 0 && (
                <div className="text-xs mt-1 font-medium" style={{ color: primaryColor }}>
                  -{d.discountPct}%
                </div>
              )}
              {d.priceOnRequest && (
                <div className="text-xs mt-1 font-medium text-orange-500">Sur devis</div>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Date & heure</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date souhaitée *</label>
            <DatePicker
              value={state.requestedDate}
              onChange={(v) => update({ requestedDate: v })}
              primaryColor={primaryColor}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Heure d'arrivée</label>
            <select
              value={state.arrivalTime}
              onChange={(e) => update({ arrivalTime: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2"
            >
              {timeSlots.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={onNext}
          disabled={!canContinue}
          className="px-8 py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ backgroundColor: primaryColor }}
        >
          Continuer →
        </button>
      </div>
    </div>
  )
}
