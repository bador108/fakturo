/** Retain the original billing day after a short month (Jan 31 -> Feb 28 -> Mar 31). */
export function advanceRecurrence(date: string, recurrence: 'weekly' | 'monthly' | 'quarterly' | 'yearly', anchor = date): string {
  const current = new Date(`${date}T00:00:00Z`)
  const initial = new Date(`${anchor}T00:00:00Z`)
  if (!Number.isFinite(current.getTime()) || !Number.isFinite(initial.getTime())) throw new Error('Invalid recurrence date')
  if (recurrence === 'weekly') {
    current.setUTCDate(current.getUTCDate() + 7)
    return current.toISOString().slice(0, 10)
  }
  const months = recurrence === 'monthly' ? 1 : recurrence === 'quarterly' ? 3 : 12
  const next = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + months, 1))
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()
  next.setUTCDate(Math.min(initial.getUTCDate(), lastDay))
  return next.toISOString().slice(0, 10)
}

/** Resume a paused/overdue schedule with one current invoice, then its next future occurrence. */
export function nextFutureRecurrence(date: string, recurrence: 'weekly' | 'monthly' | 'quarterly' | 'yearly', today: string, anchor = date): string {
  let next = advanceRecurrence(date, recurrence, anchor)
  while (next <= today) next = advanceRecurrence(next, recurrence, anchor)
  return next
}
