// "Save this invoice to your account" prompt in the public generator.
// Shown only after a PDF was actually created and downloaded by an anonymous
// visitor. Signed-in visitors already work inside their account.
export type SavePromptAnchor = 'top' | 'bottom'

export interface SavePromptInput {
  /** Verified account scope: null = anonymous, string = signed in, undefined = not verified yet. */
  scope: string | null | undefined
  status: 'verifying' | 'ready' | 'unavailable'
  anchor: SavePromptAnchor | null
  dismissed: boolean
}

/** Anchor to render the prompt next to, or null when it must stay hidden. */
export function visibleSavePrompt({ scope, status, anchor, dismissed }: SavePromptInput): SavePromptAnchor | null {
  if (status !== 'ready' || scope !== null || dismissed) return null
  return anchor === 'top' || anchor === 'bottom' ? anchor : null
}

/** Decide the prompt after a download attempt; failures and stale or signed-in sessions never open it. */
export function savePromptAfterDownload(succeeded: boolean, requestScope: string | null | undefined, anchor: SavePromptAnchor, current: SavePromptAnchor | null): SavePromptAnchor | null {
  if (!succeeded || requestScope !== null) return current
  return anchor
}
