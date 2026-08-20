import { Link, useLocation } from 'react-router-dom'
import { Home, Wallet, Dumbbell, Book, User } from 'lucide-react'
import { clsx } from 'clsx'

export function BottomNav() {
  const location = useLocation()
  
  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/finance', icon: Wallet, label: 'Financeiro' },
    { path: '/gym', icon: Dumbbell, label: 'Treinos' },
    { path: '/library', icon: Book, label: 'Livros' },
    { path: '/profile', icon: User, label: 'Perfil' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-xl border-t border-border pb-safe">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path))
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                "flex flex-col items-center justify-center w-full h-full transition-all duration-200",
                isActive ? "text-primary scale-105" : "text-gray-500 hover:text-gray-300"
              )}
            >
              <Icon className={clsx("h-5 w-5 mb-1", isActive && "fill-current/20 stroke-[2.5px]")} />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
