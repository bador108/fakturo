import { extractText, getDocumentProxy } from 'unpdf'

// Vytáhne text z PDF na serveru (pdf.js přes unpdf, běží na Vercelu bez nativních závislostí).
// Čte jen prvních několik stran, faktura jich má obvykle jednu až dvě. Chyba = prázdný text.
export const PDF_MAX_PAGES = 5

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  try {
    // pdf.js si předaný buffer převezme, proto dostane kopii
    const pdf = await getDocumentProxy(new Uint8Array(bytes))
    const { text } = await extractText(pdf, { mergePages: false })
    return text.slice(0, PDF_MAX_PAGES).join('\n')
  } catch {
    return ''
  }
}
