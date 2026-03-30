import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Loader2 } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'

export function ResetPassword() {
  const [checking, setChecking] = useState(true)
  const [sessionReady, setSessionReady] = useState(false)
  const [sessionMessage, setSessionMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const prepareSession = async () => {
      setChecking(true)
      setSessionMessage('')

      const hash = window.location.hash.replace('#', '')
      const params = new URLSearchParams(hash)
      const accessToken = params.get('access_token')
      const refreshToken = params.get('refresh_token')

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        window.history.replaceState(null, '', window.location.pathname)
        if (error) {
          setSessionMessage('Link inválido ou expirado. Solicite um novo link.')
          setSessionReady(false)
          setChecking(false)
          return
        }
      }

      const { data } = await supabase.auth.getSession()
      if (data.session) {
        setSessionReady(true)
      } else {
        setSessionMessage('Abra o link de redefinição enviado por email.')
        setSessionReady(false)
      }
      setChecking(false)
    }

    prepareSession()
  }, [])

  const validate = () => {
    let valid = true
    setPasswordError('')
    setConfirmError('')

    if (!password) {
      setPasswordError('Informe a nova senha.')
      valid = false
    } else if (password.length < 6) {
      setPasswordError('A senha deve ter pelo menos 6 caracteres.')
      valid = false
    }

    if (!confirmPassword) {
      setConfirmError('Confirme a nova senha.')
      valid = false
    } else if (confirmPassword !== password) {
      setConfirmError('As senhas não conferem.')
      valid = false
    }

    return valid
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setMessage('')

    if (!sessionReady) {
      setMessage('Abra o link de redefinição enviado por email.')
      return
    }

    if (!validate()) {
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setMessage(error.message)
      setLoading(false)
      return
    }

    await supabase.auth.signOut()
    setLoading(false)
    navigate('/login', { replace: true })
  }

  if (checking) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background text-primary">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-white">
      <div className="w-full max-w-md space-y-8 glass-card p-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-primary">Redefinir senha</h2>
          <p className="mt-2 text-sm text-gray-400">Crie uma nova senha para sua conta</p>
        </div>

        {sessionMessage && (
          <div className="text-center text-sm text-warning">{sessionMessage}</div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4 rounded-md shadow-sm">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Lock className="h-5 w-5 text-gray-500" />
              </div>
              <input
                id="new-password"
                name="new-password"
                type="password"
                autoComplete="new-password"
                required
                className="block w-full rounded-xl border-0 bg-surface py-3 pl-10 text-white ring-1 ring-inset ring-border placeholder:text-gray-500 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 transition-all"
                placeholder="Nova senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {passwordError && (
              <p className="text-sm text-warning">{passwordError}</p>
            )}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Lock className="h-5 w-5 text-gray-500" />
              </div>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                className="block w-full rounded-xl border-0 bg-surface py-3 pl-10 text-white ring-1 ring-inset ring-border placeholder:text-gray-500 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 transition-all"
                placeholder="Confirmar senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            {confirmError && (
              <p className="text-sm text-warning">{confirmError}</p>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={!sessionReady || loading}
              className="group relative flex w-full justify-center rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-white hover:bg-primaryHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'Salvar nova senha'
              )}
            </button>
          </div>

          {message && (
            <div className="text-center text-sm text-warning">
              {message}
            </div>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-sm font-semibold text-primary hover:text-primaryHover transition-all"
            >
              Voltar ao login
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
