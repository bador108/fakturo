import type { AssistantMessage, InvoiceDraft, Citation } from './types'
import type { TaskConfirmation } from './tasks'

export function conversationHistory(messages: (AssistantMessage & { draft?: InvoiceDraft; confirmation?: TaskConfirmation; failed?: boolean; completed?: boolean; actions?: Citation[] })[]): AssistantMessage[] {
  const history = messages.filter(message => !message.failed).slice(-10).map(message => {
    // Include previously displayed draft fields so "change the amount" retains the recipient.
    // Confirmation tokens and server credentials never enter model context.
    const status = message.completed ? 'completed after confirmation' : 'unconfirmed'
    const artifact = message.draft ? `\nDisplayed invoice draft (${status}): ${JSON.stringify(message.draft)}` : message.confirmation ? `\nDisplayed change (${status}): ${message.confirmation.title}\n${message.confirmation.lines.join('\n')}` : ''
    const links = message.actions?.filter(action => /^https:\/\/fakturo\.online\//.test(action.url)).map(action => action.url).join('\n') ?? ''
    return { role: message.role, content: `${message.content}${artifact}${links ? `\nApplication links: ${links}` : ''}`.slice(0, 6000) }
  })
  while (history.length > 1 && history.reduce((sum, message) => sum + message.content.length, 0) > 19000) history.shift()
  return history
}
