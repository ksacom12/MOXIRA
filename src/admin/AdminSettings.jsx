
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function AdminSettings() {
  const [whatsappNumber, setWhatsappNumber] = useState('966553335219')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  useEffect(() => {
    async function loadSettings() {
      const { data, error } = await supabase
        .from('site_settings')
        .select('setting_value')
        .eq('setting_key', 'whatsapp_number')
        .maybeSingle()

      if (error) {
        setMessage('تعذر تحميل الإعدادات: ' + error.message)
        setMessageType('error')
      } else if (data?.setting_value) {
        setWhatsappNumber(data.setting_value)
      }

      setLoading(false)
    }

    loadSettings()
  }, [])

  async function handleSave(event) {
    event.preventDefault()

    if (saving) return

    let number = whatsappNumber.replace(/\D/g, '')

    if (number.startsWith('05')) {
      number = '966' + number.substring(1)
    }

    if (!/^9665\d{8}$/.test(number)) {
      setMessage('أدخل رقم جوال سعودي صحيحاً، مثل 05xxxxxxxx')
      setMessageType('error')
      return
    }

    setSaving(true)
    setMessage('')

    const { error } = await supabase
      .from('site_settings')
      .upsert(
        {
          setting_key: 'whatsapp_number',
          setting_value: number,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'setting_key' }
      )

    if (error) {
      setMessage('تعذر حفظ الرقم: ' + error.message)
      setMessageType('error')
    } else {
      setWhatsappNumber(number)
      setMessage('تم حفظ رقم الواتساب بنجاح.')
      setMessageType('success')
    }

    setSaving(false)
  }

  return (
    <div className="admin-settings">
      <div className="admin-panel">
        <span className="admin-panel-label">CONTACT SETTINGS</span>

        <h2>إعدادات التواصل</h2>

        <p>
          يمكنك تغيير رقم الواتساب الذي يستقبل طلبات العملاء
          من خلال هذه الصفحة.
        </p>

        {loading ? (
          <p>جارٍ تحميل الإعدادات...</p>
        ) : (
          <form onSubmit={handleSave} className="admin-service-form">
            <label htmlFor="admin-whatsapp">رقم الواتساب</label>

            <input
              id="admin-whatsapp"
              type="tel"
              value={whatsappNumber}
              onChange={(event) => setWhatsappNumber(event.target.value)}
              placeholder="05xxxxxxxx"
              required
            />

            <small>
              أدخل رقم الجوال السعودي، ويمكنك كتابته بصيغة 05 أو 966.
            </small>

            <div className="admin-service-actions">
              <button type="submit" disabled={saving}>
                {saving ? 'جارٍ الحفظ...' : 'حفظ رقم الواتساب'}
              </button>
            </div>
          </form>
        )}

        {message && (
          <p
            className="admin-service-message"
            role="status"
            style={{
              color: messageType === 'error' ? '#ff7777' : '#75d69a',
            }}
          >
            {message}
          </p>
        )}
      </div>
    </div>
  )
}

export default AdminSettings
