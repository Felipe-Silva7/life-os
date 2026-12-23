import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { startSync } from './store.ts'
import { startPhone } from './phone.ts'

startPhone()
startSync()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
