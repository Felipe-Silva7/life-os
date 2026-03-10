import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'

export function Layout() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-white pb-20">
      <main className="flex-1 overflow-y-auto p-4">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
