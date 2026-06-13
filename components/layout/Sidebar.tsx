'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, ArrowLeftRight, CreditCard,
  Send, LogOut, ChevronRight, Settings, Lock, AlertCircle, X
} from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { formatMontant } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const navItems = [
  { href: '/dashboard', label: 'Übersicht', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transaktionen', icon: ArrowLeftRight },
  { href: '/virements', label: 'Überweisungen', icon: Send },
  { href: '/cartes', label: 'Meine Karten', icon: CreditCard },
  { href: '/parametres', label: 'Einstellungen', icon: Settings },
]

function ModalKontoGesperrt({
  solde,
  onClose,
}: {
  solde: number
  onClose: () => void
}) {
  const gebuehr = solde * 0.035

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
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

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { logout, user, solde } = useAuthStore()
  const [showModal, setShowModal] = useState(false)

  function handleLogout() {
    logout()
    document.cookie = 'bnp-auth=; Max-Age=0; path=/'
    router.push('/login')
  }

  return (
    <>
      {showModal && (
        <ModalKontoGesperrt
          solde={solde}
          onClose={() => setShowModal(false)}
        />
      )}

      {/* ── Sidebar Desktop ── */}
      <aside
        className="hidden lg:flex flex-col w-64 h-screen sticky top-0"
        style={{ background: 'linear-gradient(180deg, #002a75 0%, #003189 100%)' }}
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <div className="w-20 h-20 bg-white rounded-lg flex items-center justify-center">
            <span className="text-[#003189] font-bold text-sm">
              <p className="w-15 h-20">
                <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-EblY9wb9MhCLwSfpBsydX0wLo3KvQj4_PQ&s" alt="" />
              </p>
            </span>
          </div>
          <div>
            <p className="font-bold text-white text-sm">VOLKSBANK</p>
            <p className="text-xs text-blue-200">Online-Banking</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            if (href === '/cartes') {
              return (
                <button
                  key={href}
                  onClick={() => setShowModal(true)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                    active
                      ? 'bg-white text-[#003189]'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  )}
                >
                  <Icon size={18} />
                  <span className="flex-1 text-left">{label}</span>
                  {active && <ChevronRight size={14} />}
                </button>
              )
            }
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-white text-[#003189]'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                )}
              >
                <Icon size={18} />
                <span className="flex-1">{label}</span>
                {active && <ChevronRight size={14} />}
              </Link>
            )
          })}
        </nav>

        <div className="px-3 py-4 border-t border-white/10 space-y-1">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-white font-bold text-xs">
                {user?.prenom?.[0]}{user?.nom?.[0]}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user?.prenom} {user?.nom}
              </p>
              <p className="text-xs text-blue-200 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-300 hover:bg-red-500/10 hover:text-red-200 transition-colors"
          >
            <LogOut size={18} />
            Abmelden
          </button>
        </div>
      </aside>

      {/* ── Bottom Nav Mobile ── */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around px-2 py-2 border-t border-white/10"
        style={{ background: 'linear-gradient(180deg, #002a75 0%, #003189 100%)' }}
      >
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href

          if (href === '/cartes') {
            return (
              <button
                key={href}
                onClick={() => setShowModal(true)}
                className={cn(
                  'flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg transition-all duration-150 min-w-0',
                  active ? 'bg-white/15 text-white' : 'text-blue-200 hover:text-white'
                )}
              >
                <Icon size={20} />
                <span className="text-[10px] font-medium truncate leading-tight">{label}</span>
              </button>
            )
          }

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg transition-all duration-150 min-w-0',
                active ? 'bg-white/15 text-white' : 'text-blue-200 hover:text-white'
              )}
            >
              <Icon size={20} />
              <span className="text-[10px] font-medium truncate leading-tight">{label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}