'use client'

import { forwardRef, useEffect, useRef, useState, type InputHTMLAttributes } from 'react'
import { formatDecimalInput, parseDecimal } from '@/lib/forms/decimal'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number
  onValueChange: (value: number) => void
  decimalSeparator?: ',' | '.'
}

/**
 * A text field for amounts that accepts both "1500,50" and "1500.50".
 * The model stays a plain number, so saved drafts and PDFs keep their format.
 */
export const DecimalInput = forwardRef<HTMLInputElement, Props>(
  ({ value, onValueChange, decimalSeparator = ',', onBlur, ...props }, ref) => {
    const [draft, setDraft] = useState(() => formatDecimalInput(value, decimalSeparator))
    const lastSent = useRef<number | null>(null)

    useEffect(() => {
      // Our own echo must not rewrite what the user is typing ("1500," stays "1500,").
      if (lastSent.current !== null && Object.is(lastSent.current, value)) return
      lastSent.current = null
      setDraft(formatDecimalInput(value, decimalSeparator))
    }, [value, decimalSeparator])

    const invalid = parseDecimal(draft) === null

    return (
      <input
        {...props}
        ref={ref}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={invalid || undefined}
        value={draft}
        onChange={event => {
          const text = event.currentTarget.value
          setDraft(text)
          const parsed = parseDecimal(text)
          if (parsed === null) return
          lastSent.current = parsed
          onValueChange(parsed)
        }}
        onBlur={event => {
          lastSent.current = null
          setDraft(formatDecimalInput(value, decimalSeparator))
          onBlur?.(event)
        }}
      />
    )
  }
)
DecimalInput.displayName = 'DecimalInput'
