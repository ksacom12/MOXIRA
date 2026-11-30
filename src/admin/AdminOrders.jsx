
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const statuses = ['جديد', 'قيد التنفيذ', 'مكتمل', 'ملغي']

function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadOrders() {
    setLoading(true)

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage('تعذر تحميل الطلبات: ' + error.message)
    } else {
      setOrders(data || [])
      setMessage('')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadOrders()
  }, [])

  async function updateStatus(id, status) {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)

    if (error) {
      setMessage('تعذر تحديث الحالة: ' + error.message)
    } else {
      await loadOrders()
    }
  }

  async function deleteOrder(id) {
    if (!window.confirm('هل أنت متأكد من حذف الطلب؟')) return

    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage('تعذر حذف الطلب: ' + error.message)
    } else {
      await loadOrders()
      setMessage('تم حذف الطلب بنجاح.')
    }
  }

  return (
    <div className="admin-orders">
      <div className="admin-panel">
        <span className="admin-panel-label">CUSTOMER ORDERS</span>
        <h2>طلبات العملاء</h2>

        <div className="admin-stats">
          <div className="admin-stat-card">
            <p>إجمالي الطلبات</p>
            <strong>{orders.length}</strong>
          </div>

          <div className="admin-stat-card">
            <p>طلبات جديدة</p>
            <strong>{orders.filter(o => o.status === 'جديد').length}</strong>
          </div>

          <div className="admin-stat-card">
            <p>قيد التنفيذ</p>
            <strong>{orders.filter(o => o.status === 'قيد التنفيذ').length}</strong>
          </div>
        </div>

        <button onClick={loadOrders} disabled={loading}>
          تحديث الطلبات ↻
        </button>

        {message && <p>{message}</p>}

        {loading ? (
          <p>جارٍ تحميل الطلبات...</p>
        ) : orders.length === 0 ? (
          <p>لا توجد طلبات حتى الآن.</p>
        ) : (
          <div className="admin-service-list">
            {orders.map(order => (
              <div className="admin-service-item" key={order.id}>
                <div>
                  <h3>{order.customer_name}</h3>
                  <p>رقم الجوال: {order.phone}</p>
                  <p>الخدمة: {order.service}</p>
                  <p>التفاصيل: {order.details}</p>
                  <small>
                    {order.created_at
                      ? new Date(order.created_at).toLocaleString('ar-SA')
                      : ''}
                  </small>
                </div>

                <div className="admin-service-item-actions">
                  <select
                    value={order.status || 'جديد'}
                    onChange={e => updateStatus(order.id, e.target.value)}
                  >
                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <button onClick={() => deleteOrder(order.id)}>
                    حذف الطلب
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminOrders
