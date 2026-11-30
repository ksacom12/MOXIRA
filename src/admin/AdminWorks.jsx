
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import './AdminWorks.css'

const BUCKET = 'moxira-works 5.'

function AdminWorks() {
  const [works, setWorks] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [isPublished, setIsPublished] = useState(true)

  useEffect(() => {
    loadWorks()
    loadCategories()
  }, [])

  async function loadWorks() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('works')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError('تعذر تحميل الأعمال: ' + error.message)
    } else {
      setWorks(data || [])
    }

    setLoading(false)
  }

  async function loadCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name')
      .eq('is_active', true)
      .order('name', { ascending: true })

    if (error) {
      setError('تعذر تحميل التصنيفات: ' + error.message)
      return
    }

    const activeCategories = data || []
    setCategories(activeCategories)

    if (activeCategories.length > 0) {
      setCategory((current) =>
        activeCategories.some((item) => item.name === current)
          ? current
          : activeCategories[0].name
      )
    } else {
      setCategory('')
    }
  }

  function createFileName(file) {
    const extension = file.name.split('.').pop().toLowerCase()
    return `${crypto.randomUUID()}.${extension}`
  }

  function getStoragePath(url) {
    if (!url) return null

    const marker = `/storage/v1/object/public/${BUCKET}/`
    const index = url.indexOf(marker)

    if (index === -1) return null

    return decodeURIComponent(url.slice(index + marker.length))
  }

  async function uploadFile(file) {
    const filePath = createFileName(file)

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      })

    if (error) throw error

    const { data } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setDescription('')
    setCategory(categories[0]?.name || '')
    setVideoFile(null)
    setThumbnailFile(null)
    setIsPublished(true)

    const videoInput = document.getElementById('work-video-file')
    const imageInput = document.getElementById('work-thumbnail-file')

    if (videoInput) videoInput.value = ''
    if (imageInput) imageInput.value = ''

    setMessage('')
    setError('')
  }

  function startEditing(work) {
    setEditingId(work.id)
    setTitle(work.title || '')
    setDescription(work.description || '')
    setCategory(work.category || '')
    setVideoFile(null)
    setThumbnailFile(null)
    setIsPublished(work.is_published)

    const videoInput = document.getElementById('work-video-file')
    const imageInput = document.getElementById('work-thumbnail-file')

    if (videoInput) videoInput.value = ''
    if (imageInput) imageInput.value = ''

    setMessage('')
    setError('')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setMessage('')
    setError('')

    if (!title.trim()) {
      setError('اكتب عنوان الإعلان.')
      return
    }

    if (!category) {
      setError('اختر تصنيفاً للعمل.')
      return
    }

    if (!editingId && !videoFile) {
      setError('اختر ملف الفيديو أولاً.')
      return
    }

    if (videoFile && !videoFile.type.startsWith('video/')) {
      setError('الملف المختار ليس فيديو.')
      return
    }

    if (videoFile && videoFile.size > 50 * 1024 * 1024) {
      setError('حجم الفيديو أكبر من الحد الحالي وهو 50 ميجابايت.')
      return
    }

    if (thumbnailFile && !thumbnailFile.type.startsWith('image/')) {
      setError('الصورة المصغرة يجب أن تكون صورة.')
      return
    }

    if (thumbnailFile && thumbnailFile.size > 5 * 1024 * 1024) {
      setError('حجم الصورة المصغرة يجب ألا يتجاوز 5 ميجابايت.')
      return
    }

    setUploading(true)

    let uploadedVideoUrl = null
    let uploadedThumbnailUrl = null

    try {
      if (videoFile) {
        uploadedVideoUrl = await uploadFile(videoFile)
      }

      if (thumbnailFile) {
        uploadedThumbnailUrl = await uploadFile(thumbnailFile)
      }

      const workData = {
        title: title.trim(),
        description: description.trim(),
        category,
        is_published: isPublished,
      }

      if (uploadedVideoUrl) {
        workData.video_url = uploadedVideoUrl
      }

      if (uploadedThumbnailUrl) {
        workData.thumbnail_url = uploadedThumbnailUrl
      }

      const result = editingId
        ? await supabase
            .from('works')
            .update(workData)
            .eq('id', editingId)
        : await supabase
            .from('works')
            .insert({
              ...workData,
              video_url: uploadedVideoUrl,
              thumbnail_url: uploadedThumbnailUrl,
            })

      if (result.error) throw result.error

      if (editingId) {
        const oldWork = works.find((work) => work.id === editingId)

        const oldPaths = []

        if (uploadedVideoUrl && oldWork?.video_url) {
          oldPaths.push(getStoragePath(oldWork.video_url))
        }

        if (uploadedThumbnailUrl && oldWork?.thumbnail_url) {
          oldPaths.push(getStoragePath(oldWork.thumbnail_url))
        }

        const pathsToRemove = oldPaths.filter(Boolean)

        if (pathsToRemove.length > 0) {
          const { error: removeError } = await supabase.storage
            .from(BUCKET)
            .remove(pathsToRemove)

          if (removeError) {
            console.error('تعذر حذف الملفات القديمة:', removeError)
          }
        }
      }

      setMessage(
        editingId
          ? 'تم تعديل العمل بنجاح.'
          : 'تمت إضافة العمل بنجاح.'
      )

      resetForm()
      await loadWorks()
    } catch (err) {
      console.error(err)
      setError(
        editingId
          ? 'تعذر تعديل العمل: ' + err.message
          : 'تعذرت إضافة العمل: ' + err.message
      )

      const uploadedPaths = [
        uploadedVideoUrl,
        uploadedThumbnailUrl,
      ]
        .filter(Boolean)
        .map(getStoragePath)
        .filter(Boolean)

      if (uploadedPaths.length > 0) {
        await supabase.storage.from(BUCKET).remove(uploadedPaths)
      }
    } finally {
      setUploading(false)
    }
  }

  async function togglePublish(work) {
    setError('')
    setMessage('')

    const { error } = await supabase
      .from('works')
      .update({ is_published: !work.is_published })
      .eq('id', work.id)

    if (error) {
      setError('تعذر تغيير حالة النشر: ' + error.message)
      return
    }

    setMessage('تم تحديث حالة النشر.')
    await loadWorks()
  }

  async function deleteWork(work) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف العمل "${work.title}"؟`
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    const paths = [
      getStoragePath(work.video_url),
      getStoragePath(work.thumbnail_url),
    ].filter(Boolean)

    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .remove(paths)

      if (storageError) {
        setError('تعذر حذف ملفات العمل: ' + storageError.message)
        return
      }
    }

    const { error } = await supabase
      .from('works')
      .delete()
      .eq('id', work.id)

    if (error) {
      setError('تعذر حذف سجل العمل: ' + error.message)
      return
    }

    if (editingId === work.id) {
      resetForm()
    }

    setMessage('تم حذف العمل وملفاته.')
    await loadWorks()
  }

  return (
    <section className="admin-works" dir="rtl">
      <div className="admin-works-heading">
        <div>
          <span className="admin-panel-label">PORTFOLIO MANAGEMENT</span>
          <h2>إدارة الأعمال</h2>
          <p>أضف فيديوهاتك وتحكم في ظهورها داخل معرض MOXIRA.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadWorks()
            loadCategories()
          }}
        >
          تحديث القائمة ↻
        </button>
      </div>

      {message && <div className="admin-success">{message}</div>}
      {error && <div className="admin-error">{error}</div>}

      <form className="admin-work-form" onSubmit={handleSubmit}>
        <h3>{editingId ? 'تعديل العمل الحالي' : 'إضافة عمل جديد'}</h3>

        <label htmlFor="work-title">عنوان الإعلان</label>
        <input
          id="work-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="مثال: إعلان منتج جديد"
          required
        />

        <label htmlFor="work-description">وصف الإعلان</label>
        <textarea
          id="work-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="اكتب وصفاً مختصراً للعمل..."
          rows="3"
        />

        <label htmlFor="work-category">التصنيف</label>
        <select
          id="work-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          disabled={categories.length === 0}
          required
        >
          {categories.length === 0 && (
            <option value="">لا توجد تصنيفات مفعّلة</option>
          )}

          {categories.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>

        {categories.length === 0 && (
          <small>
            توجه إلى إدارة التصنيفات وأضف تصنيفاً جديداً وفعّله.
          </small>
        )}

        <label htmlFor="work-video-file">
          ملف الفيديو {editingId ? '(اختياري - استبدال الفيديو الحالي)' : ''}
        </label>

        <input
          id="work-video-file"
          type="file"
          accept="video/*"
          onChange={(event) => setVideoFile(event.target.files?.[0] || null)}
          required={!editingId}
        />

        <small>الحد الحالي لحجم الفيديو 50 ميجابايت.</small>

        <label htmlFor="work-thumbnail-file">
          الصورة المصغرة (اختياري)
        </label>

        <input
          id="work-thumbnail-file"
          type="file"
          accept="image/*"
          onChange={(event) =>
            setThumbnailFile(event.target.files?.[0] || null)
          }
        />

        <small>
          عند عدم اختيار ملفات جديدة، سيحتفظ العمل بالفيديو والصورة الحاليين.
        </small>

        <label className="admin-publish-option">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
          />
          نشر العمل على الموقع
        </label>

        <div className="admin-work-form-actions">
          <button
            type="submit"
            disabled={uploading || categories.length === 0}
          >
            {uploading
              ? 'جارٍ الحفظ ورفع الملفات...'
              : editingId
                ? 'حفظ التعديلات'
                : '＋ إضافة العمل'}
          </button>

          {editingId && (
            <button
              type="button"
              className="admin-cancel-edit"
              onClick={resetForm}
              disabled={uploading}
            >
              إلغاء التعديل
            </button>
          )}
        </div>
      </form>

      <div className="admin-works-list">
        <h3>الأعمال الحالية ({works.length})</h3>

        {loading ? (
          <p>جارٍ تحميل الأعمال...</p>
        ) : works.length === 0 ? (
          <p>لا توجد أعمال مضافة حتى الآن.</p>
        ) : (
          works.map((work) => (
            <article className="admin-work-item" key={work.id}>
              <div className="admin-work-preview">
                {work.thumbnail_url ? (
                  <img src={work.thumbnail_url} alt={work.title} />
                ) : (
                  <video src={work.video_url} muted preload="metadata" />
                )}
              </div>

              <div className="admin-work-details">
                <strong>{work.title}</strong>
                <span>{work.category}</span>
                <small>
                  {work.is_published ? 'منشور على الموقع' : 'مخفي عن الزوار'}
                </small>
              </div>

              <div className="admin-work-actions">
                <button
                  type="button"
                  onClick={() => startEditing(work)}
                  disabled={uploading}
                >
                  تعديل
                </button>

                <button
                  type="button"
                  onClick={() => togglePublish(work)}
                  disabled={uploading}
                >
                  {work.is_published ? 'إخفاء' : 'نشر'}
                </button>

                <button
                  type="button"
                  className="admin-delete-button"
                  onClick={() => deleteWork(work)}
                  disabled={uploading}
                >
                  حذف
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  )
}

export default AdminWorks
