import { createCanvas } from '@napi-rs/canvas'
import { createWorker } from 'tesseract.js'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

const MAX_OCR_PAGES = 15

export async function ocrPdf(buffer) {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise
  const pageCount = Math.min(pdf.numPages, MAX_OCR_PAGES)

  // Vercel's serverless filesystem is read-only except /tmp -- tesseract.js
  // writes its downloaded language data (eng.traineddata) to the current
  // directory by default, which works locally but fails on deploy with
  // an EROFS error. Point the cache at /tmp so it works in both places.
  const worker = await createWorker('eng', 1, { cachePath: '/tmp' })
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
