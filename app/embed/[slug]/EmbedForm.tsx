'use client'

import { useState, useEffect } from 'react'
import Stepper from './Stepper'
import Step1 from './Step1'
import Step2 from './Step2'
import Step3 from './Step3'
import EstimationPanel from './EstimationPanel'
import ConfirmationPage from './ConfirmationPage'

export type BikeType = {
  id: number
  code: string
  displayName: string
  subtitle: string
  icon: string
  halfDayPrice: number
  fullDayPrice: number
}

export type DurationType = {
  id: number
  code: string
  displayName: string
  subtitle: string
  nbDays: number
  isHalfDay: boolean
  discountPct: number
  priceOnRequest: boolean
}

export type ConfigType = {
  slug: string
  companyName: string
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  deliveryPricePerKm: number
  helmetPrice: number
  warehouseAddress: string
}

export type QuoteState = {
  bikeQtys: Record<string, number>
  selectedDuration: string
  requestedDate: string
  arrivalTime: string
  helmetCount: number
  deliveryType: 'pickup' | 'delivery'
  deliveryAddress: string
  deliveryKm: number | null
  deliveryCost: number | null
  fullName: string
  email: string
  phone: string
  message: string
}

function computeTotal(
  bikeQtys: Record<string, number>,
  bikes: BikeType[],
  duration: DurationType | undefined,
  helmetCount: number,
  helmetPrice: number,
  deliveryType: string,
  deliveryCost: number | null
): number {
  let total = 0
  for (const bike of bikes) {
    const qty = bikeQtys[bike.code] || 0
    if (qty === 0) continue
    if (duration?.isHalfDay) {
      total += qty * bike.halfDayPrice
    } else {
      const days = duration?.nbDays || 1
      const discount = duration?.discountPct || 0
      total += qty * bike.fullDayPrice * days * (1 - discount / 100)
    }
  }
  total += helmetCount * helmetPrice
  if (deliveryType === 'delivery' && deliveryCost) total += deliveryCost
  return total
}

export default function EmbedForm({
  config,
  bikes,
  durations,
}: {
  config: ConfigType
  bikes: BikeType[]
  durations: DurationType[]
}) {
  const [step, setStep] = useState(1)
  const [submitted, setSubmitted] = useState(false)
  const [quoteId, setQuoteId] = useState<number | null>(null)

  useEffect(() => {
    function sendHeight() {
      const h = document.documentElement.scrollHeight
      window.parent.postMessage({ type: 'resize-iframe', height: h }, '*')
    }
    sendHeight()
    const observer = new ResizeObserver(sendHeight)
    observer.observe(document.body)
    return () => observer.disconnect()
  }, [])

  const [state, setState] = useState<QuoteState>({
    bikeQtys: {},
    selectedDuration: durations[0]?.code || '',
    requestedDate: '',
    arrivalTime: '09:00',
    helmetCount: 0,
    deliveryType: 'pickup',
    deliveryAddress: '',
    deliveryKm: null,
    deliveryCost: null,
    fullName: '',
    email: '',
    phone: '',
    message: '',
  })

  const selectedDuration = durations.find((d) => d.code === state.selectedDuration)
  const priceOnRequest = selectedDuration?.priceOnRequest || false
  const estimatedTotal = computeTotal(
    state.bikeQtys,
    bikes,
    selectedDuration,
    state.helmetCount,
    config.helmetPrice,
    state.deliveryType,
    state.deliveryCost
  )

  const totalBikes = Object.values(state.bikeQtys).reduce((a, b) => a + b, 0)

  function update(partial: Partial<QuoteState>) {
    setState((prev) => ({ ...prev, ...partial }))
  }

  if (submitted) {
    return (
      <ConfirmationPage
        config={config}
        state={state}
        bikes={bikes}
        durations={durations}
        estimatedTotal={estimatedTotal}
        priceOnRequest={priceOnRequest}
        quoteId={quoteId}
      />
    )
  }

  return (
    <div className="embed-frame">
      <div className="mb-8 text-center">
        {config.logoUrl && (
          <img src={config.logoUrl} alt={config.companyName} className="h-12 mx-auto mb-5 object-contain" />
        )}
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Réservez vos vélos en ligne
        </h1>
        <p className="text-base text-gray-500 mb-6">
          Obtenez une{' '}
          <span style={{ color: config.primaryColor }} className="font-medium">estimation de prix instantanée</span>
          {' '}et réservez{' '}
          <span style={{ color: config.primaryColor }} className="font-medium">en quelques clics</span>.
        </p>
        <Stepper currentStep={step} primaryColor={config.primaryColor} />
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-[60%] min-w-0">
          {step === 1 && (
            <Step1
              bikes={bikes}
              durations={durations}
              state={state}
              update={update}
              primaryColor={config.primaryColor}
              onNext={() => setStep(2)}
              totalBikes={totalBikes}
            />
          )}
          {step === 2 && (
            <Step2
              config={config}
              state={state}
              update={update}
              totalBikes={totalBikes}
              primaryColor={config.primaryColor}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}
          {step === 3 && (
            <Step3
              config={config}
              state={state}
              update={update}
              bikes={bikes}
              durations={durations}
              estimatedTotal={estimatedTotal}
              priceOnRequest={priceOnRequest}
              primaryColor={config.primaryColor}
              onBack={() => setStep(2)}
              onSubmit={(id) => { setQuoteId(id); setSubmitted(true) }}
            />
          )}
        </div>

        <div className="w-full lg:w-[40%]">
          <div className="lg:sticky lg:top-5">
            <EstimationPanel
              bikes={bikes}
              durations={durations}
              state={state}
              estimatedTotal={estimatedTotal}
              priceOnRequest={priceOnRequest}
              config={config}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
