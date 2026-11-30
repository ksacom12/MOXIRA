
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const icons = ['✳', '◈', '✧', '◎', '◇', '✦']

function ServicesSection() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadServices() {
      const { data, error } = await supabase
        .from('services')
        .select('id, title, description, price')
        .eq('is_active', true)
        .order('created_at', { ascending: true })

      if (error) {
        console.error('خطأ تحميل الخدمات:', error.message)
      } else {
        setServices(data || [])
      }

      setLoading(false)
    }

    loadServices()
  }, [])

  return (
    <section className="services-section" id="services">
      <div className="services-heading">
        <p className="services-eyebrow">WHAT WE CREATE · MOXIRA STUDIO</p>

        <h2>
          أفكارك تستحق
          <br />
          <span>تنفيذاً استثنائياً.</span>
        </h2>

        <p className="services-intro">
          نصنع تجارب بصرية تجمع الإبداع والتقنية،
          لنحوّل فكرتك إلى محتوى يستحق المشاهدة.
        </p>
      </div>

      {loading ? (
        <p className="services-intro">جارٍ تحميل الخدمات...</p>
      ) : services.length === 0 ? (
        <p className="services-intro">
          لا توجد خدمات متاحة حالياً.
        </p>
      ) : (
        <div className="services-grid">
          {services.map((service, index) => (
            <a
              className="service-card"
              href="#contact"
              key={service.id}
            >
              <div className="service-card-top">
                <span className="service-number">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <span className="service-icon">
                  {icons[index % icons.length]}
                </span>
              </div>

              <div className="service-card-content">
                <span className="service-subtitle">
                  MOXIRA CREATIVE SERVICE
                </span>

                <h3>{service.title}</h3>

                <p>{service.description}</p>

                <p className="service-price">
                  {service.price == null
                    ? 'السعر عند الطلب'
                    : `${service.price} ريال سعودي`}
                </p>
              </div>

              <div className="service-card-bottom">
                <span>اطلب هذه الخدمة</span>
                <span className="service-arrow">↗</span>
              </div>
            </a>
          ))}
        </div>
      )}

      <div className="services-footer">
        <span>CREATIVE IDEAS. POWERFUL EXECUTION.</span>
        <span>MOXIRA®</span>
      </div>
    </section>
  )
}

export default ServicesSection
