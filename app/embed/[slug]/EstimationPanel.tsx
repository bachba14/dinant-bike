'use client'

import type { BikeType, DurationType, ConfigType, QuoteState } from './EmbedForm'

export default function EstimationPanel({
  bikes,
  durations,
  state,
  estimatedTotal,
  priceOnRequest,
  config,
}: {
  bikes: BikeType[]
  durations: DurationType[]
  state: QuoteState
  estimatedTotal: number
  priceOnRequest: boolean
  config: ConfigType
}) {
  const selectedDuration = durations.find((d) => d.code === state.selectedDuration)
  const hasBikes = Object.values(state.bikeQtys).some((q) => q > 0)

  return (
    <div
      className="rounded-xl shadow-sm border p-5"
      style={{ backgroundColor: config.accentColor, borderColor: `${config.primaryColor}20` }}
    >
      <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <span style={{ color: config.primaryColor }}>◈</span>
        Votre estimation
      </h3>

      {!hasBikes ? (
        <p className="text-sm text-gray-400 italic">Sélectionnez des vélos pour voir votre estimation</p>
      ) : (
        <div className="space-y-2">
          {bikes.map((bike) => {
            const qty = state.bikeQtys[bike.code] || 0
            if (qty === 0) return null
            const priceUnit = selectedDuration?.isHalfDay ? bike.halfDayPrice : bike.fullDayPrice
            const days = selectedDuration?.nbDays || 1
            const discount = selectedDuration?.discountPct || 0
            const lineTotal = selectedDuration?.isHalfDay
              ? qty * priceUnit
              : qty * priceUnit * days * (1 - discount / 100)
            return (
              <div key={bike.code} className="flex justify-between text-sm text-gray-700">
                <span>{bike.displayName} × {qty}</span>
                {priceOnRequest ? <span className="text-orange-500 font-medium">Devis</span> : <span className="font-medium">{lineTotal.toFixed(2)}€</span>}
              </div>
            )
          })}

          {selectedDuration && (
            <div className="text-xs text-gray-500 border-t border-gray-200 pt-2 mt-2">
              {selectedDuration.displayName}
              {selectedDuration.discountPct > 0 && ` (−${selectedDuration.discountPct}%)`}
            </div>
          )}

          {state.helmetCount > 0 && (
            <div className="flex justify-between text-sm text-gray-700">
              <span>Casques × {state.helmetCount}</span>
              <span className="font-medium">{(state.helmetCount * config.helmetPrice).toFixed(2)}€</span>
            </div>
          )}

          {state.deliveryType === 'delivery' && state.deliveryKm !== null && (
            <div className="flex justify-between text-sm text-gray-700">
              <span>Livraison ({state.deliveryKm} km)</span>
              <span className="font-medium">{state.deliveryCost?.toFixed(2)}€</span>
            </div>
          )}

          {state.deliveryType === 'delivery' && state.deliveryKm === null && (
            <div className="text-sm text-gray-500 italic">Livraison : calcul en attente</div>
          )}

          <div
            className="border-t pt-3 mt-3 flex justify-between font-semibold text-base"
            style={{ borderColor: `${config.primaryColor}30` }}
          >
            <span>Total estimé</span>
            {priceOnRequest ? (
              <span className="text-orange-500">Sur devis</span>
            ) : (
              <span style={{ color: config.primaryColor }}>{estimatedTotal.toFixed(2)}€</span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1">Prix confirmé sous 24h · Sans prépaiement</p>
        </div>
      )}
    </div>
  )
}
