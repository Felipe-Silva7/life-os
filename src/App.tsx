import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AuthGuard } from './components/AuthGuard'
import { Layout } from './components/Layout'
import { Login } from './features/auth/pages/Login'
import { ResetPassword } from './features/auth/pages/ResetPassword'
import { Dashboard } from './features/dashboard/pages/Dashboard'
import { Finance } from './features/finance/pages/Finance'
import { Gym } from './features/gym/pages/Gym'
import { WorkoutRoutineDetails } from './features/gym/pages/WorkoutRoutineDetails'
import { BodyEvolution } from './features/gym/pages/BodyEvolution'
import { ExerciseCatalog } from './features/gym/pages/ExerciseCatalog'
import { Health } from './features/health/pages/Health'
import { CreatinaPage } from './features/health/pages/details/CreatinaPage'
import { WheyPage } from './features/health/pages/details/WheyPage'
import { AguaPage } from './features/health/pages/details/AguaPage'
import { TreinoPage } from './features/health/pages/details/TreinoPage'
import { PedalPage } from './features/health/pages/details/PedalPage'
import { Library } from './features/library/pages/Library'
import { BookDetails } from './features/library/pages/BookDetails'
import { Vehicles } from './features/vehicles/pages/Vehicles'
import { VehicleDetails } from './features/vehicles/pages/VehicleDetails'
import { Profile } from './features/profile/pages/Profile'
import { QuickCheckWidget } from './features/quick-check/pages/QuickCheckWidget'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: false,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            <Route element={<AuthGuard />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/gym" element={<Gym />} />
                <Route path="/gym/exercises" element={<ExerciseCatalog />} />
                <Route path="/gym/routine/:id" element={<WorkoutRoutineDetails />} />
                <Route path="/gym/evolution" element={<BodyEvolution />} />
                <Route path="/health" element={<Health />} />
                <Route path="/health/creatina" element={<CreatinaPage />} />
                <Route path="/health/whey" element={<WheyPage />} />
                <Route path="/health/agua" element={<AguaPage />} />
                <Route path="/health/treino" element={<TreinoPage />} />
                <Route path="/health/pedal" element={<PedalPage />} />
                <Route path="/library" element={<Library />} />
                <Route path="/library/book/:id" element={<BookDetails />} />
                <Route path="/vehicles" element={<Vehicles />} />
                <Route path="/vehicles/:id" element={<VehicleDetails />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/quick-check" element={<QuickCheckWidget />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
