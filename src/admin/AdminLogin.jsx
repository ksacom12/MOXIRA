
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import './AdminLogin.css'

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (loginError) throw loginError

      const { data: admin, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle()

      if (adminError) throw adminError

      if (!admin) {
        await supabase.auth.signOut()
        throw new Error('هذا الحساب غير مخوّل لدخول لوحة الإدارة.')
      }

      onLogin(data.user)
    } catch (err) {
      setError(err.message || 'تعذر تسجيل الدخول.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-logo">
          MOXIRA<span>®</span>
        </div>

        <p className="admin-login-label">PRIVATE ADMINISTRATION</p>

        <h1>مرحباً بعودتك</h1>

        <p className="admin-login-description">
          سجّل الدخول للوصول إلى لوحة إدارة MOXIRA.
        </p>

        <form onSubmit={handleLogin}>
          <label htmlFor="admin-email">البريد الإلكتروني</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">كلمة المرور</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="أدخل كلمة المرور"
            autoComplete="current-password"
            required
          />

          {error && <p className="admin-login-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'جارٍ التحقق...' : 'تسجيل الدخول'}
          </button>
        </form>

        <p className="admin-login-footer">
          MOXIRA® — AUTHORIZED ACCESS ONLY
        </p>
      </div>
    </main>
  )
}

export default AdminLogin
