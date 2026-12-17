import { useId, type CSSProperties } from 'react'
import { cn } from '../../lib/utils'

interface RangeProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  display?: string
  valueText?: string
  hint?: string
  minLabel?: string
  maxLabel?: string
  disabled?: boolean
  accent?: string
  className?: string
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  valueText,
  hint,
  minLabel,
  maxLabel,
  disabled = false,
  accent = '#67E8F9',
  className,
}: RangeProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const fill = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))
  const style = {
    '--fill': `${fill}%`,
    '--range-accent': accent,
  } as CSSProperties

  return (
    <div className={cn('w-full', className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-4">
        <label
          htmlFor={id}
          className={cn(
            'text-[0.83rem] font-medium tracking-[-0.01em] text-lunar/82',
            disabled && 'text-lunar/40',
          )}
        >
          {label}
        </label>
        {display && (
          <span
            className={cn(
              'mono shrink-0 text-[0.72rem] tabular-nums tracking-[0.02em] text-cyan/90',
              disabled && 'text-lunar/30',
            )}
          >
            {display}
          </span>
        )}
      </div>
      <input
        id={id}
        type="range"
        className="range"
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={valueText}
        aria-describedby={hint ? hintId : undefined}
        style={style}
      />
      {(minLabel || maxLabel) && (
        <div className="mt-0.5 flex items-center justify-between">
          <span className="mono text-[9px] uppercase tracking-[0.12em] text-lunar/32">
            {minLabel}
          </span>
          <span className="mono text-[9px] uppercase tracking-[0.12em] text-lunar/32">
            {maxLabel}
          </span>
        </div>
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 text-[11.5px] leading-relaxed text-lunar/42">
          {hint}
        </p>
      )}
    </div>
  )
}
