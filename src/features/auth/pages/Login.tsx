import { useState, type FormEvent } from 'react'
import { supabase } from '../../../lib/supabaseClient'
import { Mail, Loader2 } from 'lucide-react'

export function Login() {
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    
    // Tenta login com Magic Link para simplicidade de UX (passwordless)
    // Ou poderia ser email/senha. O prompt não especificou, mas "Auth" do Supabase geralmente sugere magic link ou social.
    // Vou usar Magic Link pois é mais moderno e seguro por padrão.
    const { error } = await supabase.auth.signInWithOtp({ email })

    if (error) {
      setMessage(error.message)
      setLoading(false)
    } else {
      setMessage('Verifique seu email para o link de login!')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-white">
      <div className="w-full max-w-md space-y-8 glass-card p-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-primary">Life OS</h2>
          <p className="mt-2 text-sm text-gray-400">Entre para organizar sua vida</p>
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
                'Enviar Magic Link'
              )}
            </button>
          </div>
          
          {message && (
            <div className={`text-center text-sm ${message.includes('error') ? 'text-warning' : 'text-success'}`}>
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
