import { createCanvas } from '@napi-rs/canvas'
import { createWorker } from 'tesseract.js'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

const MAX_OCR_PAGES = 15

export async function ocrPdf(buffer) {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise
  const pageCount = Math.min(pdf.numPages, MAX_OCR_PAGES)

  const worker = await createWorker('eng')
  let fullText = ''

  try {
    for (let i = 1; i <= pageCount; i++) {
      const page = await pdf.getPage(i)
      const viewport = page.getViewport({ scale: 2 })

      const canvas = createCanvas(viewport.width, viewport.height)
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise

      const { data } = await worker.recognize(canvas.toBuffer('image/png'))
      fullText += (data.text || '').trim() + '\n\n'
    }
  } finally {
    await worker.terminate()
  }

  return {
    text: fullText.trim(),
    pages: pageCount,
    truncated: pdf.numPages > MAX_OCR_PAGES,
  }
}
