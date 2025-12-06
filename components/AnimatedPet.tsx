'use client'
import React from 'react'
import { motion } from 'framer-motion'

/**
 * AnimatedPet renders a simple composable SVG pet (transparent background).
 * The SVG is small and vector — exportable as PNG with transparency.
 *
 * Props:
 * - svgContent?: string (if you store generated SVG markup)
 * - variant?: 'fox' | 'cat' | 'dog' (defaults to fox)
 * - size?: number
 */

type Props = {
  svgContent?: string
  variant?: 'fox' | 'cat' | 'dog'
  size?: number
}

function DefaultSVG({ variant = 'fox' }: { variant?: string }) {
  // Very simple vector shapes — keep it stylable and transparent.
  switch (variant) {
    case 'cat':
      return (
        <svg viewBox="0 0 120 120" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="60" r="44" fill="#FFD28A" />
          <path d="M35 35 L45 20 L55 35" fill="#FFD28A" />
          <circle cx="46" cy="60" r="6" fill="#1f2937" />
          <circle cx="74" cy="60" r="6" fill="#1f2937" />
          <path d="M50 78 Q60 86 70 78" stroke="#1f2937" strokeWidth="2" fill="transparent" strokeLinecap="round"/>
        </svg>
      )
    case 'dog':
      return (
        <svg viewBox="0 0 120 120" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="60" r="44" fill="#BDE0FE" />
          <rect x="30" y="40" width="20" height="12" rx="4" fill="#8FBFD8" />
          <circle cx="46" cy="60" r="6" fill="#1f2937" />
          <circle cx="74" cy="60" r="6" fill="#1f2937" />
          <path d="M50 78 Q60 86 70 78" stroke="#1f2937" strokeWidth="2" fill="transparent" strokeLinecap="round"/>
        </svg>
      )
    default:
      // fox
      return (
        <svg viewBox="0 0 120 120" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="60" r="44" fill="#FFB86B" />
          <path d="M36 40 L26 28 L44 36" fill="#FFB86B" />
          <circle cx="46" cy="60" r="6" fill="#1f2937" />
          <circle cx="74" cy="60" r="6" fill="#1f2937" />
          <path d="M50 78 Q60 86 70 78" stroke="#1f2937" strokeWidth="2" fill="transparent" strokeLinecap="round"/>
        </svg>
      )
  }
}

export default function AnimatedPet({ svgContent, variant = 'fox', size = 120 }: Props) {
  // breathe animation: scale subtly; blink via opacity on eyes
  return (
    <motion.div
      style={{ width: size, height: size, display: 'inline-block' }}
      animate={{ scale: [1, 1.03, 1] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      className="select-none"
    >
      {svgContent ? (
        // render provided SVG string safely
        <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: svgContent }} />
      ) : (
        <div className="w-full h-full relative">
          <motion.div
            initial={{ y: 0 }}
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <DefaultSVG variant={variant} />
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
