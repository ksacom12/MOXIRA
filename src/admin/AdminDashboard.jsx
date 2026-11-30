
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import AdminWorks from './AdminWorks'
import AdminOrders from './AdminOrders'
import AdminCategories from './AdminCategories'
import AdminSettings from './AdminSettings.jsx'
import './AdminDashboard.css'

function AdminServices() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    is_active: true,
  })

  async function loadServices() {
    setLoading(true)

    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage('تعذر تحميل الخدمات: ' + error.message)
    } else {
      setServices(data || [])
      setMessage('')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadServices()
  }, [])

  function resetForm() {
    setForm({
      title: '',
      description: '',
      price: '',
      is_active: true,
    })
    setEditingId(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    const serviceData = {
      title: form.title.trim(),
      description: form.description.trim(),
      price: form.price === '' ? null : Number(form.price),
      is_active: form.is_active,
    }

    const result = editingId
      ? await supabase.from('services').update(serviceData).eq('id', editingId)
      : await supabase.from('services').insert(serviceData)

    if (result.error) {
      setMessage('حدث خطأ: ' + result.error.message)
    } else {
      setMessage(
        editingId ? 'تم تعديل الخدمة بنجاح.' : 'تمت إضافة الخدمة بنجاح.'
      )
      resetForm()
      await loadServices()
    }

    setSaving(false)
  }

  function editService(service) {
    setEditingId(service.id)

    setForm({
      title: service.title || '',
      description: service.description || '',
      price: service.price ?? '',
      is_active: service.is_active,
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function deleteService(id) {
    if (!window.confirm('هل أنت متأكد من حذف هذه الخدمة؟')) return

    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage('تعذر حذف الخدمة: ' + error.message)
    } else {
      setMessage('تم حذف الخدمة.')
      await loadServices()
    }
  }

  async function toggleService(service) {
    const { error } = await supabase
      .from('services')
      .update({ is_active: !service.is_active })
      .eq('id', service.id)

    if (error) {
      setMessage('تعذر تغيير حالة الخدمة: ' + error.message)
    } else {
      await loadServices()
    }
  }

  return (
    <div className="admin-services">
      <div className="admin-panel">
        <span className="admin-panel-label">SERVICES MANAGEMENT</span>
        <h2>{editingId ? 'تعديل الخدمة' : 'إضافة خدمة جديدة'}</h2>

        <form onSubmit={handleSubmit} className="admin-service-form">
          <label>اسم الخدمة</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="مثلاً: تصميم إعلان موشن جرافيك"
          />

          <label>وصف الخدمة</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="اكتب وصفاً مختصراً للخدمة"
            rows="4"
          />

          <label>السعر (ريال سعودي)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            placeholder="مثلاً: 500"
          />

          <label className="admin-service-checkbox">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm({ ...form, is_active: e.target.checked })
              }
            />
            الخدمة مفعّلة وتظهر للعملاء
          </label>

          <div className="admin-service-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'جارٍ الحفظ...'
                : editingId
                  ? 'حفظ التعديلات'
                  : 'إضافة الخدمة'}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                إلغاء التعديل
              </button>
            )}
          </div>
        </form>

        {message && <p className="admin-service-message">{message}</p>}
      </div>

      <div className="admin-panel">
        <span className="admin-panel-label">YOUR SERVICES</span>
        <h2>الخدمات الحالية</h2>

        <button onClick={loadServices} disabled={loading}>
          تحديث الخدمات ↻
        </button>

        {loading ? (
          <p>جارٍ تحميل الخدمات...</p>
        ) : services.length === 0 ? (
          <p>لا توجد خدمات حتى الآن.</p>
        ) : (
          <div className="admin-service-list">
            {services.map((service) => (
              <div className="admin-service-item" key={service.id}>
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <strong>
                    {service.price == null
                      ? 'السعر عند الطلب'
                      : `${service.price} ريال`}
                  </strong>
                  <small>{service.is_active ? 'مفعّلة' : 'متوقفة'}</small>
                </div>

                <div className="admin-service-item-actions">
                  <button onClick={() => editService(service)}>تعديل</button>
                  <button onClick={() => toggleService(service)}>
                    {service.is_active ? 'إيقاف' : 'تفعيل'}
                  </button>
                  <button onClick={() => deleteService(service.id)}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function AdminDashboard({ user }) {
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState({
    works: 0,
    services: 0,
    orders: 0,
  })
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')

  async function loadStats() {
    setStatsLoading(true)
    setStatsError('')

    const [worksResult, servicesResult, ordersResult] = await Promise.all([
      supabase
        .from('works')
        .select('*', { count: 'exact', head: true })
        .eq('is_published', true),

      supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),

      supabase
        .from('orders')
        .select('*', { count: 'exact', head: true }),
    ])

    const errors = [
      worksResult.error,
      servicesResult.error,
      ordersResult.error,
    ].filter(Boolean)

    if (errors.length > 0) {
      setStatsError('تعذر تحميل بعض الإحصائيات: ' + errors[0].message)
    }

    setStats({
      works: worksResult.count ?? 0,
      services: servicesResult.count ?? 0,
      orders: ordersResult.count ?? 0,
    })

    setStatsLoading(false)
  }

  useEffect(() => {
    loadStats()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.reload()
  }

  const menuItems = [
    { id: 'overview', icon: '▦', label: 'الرئيسية' },
    { id: 'works', icon: '▶', label: 'إدارة الأعمال' },
    { id: 'categories', icon: '▧', label: 'إدارة التصنيفات' },
    { id: 'services', icon: '✳', label: 'إدارة الخدمات' },
    { id: 'orders', icon: '▤', label: 'طلبات العملاء' },
    { id: 'settings', icon: '⚙', label: 'الإعدادات' },
  ]

  return (
    <div className="admin-dashboard" dir="rtl">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          MOXIRA<span>®</span>
          <small>CONTROL PANEL</small>
        </div>

        <div className="admin-menu">
          <p className="admin-menu-title">القائمة الرئيسية</p>

          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`admin-menu-item ${
                activeTab === item.id ? 'active' : ''
              }`}
              onClick={() => setActiveTab(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div className="admin-sidebar-bottom">
          <span>MOXIRA® STUDIO</span>
          <button onClick={handleLogout}>تسجيل الخروج ↗</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">MOXIRA / ADMIN</span>
            <h1>لوحة التحكم</h1>
          </div>

          <div className="admin-profile">
            <button
              type="button"
              onClick={() => window.open('/', '_blank', 'noopener,noreferrer')}
              className="admin-view-site-button"
            >
              ↗ عرض الموقع
            </button>

            <div className="admin-avatar">M</div>
            <div>
              <strong>المدير</strong>
              <small>{user?.email}</small>
            </div>
          </div>
        </header>

        <section className="admin-content">
          {activeTab === 'overview' && (
            <>
              <div className="admin-welcome">
                <span>WELCOME BACK</span>
                <h2>مرحباً بك في MOXIRA</h2>
                <p>
                  من هنا يمكنك إدارة محتوى معرض أعمالك ومتابعة طلبات العملاء.
                </p>
              </div>

              <div className="admin-stats">
                <div className="admin-stat-card">
                  <span>▶</span>
                  <p>الأعمال المنشورة</p>
                  <strong>{statsLoading ? '...' : stats.works}</strong>
                  <small>عدد فيديوهات المعرض المنشورة</small>
                </div>

                <div className="admin-stat-card">
                  <span>✳</span>
                  <p>الخدمات المفعّلة</p>
                  <strong>{statsLoading ? '...' : stats.services}</strong>
                  <small>عدد الخدمات المتاحة للعملاء</small>
                </div>

                <div className="admin-stat-card">
                  <span>▤</span>
                  <p>إجمالي الطلبات</p>
                  <strong>{statsLoading ? '...' : stats.orders}</strong>
                  <small>جميع طلبات العملاء</small>
                </div>
              </div>

              {statsError && (
                <div className="admin-panel">
                  <p>{statsError}</p>
                </div>
              )}

              <div className="admin-panel">
                <span className="admin-panel-label">QUICK ACCESS</span>
                <h3>الوصول السريع</h3>

                <div className="admin-quick-actions">
                  <button onClick={() => setActiveTab('works')}>
                    ＋ إضافة عمل جديد
                  </button>

                  <button onClick={() => setActiveTab('categories')}>
                    ＋ إدارة التصنيفات
                  </button>

                  <button onClick={() => setActiveTab('services')}>
                    ＋ إضافة خدمة
                  </button>

                  <button onClick={() => setActiveTab('orders')}>
                    ↗ متابعة الطلبات
                  </button>
                </div>

                <button onClick={loadStats} disabled={statsLoading}>
                  {statsLoading
                    ? 'جارٍ تحديث الإحصائيات...'
                    : 'تحديث الإحصائيات ↻'}
                </button>
              </div>
            </>
          )}

          {activeTab === 'works' && <AdminWorks />}
          {activeTab === 'categories' && <AdminCategories />}
          {activeTab === 'services' && <AdminServices />}
          {activeTab === 'orders' && <AdminOrders />}
          {activeTab === 'settings' && <AdminSettings />}
        </section>
      </main>
    </div>
  )
}

export default AdminDashboard
