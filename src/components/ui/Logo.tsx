import { useId } from 'react'
import { cn } from '../../lib/utils'

export function Logo({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const maskId = `moon-cut-${id}`
  const gradientId = `moon-fill-${id}`

  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('h-7 w-7', className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id={maskId}>
          <rect width="32" height="32" fill="black" />
          <circle cx="15.5" cy="16" r="8.6" fill="white" />
          <circle cx="19.6" cy="13.4" r="7.5" fill="black" />
        </mask>
        <linearGradient id={gradientId} x1="7" y1="6" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#9eabc0" />
        </linearGradient>
      </defs>
      <circle
        cx="15.5"
        cy="16"
        r="8.6"
        fill="none"
        stroke="rgba(217,226,242,0.22)"
        strokeWidth="0.8"
      />
      <circle cx="15.5" cy="16" r="8.6" fill={`url(#${gradientId})`} mask={`url(#${maskId})`} />
      <circle cx="25.2" cy="23.7" r="2.5" fill="#397BFF" />
      <circle cx="24.6" cy="23.1" r="0.8" fill="#8ec5ff" opacity="0.8" />
      <circle cx="6" cy="8" r="0.7" fill="#D9E2F2" opacity="0.7" />
      <circle cx="26" cy="7.5" r="0.55" fill="#67E8F9" opacity="0.8" />
    </svg>
  )
}
