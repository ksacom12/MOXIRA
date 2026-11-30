
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function ContactSection() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    service: '',
    videoGoal: '',
    details: '',
  })

  const [services, setServices] = useState([])
  const [loadingServices, setLoadingServices] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [whatsappUrl, setWhatsappUrl] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('966553335219')

  const videoGoals = [
    'إعلانات وتسويق لجذب عملاء جدد',
    'إنشاء محتوى ريلز للسوشيال ميديا',
    'عرض منتج وإبراز مميزاته',
    'الترويج لخدمة أو نشاط تجاري',
    'بناء الهوية التجارية وزيادة الوعي بالعلامة',
    'هدف آخر',
  ]

  useEffect(() => {
    async function loadData() {
      const [servicesResult, settingsResult] = await Promise.all([
        supabase
          .from('services')
          .select('id, title')
          .eq('is_active', true)
          .order('created_at', { ascending: true }),

        supabase
          .from('site_settings')
          .select('setting_value')
          .eq('setting_key', 'whatsapp_number')
          .maybeSingle(),
      ])

      if (servicesResult.error) {
        setMessage('تعذر تحميل الخدمات. حاول تحديث الصفحة.')
        console.error(servicesResult.error)
      } else {
        setServices(servicesResult.data || [])
      }

      if (settingsResult.error) {
        console.error('WhatsApp settings error:', settingsResult.error)
      } else if (settingsResult.data?.setting_value?.trim()) {
        setWhatsappNumber(
          settingsResult.data.setting_value.replace(/\D/g, '')
        )
      }

      setLoadingServices(false)
    }

    loadData()
  }, [])

  function updateField(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function sendRequest(event) {
    event.preventDefault()

    if (submitting) return

    if (!whatsappNumber) {
      setMessage('رقم الواتساب غير مضبوط حالياً. يرجى التواصل مع الإدارة.')
      return
    }

    setSubmitting(true)
    setMessage('')
    setWhatsappUrl('')

    const whatsappWindow = window.open('about:blank', '_blank')

    try {
      const fullDetails = `
هدف الفيديو:
${form.videoGoal}

تفاصيل المشروع:
${form.details.trim()}
      `.trim()

      const { error } = await supabase.rpc(
        'submit_customer_order',
        {
          p_customer_name: form.name.trim(),
          p_phone: form.phone.trim(),
          p_service: form.service,
          p_details: fullDetails,
        }
      )

      if (error) {
        if (whatsappWindow) whatsappWindow.close()
        throw error
      }

      const whatsappMessage = `
طلب تصميم جديد - MOXIRA

الاسم: ${form.name}
رقم الجوال: ${form.phone}
الخدمة المطلوبة: ${form.service}
هدف الفيديو: ${form.videoGoal}

تفاصيل المشروع:
${form.details}
      `.trim()

      const url =
        `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`

      setWhatsappUrl(url)
      setMessage('تم حفظ طلبك بنجاح! يمكنك الآن إرساله عبر واتساب.')

      if (whatsappWindow) {
        whatsappWindow.location.href = url
      }

      setForm({
        name: '',
        phone: '',
        service: '',
        videoGoal: '',
        details: '',
      })
    } catch (error) {
      console.error('Order error:', error)
      setMessage('تعذر إرسال الطلب: ' + error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const centeredButtonStyle = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
  }

  return (
    <section className="contact-section" id="contact">
      <div className="contact-container">

        <div className="contact-heading">
          <p className="contact-eyebrow">
            LET'S CREATE SOMETHING GREAT
          </p>

          <h2>
            عندك فكرة؟
            <br />
            <span>خلّنا ننفذها.</span>
          </h2>

          <p>
            اشرح لنا فكرتك، واختر الخدمة المناسبة،
            وسنتواصل معك لمناقشة تفاصيل مشروعك.
          </p>
        </div>

        <form className="contact-form" onSubmit={sendRequest}>

          <div className="form-group">
            <label htmlFor="contact-name">الاسم الكامل</label>
            <input
              id="contact-name"
              type="text"
              name="name"
              placeholder="اكتب اسمك"
              value={form.name}
              onChange={updateField}
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="contact-phone">رقم الجوال</label>
            <input
              id="contact-phone"
              type="tel"
              name="phone"
              placeholder="05xxxxxxxx"
              value={form.phone}
              onChange={updateField}
              pattern="05[0-9]{8}"
              title="أدخل رقم جوال سعودي يبدأ بـ 05 ويتكون من 10 أرقام"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="contact-service">الخدمة المطلوبة</label>

            <select
              id="contact-service"
              name="service"
              value={form.service}
              onChange={updateField}
              required
              disabled={loadingServices || services.length === 0}
            >
              <option value="">
                {loadingServices ? 'جارٍ تحميل الخدمات...' : 'اختر الخدمة'}
              </option>

              {services.map((service) => (
                <option key={service.id} value={service.title}>
                  {service.title}
                </option>
              ))}

              <option value="خدمة أخرى">خدمة أخرى</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="contact-video-goal">ما الهدف من الفيديو؟</label>

            <select
              id="contact-video-goal"
              name="videoGoal"
              value={form.videoGoal}
              onChange={updateField}
              required
            >
              <option value="">اختر هدف الفيديو</option>

              {videoGoals.map((goal) => (
                <option key={goal} value={goal}>
                  {goal}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="contact-details">تفاصيل المشروع</label>

            <textarea
              id="contact-details"
              name="details"
              placeholder="اشرح لنا فكرتك والنتيجة التي تتوقعها..."
              rows="5"
              value={form.details}
              onChange={updateField}
              minLength={5}
              maxLength={3000}
              required
            />
          </div>

          <button
            className="contact-submit"
            type="submit"
            disabled={submitting || loadingServices}
            style={centeredButtonStyle}
          >
            {submitting ? 'جارٍ إرسال الطلب...' : 'إرسال الطلب عبر واتساب'}
          </button>

          {message && (
            <p className="form-note" role="status">
              {message}
            </p>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="contact-submit"
              style={centeredButtonStyle}
            >
              فتح واتساب وإرسال الطلب
            </a>
          )}

          <p className="form-note">
            سيتم حفظ طلبك في قاعدة بيانات MOXIRA،
            ثم يمكنك إرساله عبر واتساب.
          </p>
        </form>
      </div>

      <footer className="contact-footer">
        <span>MOXIRA® — CREATIVE MOTION STUDIO</span>
        <span>DESIGNED TO MOVE YOU.</span>
      </footer>
    </section>
  )
}

export default ContactSection
