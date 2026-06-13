'use client'
import { useState, useEffect } from 'react'
import { CheckCircle, AlertCircle, Shield, ArrowRight, Clock, Lock, X } from 'lucide-react'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { useAuthStore } from '@/store/useAuthStore'
import { formatMontant } from '@/lib/utils'
import { verifierCodeVirement } from '@/lib/auth'

type Etape = 'formulaire' | 'confirmation' | '2fa' | 'succes'

function Compte48h({ dateEnvoi }: { dateEnvoi: number }) {
  const dateCible = dateEnvoi + 48 * 60 * 60 * 1000
  const [restant, setRestant] = useState(dateCible - Date.now())

  useEffect(() => {
    const interval = setInterval(() => {
      const r = dateCible - Date.now()
      setRestant(r)
      if (r <= 0) clearInterval(interval)
    }, 1000)
    return () => clearInterval(interval)
  }, [dateCible])

  if (restant <= 0) {
    return <span className="text-green-600 font-semibold">Gutgeschrieben</span>
  }

  const heures = Math.floor(restant / (1000 * 60 * 60))
  const minutes = Math.floor((restant % (1000 * 60 * 60)) / (1000 * 60))
  const secondes = Math.floor((restant % (1000 * 60)) / 1000)

  return (
    <span className="font-mono font-semibold text-amber-700">
      {String(heures).padStart(2, '0')}h {String(minutes).padStart(2, '0')}m {String(secondes).padStart(2, '0')}s
    </span>
  )
}

// ── Modal Konto Gesperrt ──────────────────────────────────────────────────────
function ModalKontoGesperrt({
  solde,
  onClose,
}: {
  solde: number
  onClose: () => void
}) {
  const gebuehr = solde * 0.035

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Karte */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Roter Balken oben */}
        <div className="bg-red-600 px-6 py-5 flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Lock size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-white font-bold text-base leading-tight">
              Konto vorübergehend gesperrt
            </h2>
            <p className="text-red-100 text-xs mt-0.5">
              Maßnahme erforderlich vor jeder Überweisung
            </p>
          </div>
        </div>

        {/* Inhalt */}
        <div className="px-6 py-5 space-y-4">
          <p className="text-gray-700 text-sm leading-relaxed">
            Ihr Konto wurde von unserer Compliance-Abteilung{' '}
            <strong>vorübergehend gesperrt</strong>. Um Ihr Konto zu entsperren
            und Ihre Überweisung abzuschließen, müssen Sie die regulatorischen
            Gebühren in Höhe von <strong>3,5 % Ihres Kontostands</strong> begleichen.
          </p>

          {/* Berechnung */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Aktueller Kontostand</span>
              <span className="font-mono font-medium text-gray-800">
                {formatMontant(solde)}
              </span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Regulatorischer Satz</span>
              <span className="font-medium text-gray-800">3,5 %</span>
            </div>
            <div className="h-px bg-gray-200" />
            <div className="flex justify-between">
              <span className="font-semibold text-gray-900">Zu zahlender Betrag</span>
              <span className="font-bold text-red-600 text-base">
                {formatMontant(gebuehr)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
            <AlertCircle size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700">
              Diese Zahlung wird von unserer Compliance-Abteilung vor jeder
              Überweisungsoperation verlangt. Ihr Konto wird unmittelbar nach
              Zahlungseingang entsperrt.
            </p>
          </div>
        </div>

        {/* Schaltfläche */}
        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full border border-gray-300 text-gray-600 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors text-sm flex items-center justify-center gap-2"
          >
            <X size={15} />
            Schließen
          </button>
        </div>
      </div>
    </div>
  )
}

export default function VirementForm() {
  const {
    solde,
    retirerMontant,
    setAlerteSecurite,
    ajouterTransaction,
    ajouterVirementEnCours,
    virementEnAttente,
    clearVirementEnAttente,
  } = useAuthStore()

  const [etape, setEtape] = useState<Etape>(
    virementEnAttente ? '2fa' : 'formulaire'
  )
  const [form, setForm] = useState({
    beneficiaire: virementEnAttente?.beneficiaire ?? '',
    iban:         virementEnAttente?.iban         ?? '',
    montant:      virementEnAttente?.montant       ?? '',
    motif:        virementEnAttente?.motif         ?? '',
  })

  const [code2fa, setCode2fa] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [reference, setReference] = useState('')
  const [dateEnvoi, setDateEnvoi] = useState(0)
  const [showModalBloque, setShowModalBloque] = useState(false)

  const montantNum = parseFloat(form.montant) || 0
  const estInhabituel = montantNum > 500

  function validate(): boolean {
    const e: Record<string, string> = {}
    if (!form.beneficiaire.trim()) e.beneficiaire = 'Name des Empfängers erforderlich'
    if (!form.iban.trim() || form.iban.replace(/\s/g, '').length < 14)
      e.iban = 'Ungültige IBAN (mindestens 14 Zeichen)'
    if (!form.montant || montantNum <= 0) e.montant = 'Ungültiger Betrag'
    if (montantNum > solde)
      e.montant = `Unzureichendes Guthaben (verfügbar: ${formatMontant(solde)})`
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSoumettre(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setShowModalBloque(true)
  }

  async function handleValider2FA(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))

    if (!verifierCodeVirement(code2fa)) {
      setErrors({ code: 'Falscher Code. Bitte erneut versuchen.' })
      setLoading(false)
      return
    }

    const maintenant = Date.now()
    const ref = `VIR-${maintenant}`
    const dateStr = new Date().toISOString().split('T')[0]

    retirerMontant(montantNum)

    ajouterTransaction({
      id: ref,
      date: dateStr,
      libelle: `ÜBERWEISUNG AN ${form.beneficiaire.toUpperCase()}${form.motif ? ' - ' + form.motif : ''}`,
      montant: -montantNum,
      type: 'debit',
      categorie: 'Überweisung',
      compteId: 'c1',
    })

    ajouterVirementEnCours({
      id: ref,
      beneficiaire: form.beneficiaire,
      montant: montantNum,
      motif: form.motif,
      dateEnvoi: maintenant,
      dateCreditPrevue: maintenant + 48 * 60 * 60 * 1000,
    })

    if (estInhabituel) {
      setAlerteSecurite({
        active: true,
        montant: montantNum,
        beneficiaire: form.beneficiaire,
      })
    }

    clearVirementEnAttente?.()

    setReference(ref)
    setDateEnvoi(maintenant)
    setEtape('succes')
    setLoading(false)
  }

  // ── Erfolg ────────────────────────────────
  if (etape === 'succes') {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-5">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle size={36} className="text-[#003189]" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Überweisung gesendet!</h3>
          <p className="text-gray-500 text-sm">
            {formatMontant(montantNum)} abgebucht an{' '}
            <strong>{form.beneficiaire}</strong>
          </p>
          <p className="text-xs text-gray-400 bg-gray-50 rounded-lg px-4 py-2 font-mono">
            {reference}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-amber-600" />
            <p className="font-semibold text-amber-900 text-sm">
              Gutschrift voraussichtlich in
            </p>
          </div>
          <div className="text-2xl text-center py-2">
            <Compte48h dateEnvoi={dateEnvoi} />
          </div>
          <div className="w-full bg-amber-100 rounded-full h-1.5">
            <div className="bg-amber-500 h-1.5 rounded-full w-full animate-pulse" />
          </div>
          <p className="text-xs text-amber-700 text-center">
            Die Überweisung wird dem Konto von{' '}
            <strong>{form.beneficiaire}</strong> innerhalb von 48 Stunden gutgeschrieben.
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg p-3 space-y-1 text-xs text-gray-500">
          <p>Betrag sofort vom Konto abgebucht</p>
          <p>Transaktion in Ihrem Verlauf gespeichert</p>
          <p>Gutschrift auf Empfängerkonto: innerhalb von 48 Wertstunden</p>
        </div>

        <Button
          className="w-full"
          style={{ backgroundColor: '#003189' }}
          onClick={() => {
            setEtape('formulaire')
            setForm({ beneficiaire: '', iban: '', montant: '', motif: '' })
            setCode2fa('')
            setErrors({})
          }}
        >
          Neue Überweisung
        </Button>
      </div>
    )
  }

  // ── 2FA ───────────────────────────────────
  if (etape === '2fa') {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
            <Shield size={20} className="text-[#003189]" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Bestätigung per SMS</h3>
            <p className="text-xs text-gray-500">
              Code gesendet an +49 15x xx xx xx 42
            </p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1">
            Zusammenfassung
          </p>
          <div className="flex justify-between">
            <span className="text-gray-500">Empfänger</span>
            <span className="font-medium">{form.beneficiaire}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Betrag</span>
            <span className="font-semibold text-gray-900">
              {formatMontant(montantNum)}
            </span>
          </div>
          {form.motif && (
            <div className="flex justify-between">
              <span className="text-gray-500">Verwendungszweck</span>
              <span>{form.motif}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleValider2FA} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Bestätigungscode (6 Ziffern)
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={code2fa}
              onChange={(e) => setCode2fa(e.target.value.replace(/\D/g, ''))}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-center text-xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#003189] focus:border-transparent"
            />
          </div>
          {errors.code && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg text-center">
              {errors.code}
            </p>
          )}
          <button
            type="submit"
            disabled={code2fa.length !== 6 || loading}
            className="w-full bg-[#003189] hover:bg-[#002070] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 rounded-xl transition-colors"
          >
            {loading ? 'Wird geprüft...' : 'Überweisung bestätigen'}
          </button>
          <button
            type="button"
            onClick={() => setEtape('confirmation')}
            className="w-full text-sm text-gray-400 hover:text-gray-600 py-1"
          >
            Zurück
          </button>
        </form>
      </div>
    )
  }

  // ── Bestätigung ───────────────────────────
  if (etape === 'confirmation') {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
        <h3 className="font-semibold text-gray-900 pb-4 border-b border-gray-100">
          Überweisung bestätigen
        </h3>
        <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Von</p>
            <p className="font-medium text-sm">Girokonto</p>
            <p className="text-xs text-gray-500">{formatMontant(solde)} verfügbar</p>
          </div>
          <ArrowRight size={20} className="text-gray-400" />
          <div className="text-right">
            <p className="text-xs text-gray-400 mb-0.5">An</p>
            <p className="font-medium text-sm">{form.beneficiaire}</p>
            <p className="text-xs text-gray-500 font-mono">
              {form.iban.slice(0, 12)}...
            </p>
          </div>
        </div>
        <div className="text-center py-2">
          <p className="text-3xl font-bold text-gray-900">
            {formatMontant(montantNum)}
          </p>
          {form.motif && (
            <p className="text-sm text-gray-400 mt-1">"{form.motif}"</p>
          )}
        </div>
        {estInhabituel && (
          <div className="flex gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
            <AlertCircle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700">
              <strong>Ungewöhnliche Überweisung</strong> — Eine SMS-Verifizierung wird erforderlich sein.
            </p>
          </div>
        )}
        <div className="flex gap-3">
          <button
            onClick={() => setEtape('formulaire')}
            className="flex-1 border border-gray-300 text-gray-700 font-medium py-2.5 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Bearbeiten
          </button>
          <button
            onClick={() => setEtape('2fa')}
            className="flex-1 bg-[#003189] hover:bg-[#002070] text-white font-medium py-2.5 rounded-xl transition-colors"
          >
            Weiter
          </button>
        </div>
      </div>
    )
  }

  // ── Formular ──────────────────────────────
  return (
    <>
      {showModalBloque && (
        <ModalKontoGesperrt
          solde={solde}
          onClose={() => setShowModalBloque(false)}
        />
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="mb-6 pb-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Überweisung durchführen</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Verfügbares Guthaben :{' '}
            <span className="font-semibold text-[#003189]">
              {formatMontant(solde)}
            </span>
          </p>
        </div>
        <form onSubmit={handleSoumettre} className="space-y-5">
          <Input
            label="Name des Empfängers"
            placeholder="Max Mustermann"
            value={form.beneficiaire}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, beneficiaire: e.target.value })}
            error={errors.beneficiaire}
          />
          <Input
            label="IBAN"
            placeholder="DE89 3704 0044 0532 ..."
            value={form.iban}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, iban: e.target.value })}
            error={errors.iban}
          />
          <Input
            label="Betrag (EUR)"
            type="number"
            placeholder="0.00"
            min="0.01"
            step="0.01"
            value={form.montant}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, montant: e.target.value })}
            error={errors.montant}
          />
          <Input
            label="Verwendungszweck (optional)"
            placeholder="Restauranterstattung..."
            value={form.motif}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, motif: e.target.value })}
          />
          <div className="flex gap-2 bg-blue-50 border border-blue-100 rounded-lg p-3">
            <AlertCircle size={15} className="text-[#003189] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[#003189]">
              Bitte prüfen Sie die IBAN vor der Bestätigung. Überweisungen sind unwiderruflich.
            </p>
          </div>
          <button
            type="submit"
            className="w-full bg-[#003189] hover:bg-[#002070] text-white font-medium py-3 rounded-xl transition-colors"
          >
            Überweisung prüfen
          </button>
        </form>
      </div>
    </>
  )
}