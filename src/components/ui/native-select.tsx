import type * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type PropsSelectNative = React.ComponentProps<'select'> & {
  wrapperClassName?: string
  iconClassName?: string
}

/**
 * Pembungkus `<select>` HTML bawaan dengan ikon chevron kustom
 * agar panah dropdown tidak menempel di garis tepi atau cincin fokus.
 */
function SelectNative({
  className,
  wrapperClassName,
  iconClassName,
  children,
  ...props
}: PropsSelectNative) {
  return (
    <div
      data-slot="select-native-wrapper"
      className={cn('relative w-full min-w-0', wrapperClassName)}
    >
      <select
        data-slot="select-native"
        className={cn(
          'peer min-h-11 w-full cursor-pointer appearance-none truncate rounded-md border border-input bg-card py-2 pr-10 pl-3.5 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground transition-colors peer-hover:text-foreground peer-focus-visible:text-foreground peer-disabled:opacity-40',
          iconClassName,
        )}
      />
    </div>
  )
}

export { SelectNative }
