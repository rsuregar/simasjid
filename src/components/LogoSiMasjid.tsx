import { cn } from '@/lib/utils'

/**
 * Mark logo geometris oktagonal SiMasjid bernuansa Zaitun dan Kuningan.
 */
export function LogoSiMasjid({
  size = 36,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <polygon
        points="14,3 26,3 37,14 37,26 26,37 14,37 3,26 3,14"
        fill="var(--brand-primary)"
        stroke="var(--accent-brass)"
        strokeWidth="2"
      />
      <path
        d="M20 10C16.2 12.2 14 15.3 14 18.5V27.5H26V18.5C26 15.3 23.8 12.2 20 10Z"
        stroke="var(--text-on-dark)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 27.5V22.5C17.5 21.12 18.62 20 20 20C21.38 20 22.5 21.12 22.5 22.5V27.5"
        stroke="var(--accent-brass)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="8.5" r="1.2" fill="var(--accent-brass)" />
    </svg>
  )
}
