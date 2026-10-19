import { enhanceReceiptPixels, receiptScale } from './receiptImage'
import { parseReceiptText, type ParsedReceipt } from './receiptText'

// iOS Safari neumí canvas nad ~16 M pixelů, ať máme rezervu.
const MAX_PIXELS = 12_000_000

async function drawScaled(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file)
  let scale = receiptScale(bitmap.width)
  const pixels = bitmap.width * scale * bitmap.height * scale
  if (pixels > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / pixels)

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas není dostupný')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

// Záloha bez API: Tesseract, čeština + angličtina. Nejdřív jen zvětší, a když
// se nepodaří najít částku, zkusí ještě druhý průchod s ostrým černobílým kontrastem.
async function readReceiptLocally(file: File, onProgress: (progress: number) => void): Promise<ParsedReceipt> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('ces+eng', 1, {
    logger: m => {
      if (m.status === 'recognizing text') onProgress(m.progress)
    },
  })

  try {
    const canvas = await drawScaled(file)
    const first = parseReceiptText((await worker.recognize(canvas)).data.text)
    if (first.amount !== null) return first

    const ctx = canvas.getContext('2d')
    if (!ctx) return first
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    enhanceReceiptPixels(image.data, canvas.width, canvas.height, 'binary')
    ctx.putImageData(image, 0, 0)

    const second = parseReceiptText((await worker.recognize(canvas)).data.text)
    if (second.amount === null) return first
    return { ...second, vendor: second.vendor ?? first.vendor, date: second.date ?? first.date }
  } finally {
    await worker.terminate()
  }
}

export type ReadReceiptResult = ParsedReceipt & { currencyDetected?: boolean }
// Explicitly started from the receipt form. No key or arbitrary image URL reaches the browser.
export async function readReceiptFile(file: File, onProgress: (progress: number) => void, layout = false): Promise<ReadReceiptResult> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob || blob.size > 3 * 1024 * 1024) throw new Error('Image too large')
    onProgress(0.1)
    const response = await fetch('/api/expenses/recognize', { method: 'POST', headers: { 'Content-Type': blob.type, 'x-faktik-reader': layout ? 'layout' : 'vision' }, body: blob, signal: AbortSignal.timeout(50_000) })
    if (response.ok) {
      const data = await response.json()
      if (data.receipt && typeof data.currencyDetected === 'boolean' && (data.receipt.amount === null || typeof data.receipt.amount === 'number')) {
        onProgress(1)
        return { ...data.receipt, currencyDetected: data.currencyDetected }
      }
    }
  } catch { /* Keep the existing local reader usable when the server/model is unavailable. */ }
  onProgress(0)
  return readReceiptLocally(file, onProgress)
}
