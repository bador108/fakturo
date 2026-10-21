'use client'

import { forwardRef, useEffect, useRef, useState, type InputHTMLAttributes } from 'react'

const asText = (value: InputHTMLAttributes<HTMLInputElement>['value']) => value == null ? '' : String(value)

function echoesDraft(value: InputHTMLAttributes<HTMLInputElement>['value'], draft: string): boolean {
  if (asText(value) === draft) return true
  // Existing numeric form models intentionally convert a cleared input to zero.
  // Keep its empty editor until blur, while preserving the original change event.
  if (draft === '') return value === 0
  const parsed = Number(draft)
  return Number.isFinite(parsed) && Number(value) === parsed
}

/** A native number input whose editing text is independent of its numeric model. */
export const ControlledNumberInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ value, onChange, onBlur, ...props }, ref) => {
    const [draft, setDraft] = useState(() => asText(value))
    const previousValue = useRef(value)
    const forwardedDraft = useRef<string | null>(null)

    useEffect(() => {
      if (Object.is(previousValue.current, value)) return
      previousValue.current = value
      const forwarded = forwardedDraft.current
      forwardedDraft.current = null
      // A parent's numeric echo ("0.50" -> 0.5) must not replace editing text.
      // A genuinely changed external value still replaces it, even while focused.
      if (forwarded !== null && echoesDraft(value, forwarded)) return
      setDraft(asText(value))
    }, [value])

    return (
      <input
        {...props}
        ref={ref}
        type="number"
        value={draft}
        onChange={event => {
          const text = event.currentTarget.value
          setDraft(text)
          forwardedDraft.current = null
          // In Czech Chrome a trailing decimal dot temporarily produces an empty
          // value with badInput=true. Number('') would replace the whole edit with 0.
          if (text === '' && event.currentTarget.validity.badInput) return
          forwardedDraft.current = text
          onChange?.(event)
        }}
        onBlur={event => {
          forwardedDraft.current = null
          setDraft(asText(value))
          onBlur?.(event)
        }}
      />
    )
  }
)
ControlledNumberInput.displayName = 'ControlledNumberInput'
