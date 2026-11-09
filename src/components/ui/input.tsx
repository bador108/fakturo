'use client'
import { cn } from '@/lib/utils'
import { InputHTMLAttributes, forwardRef, useId } from 'react'
import { ControlledNumberInput } from './number-input'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  labelClassName?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, labelClassName, error, id, ...props }, ref) => {
    const autoId = useId()
    const inputId = id ?? autoId
    const Element = props.type === 'number' && props.value !== undefined && props.onChange ? ControlledNumberInput : 'input'
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className={cn('text-sm font-medium text-slate-600', labelClassName)}>
            {label}
          </label>
        )}
        <Element
          ref={ref}
          id={inputId}
          className={cn(
            'block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition',
            error && 'border-red-400 focus:ring-red-400',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'
