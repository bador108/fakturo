import type { AssistantMessage, InvoiceDraft, Citation } from './types'
import type { TaskConfirmation } from './tasks'
import type { ConfirmationState } from './chat-memory'
import { ASSISTANT_MAX_MESSAGES, ASSISTANT_MAX_CHARS } from './history-limits'

export function conversationHistory(messages: (AssistantMessage & { draft?: InvoiceDraft; confirmation?: TaskConfirmation; confirmationState?: ConfirmationState; failed?: boolean; completed?: boolean; actions?: Citation[] })[]): AssistantMessage[] {
  const history = messages.filter(message => !message.failed && message.content.trim()).slice(-ASSISTANT_MAX_MESSAGES).map(message => {
    // Include previously displayed draft fields so "change the amount" retains the recipient.
    // Confirmation tokens and server credentials never enter model context.
    const status = message.completed || message.confirmationState === 'done' ? 'completed after confirmation' : message.confirmationState === 'cancelled' ? 'cancelled by user; not executed' : ['working','failed'].includes(message.confirmationState ?? '') ? 'execution result uncertain; check account before retrying' : message.confirmationState === 'expired' ? 'proposal unavailable, expired or already used; check account before retrying' : 'unconfirmed'
    const artifact = message.draft ? `\nDisplayed invoice draft (${status}): ${JSON.stringify(message.draft)}` : message.confirmation ? `\nDisplayed change (${status}): ${message.confirmation.title}\n${message.confirmation.lines.join('\n')}` : ''
    const links = message.actions?.filter(action => /^https:\/\/fakturo\.online\//.test(action.url)).map(action => action.url).join('\n') ?? ''
    return { role: message.role, content: `${message.content}${artifact}${links ? `\nApplication links: ${links}` : ''}`.slice(0, 6000) }
  })
  while (history.length > 1 && history.reduce((sum, message) => sum + message.content.length, 0) > ASSISTANT_MAX_CHARS) history.shift()
  return history
}
