// Které části překladů dostanou klientské komponenty v jednotlivých částech webu (viz IntlScope).
// Nový jmenný prostor používaný v klientské komponentě je potřeba přidat sem, jinak se text nenajde.
export const PUBLIC_NAMESPACES = ['nav', 'footer', 'plans', 'demo', 'phoneDemo', 'appDemo', 'reminders', 'contactPage', 'proMonthOffer'] as const
export const AUTH_NAMESPACES = ['auth'] as const
export const APP_NAMESPACES = ['sidebar', 'reminders', 'invoiceDetail', 'settings', 'invoiceForm', 'recurringForm', 'taxEstimate', 'dashboard', 'expenseCategories', 'invoiceList', 'clientDetail', 'clientPicker', 'notifications', 'subscription', 'clients', 'recurringList', 'senderProfiles', 'itemTemplates', 'billing', 'password', 'cursor', 'upgrade', 'bankUpload', 'countrySettings', 'support', 'install', 'importPage', 'expenses', 'onboarding'] as const
