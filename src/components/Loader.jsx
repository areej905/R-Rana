import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

const Loader = ({ onComplete }) => {
  const loaderRef = useRef(null)
  const progressRef = useRef(null)
  const textRef = useRef(null)
  const [shouldRender, setShouldRender] = useState(true)

  useEffect(() => {
    // Show loader only on actual page reload or first visit
    // 'navigate' = fresh URL open, 'reload' = F5/refresh, 'back_forward' = browser back/fwd
    const navEntry = performance.getEntriesByType('navigation')[0]
    const navType  = navEntry?.type // 'navigate' | 'reload' | 'back_forward'

    const isReloadOrFresh = !navType || navType === 'reload' || navType === 'navigate'

    if (!isReloadOrFresh) {
      // SPA internal navigation — skip loader instantly
      setShouldRender(false)
      if (onComplete) onComplete()
      return
    }

    const tl = gsap.timeline()

    tl.to(progressRef.current, {
      width: '100%',
      duration: 0.5,
      ease: 'power3.inOut'
    })
    .to(textRef.current, {
      opacity: 0,
      y: -20,
      duration: 0.2,
      ease: 'power2.in'
    }, '-=0.1')
    .to(loaderRef.current, {
      y: '-100%',
      duration: 0.35,
      ease: 'power4.inOut',
      onComplete: () => {
        setShouldRender(false)
        if (onComplete) onComplete()
      }
    }, '-=0.05')
  }, [onComplete])

  if (!shouldRender) return null

  return (
    <div ref={loaderRef} style={{
      position: 'fixed',
      top: 0, left: 0,
      width: '100vw', height: '100vh',
      background: '#1C0A1A',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      transformOrigin: 'bottom center'
    }}>
      <div ref={textRef} style={{ textAlign: 'center' }}>
        <svg width="80" height="80" viewBox="0 0 80 80">
          <circle
            cx="40" cy="40" r="35"
            fill="none"
            stroke="#E8A0B4"
            strokeWidth="2"
            strokeDasharray="220"
            strokeDashoffset="220"
            style={{
              animation: 'drawRing 1.5s ease forwards'
            }}
          />
          <text x="40" y="47" textAnchor="middle"
            fill="#D4A853"
            fontSize="20"
            fontFamily="Cormorant Garamond">B</text>
        </svg>
        <div style={{
          color: '#E8A0B4',
          fontFamily: 'Cormorant Garamond',
          fontSize: '28px',
          letterSpacing: '6px',
          marginTop: '16px'
        }}>BEAUTIFY HUB</div>
        <div style={{
          color: '#8B6070',
          fontFamily: 'DM Sans',
          fontSize: '13px',
          letterSpacing: '3px',
          marginTop: '8px'
        }}>Royal Beauty Saloon</div>
      </div>
      <div style={{
        position: 'absolute',
        bottom: 0, left: 0,
        width: '100%',
        height: '3px',
        background: 'rgba(232,160,180,0.1)'
      }}>
        <div ref={progressRef} style={{
          height: '100%',
          width: '0%',
          background: 'linear-gradient(90deg, #E8A0B4, #D4A853)',
          borderRadius: '2px'
        }} />
      </div>
      <style>{`
        @keyframes drawRing {
          from { stroke-dashoffset: 220; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>
    </div>
  )
}

export default Loader
