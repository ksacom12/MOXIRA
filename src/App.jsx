
import { lazy, Suspense, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import './App.css'

// تحميل المشهد ثلاثي الأبعاد عند الحاجة
const Scene3D = lazy(() => import('./components/Scene3D.jsx'))

// تحميل معرض الأعمال عند الحاجة
const WorksGallery = lazy(() => import('./components/WorksGallery.jsx'))

// تحميل لوحة الإدارة عند الحاجة
const AdminLogin = lazy(() => import('./admin/AdminLogin.jsx'))
const AdminDashboard = lazy(() => import('./admin/AdminDashboard.jsx'))

import ServicesSection from './components/ServicesSection'
import ContactSection from './components/ContactSection'
import ScrollExperience from './components/ScrollExperience'
import WorksAnimation from './components/WorksAnimation'

function NavIcon({ type }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9" />
        <path d="M9 20v-6h6v6" />
      </>
    ),
    works: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="m10 8 6 4-6 4V8Z" />
      </>
    ),
    services: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" />
      </>
    ),
    contact: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
      </>
    ),
  }

  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  )
}

function LoadingScreen() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#080808',
        color: '#c5a46d',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'Cairo, sans-serif',
      }}
    >
      جارٍ التحميل...
    </div>
  )
}

function SceneLoading() {
  return (
    <div
      className="scene-3d"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#c99b4a',
      }}
    >
      جارٍ تحميل المشهد...
    </div>
  )
}

function WorksLoading() {
  return (
    <section
      className="works-gallery"
      id="works"
      style={{
        minHeight: '350px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#c5a46d',
      }}
    >
      جارٍ تحميل الأعمال...
    </section>
  )
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [adminUser, setAdminUser] = useState(null)
  const [checkingAdmin, setCheckingAdmin] = useState(true)

  const isAdminPage = window.location.pathname === '/admin'

  // استرجاع جلسة المدير والتحقق من صلاحياته
  useEffect(() => {
    if (!isAdminPage) {
      setCheckingAdmin(false)
      return
    }

    let active = true

    async function verifyAdmin(user) {
      if (!user) {
        if (active) {
          setAdminUser(null)
          setCheckingAdmin(false)
        }
        return
      }

      try {
        const { data: admin, error } = await supabase
          .from('admin_users')
          .select('user_id')
          .eq('user_id', user.id)
          .maybeSingle()

        if (error) throw error

        if (!active) return

        if (admin) {
          setAdminUser(user)
        } else {
          setAdminUser(null)
          await supabase.auth.signOut()
        }
      } catch (error) {
        console.error('Admin verification error:', error)

        if (active) {
          setAdminUser(null)
        }
      } finally {
        if (active) {
          setCheckingAdmin(false)
        }
      }
    }

    // استرجاع الجلسة المحفوظة
    async function restoreSession() {
      const { data, error } = await supabase.auth.getSession()

      if (!active) return

      if (error) {
        console.error('Session restore error:', error)
        setAdminUser(null)
        setCheckingAdmin(false)
        return
      }

      await verifyAdmin(data.session?.user || null)
    }

    restoreSession()

    // متابعة تغييرات تسجيل الدخول والخروج
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return

      if (event === 'SIGNED_OUT' || !session?.user) {
        setAdminUser(null)
        setCheckingAdmin(false)
        return
      }

      // تأجيل التحقق لتجنب تنفيذ طلب قاعدة البيانات داخل حدث المصادقة
      setTimeout(() => {
        if (active) {
          verifyAdmin(session.user)
        }
      }, 0)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [isAdminPage])

  function closeMenu() {
    setMenuOpen(false)
  }

  if (isAdminPage) {
    if (checkingAdmin) {
      return <LoadingScreen />
    }

    return (
      <Suspense fallback={<LoadingScreen />}>
        {adminUser ? (
          <AdminDashboard user={adminUser} />
        ) : (
          <AdminLogin onLogin={setAdminUser} />
        )}
      </Suspense>
    )
  }

  return (
    <ScrollExperience>
      <div className="site">
        <header className="navbar">
          <a className="logo" href="#home" onClick={closeMenu}>
            MOXIRA<span>®</span>
          </a>

          <nav className={menuOpen ? 'mobile-nav-open' : ''}>
            <a className="nav-link" href="#home" onClick={closeMenu}>
              <NavIcon type="home" />
              <span>الرئيسية</span>
            </a>

            <a className="nav-link" href="#works" onClick={closeMenu}>
              <NavIcon type="works" />
              <span>أعمالنا</span>
            </a>

            <a className="nav-link" href="#services" onClick={closeMenu}>
              <NavIcon type="services" />
              <span>خدماتنا</span>
            </a>

            <a className="nav-link" href="#contact" onClick={closeMenu}>
              <NavIcon type="contact" />
              <span>تواصل معنا</span>
            </a>
          </nav>

          <a className="nav-button" href="#contact" onClick={closeMenu}>
            اطلب تصميمك
          </a>

          <button
            className="mobile-menu-button"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? '×' : '☰'}
          </button>
        </header>

        <main>
          <section className="hero" id="home">
            <div className="hero-content">
              <p className="eyebrow">
                MOTION GRAPHICS · CREATIVE STUDIO
              </p>

              <h1>
                نصنع من <span>أفكارك</span>
                <br />
                مشاهد لا تُنسى
              </h1>

              <p className="description">
                نحول الأفكار إلى تجارب بصرية مميزة،
                من الموشن جرافيك إلى الإعلانات السينمائية
                والتصاميم ثلاثية الأبعاد.
              </p>

              <div className="hero-actions">
                <a href="#works" className="primary-button">
                  استعرض أعمالنا
                </a>

                <a href="#contact" className="secondary-button">
                  ابدأ مشروعك
                </a>
              </div>
            </div>

            <div className="hero-visual">
              <Suspense fallback={<SceneLoading />}>
                <Scene3D />
              </Suspense>

              <div className="visual-caption">
                CREATIVITY IN MOTION
              </div>
            </div>

            <div className="hero-footer">
              <span>DESIGN · MOTION · EXPERIENCE</span>
              <span>01 — 04</span>
            </div>
          </section>

          <Suspense fallback={<WorksLoading />}>
            <WorksAnimation>
              <WorksGallery />
            </WorksAnimation>
          </Suspense>

          <ServicesSection />

          <ContactSection />
        </main>
      </div>
    </ScrollExperience>
  )
}

export default App
