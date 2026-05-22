'use client'

function IconBike({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5.5" cy="17.5" r="3.5"/>
      <circle cx="18.5" cy="17.5" r="3.5"/>
      <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2"/>
    </svg>
  )
}

function IconOptions({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  )
}

function IconPerson({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  )
}

function IconCheck({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}

const STEP_ICONS = [IconBike, IconOptions, IconPerson]
const STEP_LABELS = ['Votre location', 'Options', 'Coordonnées']

export default function Stepper({ currentStep, primaryColor }: { currentStep: number; primaryColor: string }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      {/* Icon row with centered connector lines */}
      <div className="relative grid grid-cols-3 mb-2">
        {/* Full-width line, vertically centered, covered by icon backgrounds */}
        <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 flex pointer-events-none px-[calc(100%/6)]">
          <div className="w-1/2 h-0.5 rounded" style={{ backgroundColor: currentStep > 1 ? primaryColor : '#e5e7eb' }} />
          <div className="w-1/2 h-0.5 rounded" style={{ backgroundColor: currentStep > 2 ? primaryColor : '#e5e7eb' }} />
        </div>
        {STEP_LABELS.map((_, i) => {
          const num = i + 1
          const done = currentStep > num
          const active = currentStep === num
          const Icon = STEP_ICONS[i]
          return (
            <div key={num} className="flex justify-center relative z-10">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center transition-all"
                style={{
                  backgroundColor: done || active ? primaryColor : '#F5F5F4',
                  color: done || active ? 'white' : '#6b7280',
                }}
              >
                {done ? <IconCheck size={18} /> : <Icon size={20} />}
              </div>
            </div>
          )
        })}
      </div>

      {/* Label row */}
      <div className="grid grid-cols-3">
        {STEP_LABELS.map((label, i) => {
          const num = i + 1
          const active = currentStep === num
          return (
            <div key={num} className="flex justify-center">
              <span className="text-xs font-medium text-center" style={{ color: active ? primaryColor : '#6b7280' }}>
                {label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
