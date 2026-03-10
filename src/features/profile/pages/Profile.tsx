import { useState, useEffect, type FormEvent } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { useProfile, useUpdateProfile } from '../hooks/useProfile'
import { User, Mail, Phone, FileText, Camera, Save, LogOut } from 'lucide-react'
import { clsx } from 'clsx'

export function Profile() {
  const { user, signOut } = useAuth()
  const { data: profile, isLoading } = useProfile(user?.id)
  const updateProfile = useUpdateProfile()

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    if (profile) {
      setNome(profile.nome || '')
      setEmail(profile.email || user?.email || '')
      setTelefone(profile.telefone || '')
      setBio(profile.bio || '')
      setAvatarUrl(profile.avatar_url || '')
    }
  }, [profile, user])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return

    updateProfile.mutate({
      userId: user.id,
      updates: {
        nome,
        telefone,
        bio,
        avatar_url: avatarUrl
      }
    }, {
      onSuccess: () => {
        setIsEditing(false)
      }
    })
  }

  if (isLoading) return <div className="p-4">Carregando...</div>

  return (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Meu Perfil</h1>
        <button 
          onClick={() => setIsEditing(!isEditing)}
          className={clsx(
            "px-4 py-2 rounded-xl font-medium transition-colors",
            isEditing ? "bg-surface text-gray-400" : "bg-primary text-white"
          )}
        >
          {isEditing ? 'Cancelar' : 'Editar'}
        </button>
      </header>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Avatar Section */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative group">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-surface shadow-2xl bg-surface flex items-center justify-center">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User size={48} className="text-gray-600" />
              )}
            </div>
            {isEditing && (
              <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera size={24} className="text-white" />
              </div>
            )}
          </div>
          {isEditing && (
            <input 
              value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)}
              className="w-full max-w-xs bg-surface border border-border rounded-xl p-2 text-xs text-center text-gray-400 focus:text-white outline-none focus:border-primary"
              placeholder="Cole a URL da sua imagem aqui..."
            />
          )}
          {!isEditing && (
            <div className="text-center">
              <h2 className="text-xl font-bold text-white">{nome || 'Usuário sem nome'}</h2>
              <p className="text-sm text-gray-400">{email}</p>
            </div>
          )}
        </div>

        {/* Info Cards */}
        <div className="space-y-4">
          <div className="glass-card p-4 space-y-4">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Informações Pessoais</h3>
            
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <User size={14} /> Nome Completo
                </label>
                {isEditing ? (
                  <input 
                    value={nome} onChange={e => setNome(e.target.value)}
                    className="w-full bg-background border border-border rounded-lg p-3 text-white outline-none focus:border-primary"
                    placeholder="Seu nome"
                  />
                ) : (
                  <p className="text-white font-medium">{nome || '-'}</p>
                )}
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <Mail size={14} /> Email
                </label>
                <p className="text-white font-medium opacity-50 cursor-not-allowed">{email}</p>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <Phone size={14} /> Telefone
                </label>
                {isEditing ? (
                  <input 
                    value={telefone} onChange={e => setTelefone(e.target.value)}
                    className="w-full bg-background border border-border rounded-lg p-3 text-white outline-none focus:border-primary"
                    placeholder="(00) 00000-0000"
                  />
                ) : (
                  <p className="text-white font-medium">{telefone || '-'}</p>
                )}
              </div>
            </div>
          </div>

          <div className="glass-card p-4">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Bio</h3>
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <FileText size={14} /> Sobre mim
                </label>
                {isEditing ? (
                  <textarea 
                    value={bio} onChange={e => setBio(e.target.value)}
                    className="w-full bg-background border border-border rounded-lg p-3 text-white outline-none focus:border-primary min-h-[100px] resize-none"
                    placeholder="Escreva um pouco sobre você..."
                  />
                ) : (
                  <p className="text-white font-medium leading-relaxed">{bio || 'Nenhuma descrição informada.'}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {isEditing && (
          <button 
            type="submit"
            className="w-full py-3 bg-primary rounded-xl text-white font-bold hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
          >
            <Save size={20} />
            Salvar Alterações
          </button>
        )}
      </form>

      <div className="pt-8 border-t border-border">
        <button 
          onClick={() => signOut()}
          className="w-full bg-red-500/10 text-red-500 border border-red-500/20 py-3 rounded-xl hover:bg-red-500/20 transition-colors flex items-center justify-center gap-2 font-medium"
        >
          <LogOut size={20} />
          Sair da Conta
        </button>
      </div>
    </div>
  )
}
