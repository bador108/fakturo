type ClientFields = {
  client_name: string
  client_address: string
  client_city: string
  client_zip: string
  client_dic: string
  client_ico: string
  client_country: string
}

const LIMITS = {
  client_name: 300,
  client_address: 500,
  client_city: 200,
  client_zip: 30,
  client_dic: 100,
  client_ico: 20,
} as const

function read(params: URLSearchParams, key: keyof typeof LIMITS): string | null {
  const value = params.get(key)?.trim()
  if (!value) return null
  return value.slice(0, LIMITS[key])
}

export function applyClientQuery<T extends ClientFields>(form: T, params: URLSearchParams): T {
  const ico = read(params, 'client_ico')
  const name = read(params, 'client_name')
  if (!ico && !name) return form
  return {
    ...form,
    client_ico: ico || form.client_ico,
    client_name: name || form.client_name,
    client_address: read(params, 'client_address') || form.client_address,
    client_city: read(params, 'client_city') || form.client_city,
    client_zip: read(params, 'client_zip') || form.client_zip,
    client_dic: read(params, 'client_dic') || form.client_dic,
    client_country: 'CZ',
  }
}

export function companyInvoiceHref(company: {
  name: string
  address: string
  city: string
  zip: string
  dic: string
  ico: string
}): string {
  const params = new URLSearchParams()
  if (company.ico) params.set('client_ico', company.ico)
  if (company.name) params.set('client_name', company.name)
  if (company.address) params.set('client_address', company.address)
  if (company.city) params.set('client_city', company.city)
  if (company.zip) params.set('client_zip', company.zip)
  if (company.dic) params.set('client_dic', company.dic)
  const query = params.toString()
  return query ? `/faktura-online-zdarma?${query}` : '/faktura-online-zdarma'
}
