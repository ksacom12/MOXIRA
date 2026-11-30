
import { useRef, useState, useEffect, useLayoutEffect } from 'react'
import { supabase } from '../lib/supabase'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const defaultProjects = [
  {
    number: '01',
    category: 'MOTION GRAPHICS',
    title: 'الإعلان الأول',
    description: 'مشاهدة أحد أعمال MOXIRA الإعلانية.',
    video: '/videos/WhatsApp Video 2026-11-29 at 6.28.05 PM (1).mp4',
    color: '#b58a46',
  },
  {
    number: '02',
    category: 'PRODUCT COMMERCIAL',
    title: 'الإعلان الثاني',
    description: 'تصميم إعلاني بأسلوب بصري مميز.',
    video: '/videos/WhatsApp Video 2026-11-29 at 6.28.05 PM.mp4',
    color: '#74634b',
  },
  {
    number: '03',
    category: 'CREATIVE MOTION',
    title: 'الإعلان الثالث',
    description: 'تجربة بصرية من أعمالنا الإبداعية.',
    video: '/videos/WhatsApp Video 2026-11-29 at 6.28.32 PM.mp4',
    color: '#9b7441',
  },
]

const colors = ['#b58a46', '#74634b', '#9b7441', '#a66b24']

// توحيد اسم التصنيف قبل المقارنة
function normalizeCategory(value) {
  return String(value || '')
    .trim()
    .split(/\s[-–—]\s/)[0]
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
}

function WorkCard({ project }) {
  const videoRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [isVisible, setIsVisible] = useState(false)
  const [manualPause, setManualPause] = useState(false)

  function playVideo() {
    const video = videoRef.current
    if (!video) return

    video.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false))
  }

  function pauseVideo() {
    const video = videoRef.current
    if (!video) return

    video.pause()
    setPlaying(false)
  }

  function toggleVideo() {
    if (videoRef.current?.paused) {
      setManualPause(false)
      playVideo()
    } else {
      setManualPause(true)
      pauseVideo()
    }
  }

  function toggleSound(event) {
    event.stopPropagation()

    const video = videoRef.current
    if (!video) return

    const nextMuted = !muted
    video.muted = nextMuted
    setMuted(nextMuted)
  }

  useEffect(() => {
    const card = videoRef.current?.closest('.work-card')
    if (!card) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting
        setIsVisible(visible)

        if (!visible) {
          setManualPause(false)
          pauseVideo()
        } else if (!manualPause) {
          playVideo()
        }
      },
      {
        threshold: 0.5,
      }
    )

    observer.observe(card)

    return () => {
      observer.disconnect()
      pauseVideo()
    }
  }, [manualPause])

  useEffect(() => {
    if (isVisible && !manualPause) {
      playVideo()
    } else if (!isVisible) {
      pauseVideo()
    }
  }, [isVisible, manualPause])

  function handleMouseMove(event) {
    const rect = event.currentTarget.getBoundingClientRect()

    const x = event.clientX - rect.left
    const y = event.clientY - rect.top

    const rotateY = ((x / rect.width) - 0.5) * 12
    const rotateX = ((y / rect.height) - 0.5) * -12

    event.currentTarget.style.setProperty('--rotate-y', `${rotateY}deg`)
    event.currentTarget.style.setProperty('--rotate-x', `${rotateX}deg`)

    event.currentTarget.style.setProperty('--light-x', `${x}px`)
    event.currentTarget.style.setProperty('--light-y', `${y}px`)
  }

  function handleMouseLeave(event) {
    event.currentTarget.style.setProperty('--rotate-x', '0deg')
    event.currentTarget.style.setProperty('--rotate-y', '0deg')
    event.currentTarget.style.setProperty('--light-x', '50%')
    event.currentTarget.style.setProperty('--light-y', '50%')
  }

  return (
    <article className="work-card">
      <div
        className="work-card-inner"
        onMouseEnter={() => {
          setManualPause(false)
          playVideo()
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div
          className="work-screen"
          style={{ '--project-color': project.color }}
        >
          <video
            ref={videoRef}
            className="work-video"
            src={project.video}
            poster={project.thumbnail}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />

          <div className="video-overlay">
            <span className="screen-number">{project.number}</span>
            <span className="screen-label">MOXIRA®</span>
            <span className="screen-bottom">{project.category}</span>
          </div>

          <button
            className="video-play-button"
            type="button"
            onClick={toggleVideo}
            aria-label={playing ? 'إيقاف الفيديو' : 'تشغيل الفيديو'}
          >
            {playing ? 'Ⅱ' : '▶'}
          </button>

          <button
            className="video-sound-button"
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          <div className="screen-shine" />
          <div className="work-light" />
        </div>
      </div>

      <div className="work-info">
        <div>
          <span className="work-category">{project.category}</span>
          <h3>{project.title}</h3>
          <p>{project.description}</p>
        </div>

        <span className="work-arrow">↗</span>
      </div>
    </article>
  )
}

function WorksGallery() {
  const galleryRef = useRef(null)

  const [projects, setProjects] = useState(defaultProjects)
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadGallery() {
      try {
        const [worksResult, categoriesResult] = await Promise.all([
          supabase
            .from('works')
            .select('id, title, description, video_url, thumbnail_url, category, created_at')
            .eq('is_published', true)
            .order('created_at', { ascending: false }),

          supabase
            .from('categories')
            .select('id, name')
            .eq('is_active', true)
            .order('name', { ascending: true }),
        ])

        if (worksResult.error) {
          console.error('Error loading works:', worksResult.error.message)
        } else {
          const databaseProjects = (worksResult.data || [])
            .filter((work) => work.video_url)
            .map((work, index) => ({
              id: work.id,
              number: String(index + 1).padStart(2, '0'),
              category: work.category || 'MOXIRA PROJECT',
              title: work.title,
              description: work.description || '',
              video: work.video_url,
              thumbnail: work.thumbnail_url || undefined,
              color: colors[index % colors.length],
            }))

          setProjects(databaseProjects)
        }

        if (categoriesResult.error) {
          console.error('Error loading categories:', categoriesResult.error.message)
        } else {
          setCategories(categoriesResult.data || [])
        }
      } catch (error) {
        console.error('Gallery loading error:', error)
      } finally {
        setLoading(false)
      }
    }

    loadGallery()
  }, [])

  // مقارنة التصنيف الإنجليزي حتى لو كان الزر يحتوي وصفاً عربياً
  const filteredProjects = selectedCategory === 'all'
    ? projects
    : projects.filter((project) => {
        const projectCategory = normalizeCategory(project.category)
        const selected = normalizeCategory(selectedCategory)

        return projectCategory === selected
      })

  useLayoutEffect(() => {
    if (loading || filteredProjects.length === 0) return

    const cards = galleryRef.current?.querySelectorAll('.work-card')
    if (!cards?.length) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        {
          opacity: 0,
          y: 65,
          scale: 0.96,
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.9,
          stagger: 0.14,
          ease: 'power3.out',
          clearProps: 'all',
          scrollTrigger: {
            trigger: galleryRef.current,
            start: 'top 82%',
            once: true,
          },
        }
      )
    }, galleryRef)

    return () => ctx.revert()
  }, [loading, selectedCategory, filteredProjects.length])

  return (
    <section className="works-gallery" id="works">
      <div className="works-heading">
        <p>THE MOXIRA EXPERIENCE · 2026</p>

        <h2>
          أعمال تتحرك.
          <br />
          <span>وأفكار تبقى.</span>
        </h2>

        <span className="works-subtitle">
          مختارات من عالم التصميم والإعلانات المتحركة.
        </span>
      </div>

      <div className="works-filters">
        <button
          type="button"
          className={selectedCategory === 'all' ? 'active' : ''}
          onClick={() => setSelectedCategory('all')}
        >
          جميع الأعمال
        </button>

        {categories.map((item) => (
          <button
            type="button"
            key={item.id}
            className={
              normalizeCategory(selectedCategory) === normalizeCategory(item.name)
                ? 'active'
                : ''
            }
            onClick={() => setSelectedCategory(item.name)}
          >
            {item.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="works-subtitle">جارٍ تحميل الأعمال...</p>
      ) : filteredProjects.length === 0 ? (
        <p className="works-subtitle">
          لا توجد أعمال منشورة في هذا التصنيف حالياً.
        </p>
      ) : (
        <div className="works-grid" ref={galleryRef}>
          {filteredProjects.map((project) => (
            <WorkCard
              key={project.id || project.number}
              project={project}
            />
          ))}
        </div>
      )}

      <div className="works-footer">
        <span>CREATED TO CAPTURE ATTENTION</span>
        <span>MOXIRA® STUDIO</span>
      </div>
    </section>
  )
}

export default WorksGallery
