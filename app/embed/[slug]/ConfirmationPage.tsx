'use client'

import type { BikeType, DurationType, ConfigType, QuoteState } from './EmbedForm'

function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('fr-BE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

export default function ConfirmationPage({
  config,
  state,
  bikes,
  durations,
  estimatedTotal,
  priceOnRequest,
  quoteId,
}: {
  config: ConfigType
  state: QuoteState
  bikes: BikeType[]
  durations: DurationType[]
  estimatedTotal: number
  priceOnRequest: boolean
  quoteId: number | null
}) {
  const selectedDuration = durations.find((d) => d.code === state.selectedDuration)

  return (
    <div className="embed-frame">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mx-auto mb-4"
          style={{ backgroundColor: `${config.primaryColor}15` }}
        >
          ✅
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Demande envoyée !</h1>
        <p className="text-gray-500 mb-6">
          Merci <strong>{state.fullName}</strong> ! Nous avons bien reçu votre demande et vous contacterons sous 24h à l'adresse <strong>{state.email}</strong>.
        </p>

        <div className="text-left bg-gray-50 rounded-xl p-5 space-y-3 mb-6">
          <h2 className="font-semibold text-gray-700 border-b pb-2">Récapitulatif</h2>

          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Vélos</p>
            {bikes.map((bike) => {
              const qty = state.bikeQtys[bike.code] || 0
              if (!qty) return null
              return (
                <p key={bike.code} className="text-sm text-gray-700">
                  {bike.displayName} × {qty}
                </p>
              )
            })}
          </div>

          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Durée</p>
            <p className="text-sm text-gray-700">{selectedDuration?.displayName}</p>
          </div>

          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Date & heure</p>
            <p className="text-sm text-gray-700">{formatDate(state.requestedDate)} à {state.arrivalTime}</p>
          </div>

          {state.helmetCount > 0 && (
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Casques</p>
              <p className="text-sm text-gray-700">{state.helmetCount} casque{state.helmetCount > 1 ? 's' : ''}</p>
            </div>
          )}

          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Livraison</p>
            <p className="text-sm text-gray-700">
              {state.deliveryType === 'pickup' ? 'Retrait en magasin' : `Livraison à ${state.deliveryAddress}`}
            </p>
          </div>

          <div className="border-t pt-3">
            <div className="flex justify-between font-semibold">
              <span>Total estimé</span>
              {priceOnRequest ? (
                <span className="text-orange-500">Sur devis</span>
              ) : (
                <span style={{ color: config.primaryColor }}>{estimatedTotal.toFixed(2)}€</span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-1">Le prix final sera confirmé par email</p>
          </div>
        </div>

        <p className="text-sm text-gray-400">
          {config.companyName} · {quoteId ? `Réf. #${quoteId}` : ''}
        </p>
      </div>
    </div>
  )
}
