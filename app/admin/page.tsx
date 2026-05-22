'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

type BikeType = {
  id?: number
  code: string
  displayName: string
  subtitle: string
  icon: string
  halfDayPrice: number
  fullDayPrice: number
  isActive: boolean
  sortOrder: number
}

type DurationType = {
  id?: number
  code: string
  displayName: string
  subtitle: string
  nbDays: number
  isHalfDay: boolean
  discountPct: number
  priceOnRequest: boolean
  isActive: boolean
  sortOrder: number
}

type ConfigType = {
  id: number
  slug: string
  companyName: string
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  adminEmail: string
  senderEmail: string
  senderPassword: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  warehouseAddress: string
  warehouseLat: number
  warehouseLng: number
  deliveryPricePerKm: number
  helmetPrice: number
}

const TABS = ['Vélos', 'Durées', 'Livraison & Casques', 'Apparence', 'Email & Accès', 'Intégration']
const ICONS = ['electric', 'mountain', 'city', 'child', 'other']

export default function AdminPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState(0)
  const [config, setConfig] = useState<ConfigType | null>(null)
  const [bikes, setBikes] = useState<BikeType[]>([])
  const [durations, setDurations] = useState<DurationType[]>([])
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [testEmailStatus, setTestEmailStatus] = useState('')
  const [geocoding, setGeocoding] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((data) => {
        setConfig(data.config)
        setBikes(data.bikes)
        setDurations(data.durations)
      })
      .catch(() => router.push('/admin/login'))
  }, [router])

  async function saveConfig(partial: Partial<ConfigType>) {
    if (!config) return
    setSaving(true)
    const updated = { ...config, ...partial }
    setConfig(updated)
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'config', data: partial }),
    })
    setSaving(false)
    flashMsg('Sauvegardé ✓')
  }

  async function saveBikes() {
    setSaving(true)
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'bikes', data: bikes }),
    })
    const r = await fetch('/api/config')
    const data = await r.json()
    setBikes(data.bikes)
    setSaving(false)
    flashMsg('Vélos sauvegardés ✓')
  }

  async function saveDurations() {
    setSaving(true)
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'durations', data: durations }),
    })
    const r = await fetch('/api/config')
    const data = await r.json()
    setDurations(data.durations)
    setSaving(false)
    flashMsg('Durées sauvegardées ✓')
  }

  async function deleteBike(id: number) {
    if (!confirm('Supprimer ce vélo ?')) return
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'deleteBike', data: { id } }),
    })
    setBikes((prev) => prev.filter((b) => b.id !== id))
  }

  async function deleteDuration(id: number) {
    if (!confirm('Supprimer cette durée ?')) return
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'deleteDuration', data: { id } }),
    })
    setDurations((prev) => prev.filter((d) => d.id !== id))
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    setUploadError('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      if (res.ok) {
        const { url } = await res.json()
        await saveConfig({ logoUrl: url })
        flashMsg('Logo mis à jour ✓')
      } else {
        const err = await res.json().catch(() => ({}))
        setUploadError(err.error || `Erreur ${res.status}`)
      }
    } catch (err) {
      setUploadError('Erreur réseau lors de l\'upload')
    } finally {
      setUploadingLogo(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function geocodeWarehouse() {
    if (!config?.warehouseAddress) return
    setGeocoding(true)
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(config.warehouseAddress)}&format=json&limit=1`, {
      headers: { 'User-Agent': 'DinantBike/1.0' }
    })
    if (res.ok) {
      const data = await res.json()
      if (data.length) {
        await saveConfig({ warehouseLat: parseFloat(data[0].lat), warehouseLng: parseFloat(data[0].lon) })
      }
    }
    setGeocoding(false)
  }

  async function handlePasswordChange() {
    setPasswordError('')
    if (newPassword.length < 6) { setPasswordError('Minimum 6 caractères'); return }
    if (newPassword !== confirmPassword) { setPasswordError('Les mots de passe ne correspondent pas'); return }
    await saveConfig({ newPassword } as any)
    setNewPassword('')
    setConfirmPassword('')
    flashMsg('Mot de passe mis à jour ✓')
  }

  async function sendTestEmail() {
    setTestEmailStatus('Envoi...')
    const res = await fetch('/api/test-email', { method: 'POST' })
    if (res.ok) setTestEmailStatus('Email de test envoyé ✓')
    else setTestEmailStatus('Erreur lors de l\'envoi')
    setTimeout(() => setTestEmailStatus(''), 4000)
  }

  async function logout() {
    await fetch('/api/auth', { method: 'DELETE' })
    router.push('/admin/login')
  }

  function flashMsg(msg: string) {
    setSaveMsg(msg)
    setTimeout(() => setSaveMsg(''), 3000)
  }

  function updateBike(idx: number, partial: Partial<BikeType>) {
    setBikes((prev) => prev.map((b, i) => i === idx ? { ...b, ...partial } : b))
  }

  function updateDuration(idx: number, partial: Partial<DurationType>) {
    setDurations((prev) => prev.map((d, i) => i === idx ? { ...d, ...partial } : d))
  }

  function addBike() {
    setBikes((prev) => [...prev, {
      code: '', displayName: '', subtitle: '', icon: 'city',
      halfDayPrice: 0, fullDayPrice: 0, isActive: true, sortOrder: prev.length,
    }])
  }

  function addDuration() {
    setDurations((prev) => [...prev, {
      code: '', displayName: '', subtitle: '', nbDays: 1,
      isHalfDay: false, discountPct: 0, priceOnRequest: false, isActive: true, sortOrder: prev.length,
    }])
  }

  if (!config) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-gray-400">Chargement...</div>
    </div>
  )

  const inputCls = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
  const labelCls = "block text-sm font-medium text-gray-700 mb-1"
  const cardCls = "bg-white rounded-xl border border-gray-200 p-5 space-y-4"

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {config.logoUrl && <img src={config.logoUrl} alt="" className="h-8 object-contain" />}
          <div>
            <h1 className="font-bold text-gray-800">{config.companyName}</h1>
            <p className="text-xs text-gray-400">Interface admin</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {saveMsg && <span className="text-sm text-green-600 font-medium">{saveMsg}</span>}
          <a href={`/embed/${config.slug}`} target="_blank" className="text-sm text-blue-600 hover:underline">
            Voir le formulaire ↗
          </a>
          <button onClick={logout} className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">
            Déconnexion
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-gray-200 bg-white px-6">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === i
                  ? 'border-green-700 text-green-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* TAB 0: Vélos */}
        {activeTab === 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">Types de vélos</h2>
              <button onClick={saveBikes} disabled={saving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50 transition-all">
                {saving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
            {bikes.map((bike, idx) => (
              <div key={idx} className={cardCls}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateBike(idx, { isActive: !bike.isActive })}
                      className={`w-11 h-6 rounded-full transition-colors relative overflow-hidden ${bike.isActive ? 'bg-green-600' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow transition-transform ${bike.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{bike.isActive ? 'Actif' : 'Inactif'}</span>
                  </div>
                  {bike.id && (
                    <button onClick={() => deleteBike(bike.id!)} className="text-red-400 hover:text-red-600 text-sm px-2 py-1 rounded hover:bg-red-50 transition-all">
                      Supprimer
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Code unique</label>
                    <input className={inputCls} value={bike.code} onChange={(e) => updateBike(idx, { code: e.target.value })} placeholder="vttae" />
                  </div>
                  <div>
                    <label className={labelCls}>Nom affiché</label>
                    <input className={inputCls} value={bike.displayName} onChange={(e) => updateBike(idx, { displayName: e.target.value })} placeholder="VTT électrique" />
                  </div>
                  <div className="col-span-2">
                    <label className={labelCls}>Sous-titre</label>
                    <input className={inputCls} value={bike.subtitle} onChange={(e) => updateBike(idx, { subtitle: e.target.value })} placeholder="Description courte" />
                  </div>
                  <div>
                    <label className={labelCls}>Prix demi-journée (€)</label>
                    <input type="number" step="0.01" className={inputCls} value={bike.halfDayPrice} onChange={(e) => updateBike(idx, { halfDayPrice: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label className={labelCls}>Prix journée (€)</label>
                    <input type="number" step="0.01" className={inputCls} value={bike.fullDayPrice} onChange={(e) => updateBike(idx, { fullDayPrice: parseFloat(e.target.value) || 0 })} />
                  </div>
                </div>
              </div>
            ))}
            <button onClick={addBike} className="w-full py-3 rounded-xl border-2 border-dashed border-gray-300 text-gray-500 hover:border-green-600 hover:text-green-600 transition-all text-sm font-medium">
              + Ajouter un vélo
            </button>
          </div>
        )}

        {/* TAB 1: Durées */}
        {activeTab === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">Durées de location</h2>
              <button onClick={saveDurations} disabled={saving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50 transition-all">
                {saving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
            {durations.map((dur, idx) => (
              <div key={idx} className={cardCls}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateDuration(idx, { isActive: !dur.isActive })}
                      className={`w-11 h-6 rounded-full transition-colors relative overflow-hidden ${dur.isActive ? 'bg-green-600' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow transition-transform ${dur.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{dur.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                  {dur.id && (
                    <button onClick={() => deleteDuration(dur.id!)} className="text-red-400 hover:text-red-600 text-sm px-2 py-1 rounded hover:bg-red-50 transition-all">
                      Supprimer
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Code unique</label>
                    <input className={inputCls} value={dur.code} onChange={(e) => updateDuration(idx, { code: e.target.value })} placeholder="1day" />
                  </div>
                  <div>
                    <label className={labelCls}>Nb de jours</label>
                    <input type="number" min="1" className={inputCls} value={dur.nbDays} onChange={(e) => updateDuration(idx, { nbDays: parseInt(e.target.value) || 1 })} />
                  </div>
                  <div>
                    <label className={labelCls}>Nom affiché</label>
                    <input className={inputCls} value={dur.displayName} onChange={(e) => updateDuration(idx, { displayName: e.target.value })} placeholder="1 jour" />
                  </div>
                  <div>
                    <label className={labelCls}>Sous-titre</label>
                    <input className={inputCls} value={dur.subtitle} onChange={(e) => updateDuration(idx, { subtitle: e.target.value })} placeholder="Journée complète" />
                  </div>
                  <div>
                    <label className={labelCls}>Réduction (%)</label>
                    <input type="number" min="0" max="100" className={inputCls} value={dur.discountPct} onChange={(e) => updateDuration(idx, { discountPct: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="flex flex-col gap-3">
                    <label className="flex items-center gap-2 cursor-pointer mt-5">
                      <input type="checkbox" checked={dur.isHalfDay} onChange={(e) => updateDuration(idx, { isHalfDay: e.target.checked })} className="rounded" />
                      <span className="text-sm text-gray-700">Tarif demi-journée</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={dur.priceOnRequest} onChange={(e) => updateDuration(idx, { priceOnRequest: e.target.checked })} className="rounded" />
                      <span className="text-sm text-gray-700">Prix sur demande</span>
                    </label>
                  </div>
                </div>
              </div>
            ))}
            <button onClick={addDuration} className="w-full py-3 rounded-xl border-2 border-dashed border-gray-300 text-gray-500 hover:border-green-600 hover:text-green-600 transition-all text-sm font-medium">
              + Ajouter une durée
            </button>
          </div>
        )}

        {/* TAB 2: Livraison & Casques */}
        {activeTab === 2 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-800">Livraison & Casques</h2>
            <div className={cardCls}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Prix casque (€/casque)</label>
                  <input type="number" step="0.01" className={inputCls} value={config.helmetPrice}
                    onChange={(e) => setConfig({ ...config, helmetPrice: parseFloat(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className={labelCls}>Prix livraison (€/km)</label>
                  <input type="number" step="0.01" className={inputCls} value={config.deliveryPricePerKm}
                    onChange={(e) => setConfig({ ...config, deliveryPricePerKm: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Adresse du dépôt</label>
                <div className="flex gap-2">
                  <input className={inputCls} value={config.warehouseAddress}
                    onChange={(e) => setConfig({ ...config, warehouseAddress: e.target.value })}
                    placeholder="Quai de l'industrie 31, 5590 Ciney" />
                  <button onClick={geocodeWarehouse} disabled={geocoding} className="px-3 py-2 rounded-lg text-sm bg-gray-100 hover:bg-gray-200 whitespace-nowrap disabled:opacity-50">
                    {geocoding ? '...' : '📍 Géocoder'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Latitude</label>
                  <input type="number" step="0.0001" className={inputCls} value={config.warehouseLat}
                    onChange={(e) => setConfig({ ...config, warehouseLat: parseFloat(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className={labelCls}>Longitude</label>
                  <input type="number" step="0.0001" className={inputCls} value={config.warehouseLng}
                    onChange={(e) => setConfig({ ...config, warehouseLng: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Email admin (destinataire des devis)</label>
                <input type="email" className={inputCls} value={config.adminEmail}
                  onChange={(e) => setConfig({ ...config, adminEmail: e.target.value })} placeholder="votre@email.com" />
              </div>
              <button onClick={() => saveConfig({ helmetPrice: config.helmetPrice, deliveryPricePerKm: config.deliveryPricePerKm, warehouseAddress: config.warehouseAddress, warehouseLat: config.warehouseLat, warehouseLng: config.warehouseLng, adminEmail: config.adminEmail })}
                disabled={saving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50">
                {saving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: Apparence */}
        {activeTab === 3 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-800">Apparence</h2>
            <div className={cardCls}>
              <div>
                <label className={labelCls}>Nom de l'entreprise</label>
                <input className={inputCls} value={config.companyName}
                  onChange={(e) => setConfig({ ...config, companyName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Logo</label>
                <div className="flex items-center gap-4 flex-wrap">
                  {config.logoUrl && <img src={config.logoUrl} alt="" className="h-12 object-contain border rounded p-1" />}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2"
                  >
                    {uploadingLogo && (
                      <svg className="animate-spin h-3.5 w-3.5 text-gray-500" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                    )}
                    {uploadingLogo ? 'Upload en cours...' : config.logoUrl ? 'Changer le logo' : 'Uploader un logo'}
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                </div>
                {uploadError && <p className="text-sm text-red-500 mt-2">{uploadError}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Couleur primaire</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={config.primaryColor}
                      onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer border border-gray-300" />
                    <input className={`${inputCls} flex-1`} value={config.primaryColor}
                      onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Couleur d'accentuation</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={config.accentColor}
                      onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer border border-gray-300" />
                    <input className={`${inputCls} flex-1`} value={config.accentColor}
                      onChange={(e) => setConfig({ ...config, accentColor: e.target.value })} />
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="mt-4 p-4 rounded-xl border" style={{ backgroundColor: config.accentColor }}>
                <p className="text-sm font-medium mb-2" style={{ color: config.primaryColor }}>Aperçu des couleurs</p>
                <div className="flex gap-2">
                  <button className="px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: config.primaryColor }}>
                    Bouton principal
                  </button>
                  <div className="px-4 py-2 rounded-lg border-2 text-sm font-semibold" style={{ borderColor: config.primaryColor, color: config.primaryColor }}>
                    Sélectionné
                  </div>
                </div>
              </div>

              <button onClick={() => saveConfig({ companyName: config.companyName, primaryColor: config.primaryColor, accentColor: config.accentColor })}
                disabled={saving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50">
                {saving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: Email & Accès */}
        {activeTab === 4 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-800">Email & Accès</h2>
            <div className={cardCls}>
              <h3 className="font-medium text-gray-700">Configuration email (SMTP)</h3>

              {/* Presets rapides */}
              <div>
                <label className={labelCls}>Fournisseur courant (pré-remplit host & port)</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Gmail', host: 'smtp.gmail.com', port: 587, secure: false },
                    { label: 'Outlook / Office 365', host: 'smtp.office365.com', port: 587, secure: false },
                    { label: 'OVH', host: 'ssl0.ovh.net', port: 587, secure: false },
                    { label: 'Ionos', host: 'smtp.ionos.fr', port: 587, secure: false },
                    { label: 'Yahoo', host: 'smtp.mail.yahoo.com', port: 587, secure: false },
                  ].map((p) => (
                    <button key={p.label} type="button"
                      onClick={() => setConfig({ ...config, smtpHost: p.host, smtpPort: p.port, smtpSecure: p.secure })}
                      className="px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-gray-50 transition-all"
                      style={{ borderColor: config.smtpHost === p.host ? '#1a5c3a' : '#e5e7eb', color: config.smtpHost === p.host ? '#1a5c3a' : '#6b7280' }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className={labelCls}>Serveur SMTP (host)</label>
                  <input className={inputCls} value={config.smtpHost}
                    onChange={(e) => setConfig({ ...config, smtpHost: e.target.value })} placeholder="smtp.gmail.com" />
                </div>
                <div>
                  <label className={labelCls}>Port</label>
                  <input type="number" className={inputCls} value={config.smtpPort}
                    onChange={(e) => setConfig({ ...config, smtpPort: parseInt(e.target.value) || 587 })} placeholder="587" />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={config.smtpSecure}
                  onChange={(e) => setConfig({ ...config, smtpSecure: e.target.checked })} className="rounded" />
                <span className="text-sm text-gray-700">SSL/TLS (port 465)</span>
              </label>

              <div>
                <label className={labelCls}>Email expéditeur</label>
                <input type="email" className={inputCls} value={config.senderEmail}
                  onChange={(e) => setConfig({ ...config, senderEmail: e.target.value })} placeholder="votre@email.com" />
              </div>
              <div>
                <label className={labelCls}>Mot de passe / mot de passe d'application</label>
                <input type="password" className={inputCls} value={config.senderPassword}
                  onChange={(e) => setConfig({ ...config, senderPassword: e.target.value })} placeholder="••••••••••••" />
                <p className="text-xs text-gray-400 mt-1">Pour Gmail : générez un mot de passe d'application dans les paramètres de sécurité Google</p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => saveConfig({ senderEmail: config.senderEmail, senderPassword: config.senderPassword, smtpHost: config.smtpHost, smtpPort: config.smtpPort, smtpSecure: config.smtpSecure })}
                  disabled={saving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50">
                  {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
                <button onClick={sendTestEmail} className="px-4 py-2 rounded-lg text-sm border border-gray-300 hover:bg-gray-50">
                  Tester l'envoi
                </button>
                {testEmailStatus && <span className="text-sm text-green-600">{testEmailStatus}</span>}
              </div>
            </div>

            <div className={cardCls}>
              <h3 className="font-medium text-gray-700">Changer le mot de passe admin</h3>
              <div>
                <label className={labelCls}>Nouveau mot de passe</label>
                <input type="password" className={inputCls} value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setPasswordError('') }} placeholder="Minimum 6 caractères" />
              </div>
              <div>
                <label className={labelCls}>Confirmer le mot de passe</label>
                <input type="password" className={inputCls} value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError('') }} placeholder="Répétez le mot de passe" />
              </div>
              {passwordError && <p className="text-sm text-red-500">{passwordError}</p>}
              <button onClick={handlePasswordChange} disabled={!newPassword || saving}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50">
                Mettre à jour le mot de passe
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: Intégration */}
        {activeTab === 5 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-800">Intégration iframe</h2>
            <div className={cardCls}>
              <p className="text-sm text-gray-600">
                Copiez ce code et collez-le dans votre site web. Le formulaire s'adapte automatiquement à la hauteur du contenu.
              </p>

              {(() => {
                const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || typeof window !== 'undefined' ? window.location.origin : 'https://votre-domaine.com'
                const iframeCode = `<!-- Formulaire de réservation ${config.companyName} -->
<iframe
  id="dinant-bike-form"
  src="${typeof window !== 'undefined' ? window.location.origin : 'https://votre-domaine.com'}/embed/${config.slug}"
  width="100%"
  style="border:none; border-radius:12px; min-height:600px;"
  frameborder="0"
  scrolling="no"
  title="Formulaire de location de vélos"
></iframe>
<script>
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'resize-iframe') {
      var iframe = document.getElementById('dinant-bike-form');
      if (iframe) iframe.style.height = e.data.height + 'px';
    }
  });
</script>`

                return (
                  <div>
                    <label className={labelCls}>Code à intégrer</label>
                    <div className="relative">
                      <pre className="bg-gray-900 text-green-400 rounded-lg p-4 text-xs overflow-x-auto whitespace-pre-wrap break-all font-mono">
                        {iframeCode}
                      </pre>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(iframeCode)
                          flashMsg('Code copié ✓')
                        }}
                        className="absolute top-2 right-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded-lg transition-all"
                      >
                        Copier
                      </button>
                    </div>
                  </div>
                )
              })()}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-medium text-blue-800 mb-1">Comment intégrer</p>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Copiez le code ci-dessus</li>
                  <li>Collez-le dans le HTML de votre page (Wordpress, Wix, Webflow…)</li>
                  <li>Le formulaire s'adapte automatiquement à la largeur et à la hauteur</li>
                </ol>
              </div>

              <div>
                <label className={labelCls}>Aperçu direct</label>
                <a
                  href={`${typeof window !== 'undefined' ? window.location.origin : ''}/embed/${config.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 text-sm text-green-700 hover:underline font-medium"
                >
                  Ouvrir le formulaire ↗
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
