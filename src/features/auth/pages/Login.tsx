import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabaseClient'
import { Mail, Loader2, Lock } from 'lucide-react'

export function Login() {
  const [loading, setLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [resetMessage, setResetMessage] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/'

  const validate = () => {
    let valid = true
    setEmailError('')
    setPasswordError('')
    setResetMessage('')

    if (!email.trim()) {
      setEmailError('Informe seu email.')
      valid = false
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      setEmailError('Informe um email válido.')
      valid = false
    }

    if (!password) {
      setPasswordError('Informe sua senha.')
      valid = false
    } else if (password.length < 6) {
      setPasswordError('A senha deve ter pelo menos 6 caracteres.')
      valid = false
    }

    return valid
  }

  const validateEmailOnly = () => {
    let valid = true
    setEmailError('')

    if (!email.trim()) {
      setEmailError('Informe seu email.')
      valid = false
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      setEmailError('Informe um email válido.')
      valid = false
    }

    return valid
  }

  const formatError = (errorMessage: string) => {
    const normalized = errorMessage.toLowerCase()
    if (normalized.includes('invalid login credentials')) {
      return 'Email ou senha inválidos.'
    }
    if (normalized.includes('email not confirmed')) {
      return 'Confirme seu email antes de entrar.'
    }
    return errorMessage
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setResetMessage('')

    if (!validate()) {
      setLoading(false)
      return
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setMessage(formatError(error.message))
      setLoading(false)
    } else {
      setMessage('')
      setLoading(false)
      navigate(from, { replace: true })
    }
  }

  const handleResetPassword = async () => {
    if (!validateEmailOnly()) {
      return
    }

    setResetLoading(true)
    setResetMessage('')

    const redirectTo = `${window.location.origin}/reset-password`
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })

    if (error) {
      setResetMessage(error.message)
    } else {
      setResetMessage('Enviamos um link de redefinição para seu email.')
    }

    setResetLoading(false)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-white">
      <div className="w-full max-w-md space-y-8 glass-card p-8">
        <div className="text-center">
          <img
            src="/app-icon.jpg"
            alt="Life OS Logo"
            className="w-16 h-16 rounded-2xl mx-auto mb-3 shadow-xl shadow-primary/25 border border-white/10"
          />
          <h2 className="text-3xl font-bold tracking-tight text-white">Life OS</h2>
          <p className="mt-1 text-sm text-gray-400">Entre para organizar sua vida</p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="space-y-4 rounded-md shadow-sm">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Mail className="h-5 w-5 text-gray-500" />
              </div>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="block w-full rounded-xl border-0 bg-surface py-3 pl-10 text-white ring-1 ring-inset ring-border placeholder:text-gray-500 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 transition-all"
                placeholder="Endereço de email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {emailError && (
              <p className="text-sm text-warning">{emailError}</p>
            )}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Lock className="h-5 w-5 text-gray-500" />
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="block w-full rounded-xl border-0 bg-surface py-3 pl-10 text-white ring-1 ring-inset ring-border placeholder:text-gray-500 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 transition-all"
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {passwordError && (
              <p className="text-sm text-warning">{passwordError}</p>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full justify-center rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-white hover:bg-primaryHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'Entrar'
              )}
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={handleResetPassword}
              disabled={resetLoading}
              className="flex w-full items-center justify-center rounded-xl border border-border px-3 py-3 text-sm font-semibold text-gray-200 hover:border-primary hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {resetLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'Esqueci minha senha'
              )}
            </button>
          </div>
          
          {message && (
            <div className="text-center text-sm text-warning">
              {message}
            </div>
          )}
          {resetMessage && (
            <div className="text-center text-sm text-warning">
              {resetMessage}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
