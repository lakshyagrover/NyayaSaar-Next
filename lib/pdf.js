import pdfParse from 'pdf-parse/lib/pdf-parse.js'
import { ocrPdf } from './ocr'

export async function extractText(buffer) {
  try {
    const data = await pdfParse(buffer)
    const text = data.text ? data.text.trim() : ''
    if (text) return { text, pages: data.numpages || 1 }
  } catch (error) {
    console.warn('PDF text extraction failed:', error.message)
  }

  // No digital text layer found (scanned judgment) - fall back to OCR,
  // reading the text off a rendered image of each page.
  try {
    const ocrResult = await ocrPdf(buffer)
    if (ocrResult.text) return { text: ocrResult.text, pages: ocrResult.pages, ocr: true }
  } catch (error) {
    console.warn('OCR extraction failed:', error.message)
  }

  return { text: null, pages: 0 }
}
