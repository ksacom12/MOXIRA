
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [categoryName, setCategoryName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function loadCategories() {
    setLoading(true)

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage('تعذر تحميل التصنيفات: ' + error.message)
    } else {
      setCategories(data || [])
      setMessage('')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadCategories()
  }, [])

  async function handleAdd(event) {
    event.preventDefault()

    const name = categoryName.trim()

    if (!name || saving) return

    if (
      categories.some(
        (category) =>
          category.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setMessage('هذا التصنيف موجود بالفعل.')
      return
    }

    setSaving(true)
    setMessage('')

    const { error } = await supabase
      .from('categories')
      .insert({
        name,
        is_active: true,
      })

    if (error) {
      setMessage('تعذر إضافة التصنيف: ' + error.message)
    } else {
      setCategoryName('')
      setMessage('تمت إضافة التصنيف بنجاح.')
      await loadCategories()
    }

    setSaving(false)
  }

  function startEditing(category) {
    setEditingId(category.id)
    setEditingName(category.name)
    setMessage('')
  }

  function cancelEditing() {
    setEditingId(null)
    setEditingName('')
  }

  async function saveEditing(category) {
    const name = editingName.trim()

    if (!name || saving) {
      setMessage('اكتب اسم التصنيف أولاً.')
      return
    }

    if (name === category.name) {
      cancelEditing()
      return
    }

    if (
      categories.some(
        (item) =>
          item.id !== category.id &&
          item.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setMessage('يوجد تصنيف آخر بهذا الاسم بالفعل.')
      return
    }

    setSaving(true)
    setMessage('جارٍ تحديث التصنيف والأعمال المرتبطة به...')

    // أولاً: تحديث اسم التصنيف داخل الأعمال المرتبطة به
    const { data: updatedWorks, error: worksError } = await supabase
      .from('works')
      .update({ category: name })
      .eq('category', category.name)
      .select('id')

    if (worksError) {
      setMessage(
        'تعذر تحديث تصنيفات الأعمال: ' + worksError.message
      )
      setSaving(false)
      return
    }

    // ثانياً: تحديث اسم التصنيف في جدول التصنيفات
    const { error: categoryError } = await supabase
      .from('categories')
      .update({ name })
      .eq('id', category.id)

    if (categoryError) {
      // محاولة إعادة الأعمال إلى اسم التصنيف السابق
      const updatedIds = (updatedWorks || []).map((work) => work.id)

      if (updatedIds.length > 0) {
        await supabase
          .from('works')
          .update({ category: category.name })
          .in('id', updatedIds)
      }

      setMessage(
        'تعذر تعديل التصنيف: ' + categoryError.message
      )
    } else {
      setMessage('تم تعديل التصنيف وتحديث الأعمال المرتبطة به بنجاح.')
      cancelEditing()
      await loadCategories()
    }

    setSaving(false)
  }

  async function toggleCategory(category) {
    if (saving) return

    setSaving(true)

    const { error } = await supabase
      .from('categories')
      .update({ is_active: !category.is_active })
      .eq('id', category.id)

    if (error) {
      setMessage('تعذر تغيير حالة التصنيف: ' + error.message)
    } else {
      setMessage('تم تحديث حالة التصنيف.')
      await loadCategories()
    }

    setSaving(false)
  }

  async function deleteCategory(category) {
    if (saving) return

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف التصنيف "${category.name}"؟`
    )

    if (!confirmed) return

    setSaving(true)

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', category.id)

    if (error) {
      setMessage('تعذر حذف التصنيف: ' + error.message)
    } else {
      setMessage('تم حذف التصنيف.')
      await loadCategories()
    }

    setSaving(false)
  }

  return (
    <div className="admin-categories">
      <div className="admin-panel">
        <span className="admin-panel-label">
          CATEGORIES MANAGEMENT
        </span>

        <h2>إدارة التصنيفات</h2>

        <p>أضف تصنيفات جديدة لتنظيم أعمال معرض MOXIRA.</p>

        <form
          onSubmit={handleAdd}
          className="admin-service-form"
        >
          <label htmlFor="new-category">
            اسم التصنيف
          </label>

          <input
            id="new-category"
            type="text"
            value={categoryName}
            onChange={(event) =>
              setCategoryName(event.target.value)
            }
            placeholder="مثلاً: BRAND COMMERCIAL"
            required
          />

          <div className="admin-service-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'جارٍ الإضافة...' : 'إضافة التصنيف'}
            </button>
          </div>
        </form>

        {message && (
          <p className="admin-service-message" role="status">
            {message}
          </p>
        )}
      </div>

      <div className="admin-panel">
        <span className="admin-panel-label">
          YOUR CATEGORIES
        </span>

        <h2>التصنيفات الحالية</h2>

        <button onClick={loadCategories} disabled={loading || saving}>
          تحديث التصنيفات ↻
        </button>

        {loading ? (
          <p>جارٍ تحميل التصنيفات...</p>
        ) : categories.length === 0 ? (
          <p>لا توجد تصنيفات حتى الآن.</p>
        ) : (
          <div className="admin-service-list">
            {categories.map((category) => (
              <div
                className="admin-service-item"
                key={category.id}
              >
                <div>
                  {editingId === category.id ? (
                    <div className="admin-category-edit">
                      <label htmlFor={`category-${category.id}`}>
                        تعديل اسم التصنيف
                      </label>

                      <input
                        id={`category-${category.id}`}
                        type="text"
                        value={editingName}
                        onChange={(event) =>
                          setEditingName(event.target.value)
                        }
                      />
                    </div>
                  ) : (
                    <>
                      <h3>{category.name}</h3>

                      <small>
                        {category.is_active
                          ? 'التصنيف مفعّل ويظهر في المعرض'
                          : 'التصنيف متوقف'}
                      </small>
                    </>
                  )}
                </div>

                <div className="admin-service-item-actions">
                  {editingId === category.id ? (
                    <>
                      <button
                        onClick={() => saveEditing(category)}
                        disabled={saving}
                      >
                        {saving ? 'جارٍ الحفظ...' : 'حفظ'}
                      </button>

                      <button
                        onClick={cancelEditing}
                        disabled={saving}
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEditing(category)}
                        disabled={saving}
                      >
                        تعديل
                      </button>

                      <button
                        onClick={() => toggleCategory(category)}
                        disabled={saving}
                      >
                        {category.is_active ? 'إيقاف' : 'تفعيل'}
                      </button>

                      <button
                        onClick={() => deleteCategory(category)}
                        disabled={saving}
                      >
                        حذف
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminCategories
