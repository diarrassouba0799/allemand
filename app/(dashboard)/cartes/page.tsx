'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/useAuthStore'
import { formatMontant } from '@/lib/utils'
import { Lock, AlertCircle, X } from 'lucide-react'

export default function CartesPage() {
  const router = useRouter()
  const { solde } = useAuthStore()
  const gebuehr = solde * 0.035

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => router.back()}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        <div className="bg-red-600 px-6 py-5 flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Lock size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-white font-bold text-base leading-tight">
              Konto vorübergehend gesperrt
            </h2>
            <p className="text-red-100 text-xs mt-0.5">
              Maßnahme erforderlich, bevor Sie auf Ihre Karten zugreifen können
            </p>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-gray-700 text-sm leading-relaxed">
            Ihr Konto wurde von unserer Compliance-Abteilung{' '}
            <strong>vorübergehend gesperrt</strong>. Um Zugang zur
            Kartenverwaltung zu erhalten, müssen Sie die regulatorischen
            Gebühren in Höhe von <strong>3,5 % Ihres Kontostands</strong>{' '}
            begleichen.
          </p>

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
              Einsicht oder Verwaltung Ihrer Bankkarten verlangt. Ihr Konto
              wird unmittelbar nach Zahlungseingang entsperrt.
            </p>
          </div>
        </div>

        <div className="px-6 pb-6">
          <button
            onClick={() => router.back()}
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