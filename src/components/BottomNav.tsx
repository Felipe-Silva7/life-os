import { Link, useLocation } from 'react-router-dom'
import { Home, Car, Activity, Book, User } from 'lucide-react'
import { clsx } from 'clsx'

export function BottomNav() {
  const location = useLocation()
  
  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/vehicles', icon: Car, label: 'Veículos' },
    { path: '/health', icon: Activity, label: 'Saúde' },
    { path: '/library', icon: Book, label: 'Livros' },
    { path: '/profile', icon: User, label: 'Perfil' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-lg border-t border-border pb-safe">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                "flex flex-col items-center justify-center w-full h-full transition-colors duration-200",
                isActive ? "text-primary" : "text-gray-500 hover:text-gray-300"
              )}
            >
              <Icon className={clsx("h-6 w-6 mb-1", isActive && "fill-current/20")} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
