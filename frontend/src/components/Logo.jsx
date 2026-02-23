import React from 'react'
import styles from './Logo.module.css'

export function Logo({ showText = true, size = 'medium' }) {
  return (
    <div className={`${styles.logo} ${styles[size]}`} aria-hidden>
      <span className={styles.icon}>
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
            <filter id="logoGlow">
              <feGaussianBlur stdDeviation="1" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <rect x="4" y="6" width="32" height="28" rx="4" stroke="url(#logoGrad)" strokeWidth="2" fill="none" filter="url(#logoGlow)" />
          <path d="M12 14h16M12 20h12M12 26h8" stroke="url(#logoGrad)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="28" cy="26" r="4" fill="url(#logoGrad)" opacity="0.9" />
          <path d="M28 24v2l1.5 1.5" stroke="white" strokeWidth="0.8" strokeLinecap="round" fill="none" />
        </svg>
      </span>
      {showText && <span className={styles.text}>License Manager</span>}
    </div>
  )
}

export function LogoCompact() {
  return (
    <div className={styles.compact}>
      <Logo showText={false} size="small" />
      <span className={styles.text}>LMS</span>
    </div>
  )
}
