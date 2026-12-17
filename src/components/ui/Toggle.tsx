import { cn } from '../../lib/utils'

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  accent?: string
  className?: string
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  accent = '#67E8F9',
  className,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'group flex w-full items-center justify-between gap-4 text-left',
        disabled && 'opacity-40',
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-[0.83rem] font-medium text-lunar/85">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[11.5px] leading-snug text-lunar/42">
            {description}
          </span>
        )}
      </span>
      <span
        className={cn(
          'relative inline-flex h-[25px] w-[44px] shrink-0 items-center rounded-full border transition-colors duration-300',
          checked
            ? 'border-transparent'
            : 'border-lunar/20 bg-lunar/[0.05] group-hover:border-lunar/35',
        )}
        style={checked ? { backgroundColor: accent } : undefined}
        aria-hidden="true"
      >
        <span
          className={cn(
            'absolute h-[17px] w-[17px] rounded-full transition-transform duration-300 ease-cinematic',
            checked ? 'translate-x-[23px] bg-space' : 'translate-x-[3px] bg-lunar/75',
          )}
        />
      </span>
    </button>
  )
}
