'use client'

import { useState, useEffect, useRef } from 'react'
import type { ConfigType, QuoteState } from './EmbedForm'

export default function Step2({
  config,
  state,
  update,
  totalBikes,
  primaryColor,
  onBack,
  onNext,
}: {
  config: ConfigType
  state: QuoteState
  update: (p: Partial<QuoteState>) => void
  totalBikes: number
  primaryColor: string
  onBack: () => void
  onNext: () => void
}) {
  type Suggestion = {
    lat: string
    lon: string
    formatted: string   // adresse courte affichée
    full: string        // adresse complète stockée
  }

  const [addressSuggestions, setAddressSuggestions] = useState<Suggestion[]>([])
  const [loadingDistance, setLoadingDistance] = useState(false)
  const [distanceError, setDistanceError] = useState('')
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  function formatSuggestion(item: any): string {
    const a = item.address || {}
    const parts: string[] = []
    // Numéro + rue
    const street = [a.house_number, a.road || a.pedestrian || a.path].filter(Boolean).join(' ')
    if (street) parts.push(street)
    // Localité
    const city = a.city || a.town || a.village || a.municipality || a.county || ''
    const postcode = a.postcode || ''
    if (postcode || city) parts.push([postcode, city].filter(Boolean).join(' '))
    // Pays (seulement si pas Belgique pour alléger)
    if (a.country && a.country !== 'Belgique' && a.country !== 'Belgium') parts.push(a.country)
    return parts.length ? parts.join(', ') : item.display_name
  }

  async function searchAddress(q: string) {
    if (q.length < 4) { setAddressSuggestions([]); return }
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=6&addressdetails=1&countrycodes=be,fr,lu,de`
    const res = await fetch(url, { headers: { 'User-Agent': 'DinantBike/1.0' } })
    if (!res.ok) return
    const data = await res.json()
    setAddressSuggestions(
      data.map((item: any) => ({
        lat: item.lat,
        lon: item.lon,
        formatted: formatSuggestion(item),
        full: item.display_name,
      }))
    )
  }

  async function calculateDistanceByCoords(lat: string, lon: string, formatted: string) {
    setLoadingDistance(true)
    setDistanceError('')
    try {
      const res = await fetch(`/api/distance?slug=${config.slug}&lat=${lat}&lon=${lon}`)
      const data = await res.json()
      if (res.ok) {
        update({ deliveryKm: data.distanceKm, deliveryCost: data.cost })
      } else {
        setDistanceError('Impossible de calculer la distance.')
        update({ deliveryKm: null, deliveryCost: null })
      }
    } catch {
      setDistanceError('Erreur de connexion.')
    } finally {
      setLoadingDistance(false)
    }
  }

  async function calculateDistance(address: string) {
    setLoadingDistance(true)
    setDistanceError('')
    try {
      const res = await fetch(`/api/distance?slug=${config.slug}&to=${encodeURIComponent(address)}`)
      const data = await res.json()
      if (res.ok) {
        update({ deliveryKm: data.distanceKm, deliveryCost: data.cost })
      } else {
        setDistanceError('Adresse non reconnue. Vérifiez et réessayez.')
        update({ deliveryKm: null, deliveryCost: null })
      }
    } catch {
      setDistanceError('Erreur de connexion.')
    } finally {
      setLoadingDistance(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Casques</h2>
        <p className="text-sm text-gray-500 mb-4">
          {totalBikes} vélo{totalBikes > 1 ? 's' : ''} sélectionné{totalBikes > 1 ? 's' : ''} — +{config.helmetPrice.toFixed(2)}€/casque
        </p>
        <div className="flex items-center gap-4">
          <button
            onClick={() => update({ helmetCount: Math.max(0, state.helmetCount - 1) })}
            disabled={state.helmetCount === 0}
            className="w-10 h-10 rounded-full border-2 flex items-center justify-center disabled:opacity-30 transition-all"
            style={{ borderColor: primaryColor, color: primaryColor }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          <span className="text-2xl font-semibold text-gray-800 w-8 text-center">{state.helmetCount}</span>
          <button
            onClick={() => update({ helmetCount: state.helmetCount + 1 })}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white transition-all"
            style={{ backgroundColor: primaryColor }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          {state.helmetCount > 0 && (
            <span className="text-sm font-medium ml-2" style={{ color: primaryColor }}>
              +{(state.helmetCount * config.helmetPrice).toFixed(2)}€
            </span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Livraison</h2>
        <div className="grid grid-cols-2 gap-3 mb-4">
          {[
            { val: 'delivery', title: 'Livraison', sub: '0.40€/km', icon: '🚚' },
            { val: 'pickup', title: 'Retrait en magasin', sub: 'Gratuit', icon: '🏪' },
          ].map((opt) => (
            <button
              key={opt.val}
              onClick={() => {
                update({ deliveryType: opt.val as 'pickup' | 'delivery' })
                if (opt.val === 'pickup') update({ deliveryKm: null, deliveryCost: null })
              }}
              className="rounded-xl border-2 p-4 text-left transition-all"
              style={{
                borderColor: state.deliveryType === opt.val ? primaryColor : '#e5e7eb',
                backgroundColor: state.deliveryType === opt.val ? `${primaryColor}10` : 'white',
              }}
            >
              <div className="text-2xl mb-1">{opt.icon}</div>
              <div className="font-semibold text-sm text-gray-800">{opt.title}</div>
              <div className="text-xs text-gray-500 mt-0.5">{opt.sub}</div>
            </button>
          ))}
        </div>

        {state.deliveryType === 'delivery' && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Adresse de livraison</label>
            <div className="relative">
              <input
                type="text"
                value={state.deliveryAddress}
                onChange={(e) => {
                  update({ deliveryAddress: e.target.value, deliveryKm: null, deliveryCost: null })
                  if (debounceRef.current) clearTimeout(debounceRef.current)
                  debounceRef.current = setTimeout(() => searchAddress(e.target.value), 500)
                }}
                onBlur={() => {
                  if (state.deliveryAddress.length >= 5) {
                    setTimeout(() => setAddressSuggestions([]), 200)
                    calculateDistance(state.deliveryAddress)
                  }
                }}
                placeholder="Ex: Rue de la Gare 1, 5500 Dinant"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2"
              />
              {addressSuggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                  {addressSuggestions.map((s, i) => (
                    <button
                      key={i}
                      className="w-full text-left px-3 py-2.5 hover:bg-gray-50 border-b border-gray-100 last:border-0"
                      onMouseDown={() => {
                        update({ deliveryAddress: s.formatted, deliveryKm: null, deliveryCost: null })
                        setAddressSuggestions([])
                        calculateDistanceByCoords(s.lat, s.lon, s.formatted)
                      }}
                    >
                      <div className="text-sm font-medium text-gray-800">{s.formatted}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loadingDistance && <p className="text-sm text-gray-500 mt-2">Calcul de la distance...</p>}
            {distanceError && <p className="text-sm text-red-500 mt-2">{distanceError}</p>}
            {state.deliveryKm !== null && !loadingDistance && (
              <div className="mt-2 p-3 rounded-lg text-sm" style={{ backgroundColor: `${primaryColor}10` }}>
                <span className="font-medium" style={{ color: primaryColor }}>
                  Distance : {state.deliveryKm} km — Supplément livraison : {state.deliveryCost?.toFixed(2)}€
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="px-6 py-3 rounded-xl font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-all">
          ← Retour
        </button>
        <button
          onClick={onNext}
          disabled={state.deliveryType === 'delivery' && !state.deliveryAddress}
          className="px-8 py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-40"
          style={{ backgroundColor: primaryColor }}
        >
          Continuer →
        </button>
      </div>
    </div>
  )
}
