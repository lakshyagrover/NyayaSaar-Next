import pdfParse from 'pdf-parse/lib/pdf-parse.js'

export async function extractText(buffer) {
  try {
    const data = await pdfParse(buffer)
    const text = data.text ? data.text.trim() : ''
    return { text: text || null, pages: data.numpages || 1 }
  } catch (error) {
    console.warn('PDF text extraction failed:', error.message)
    return { text: null, pages: 0 }
  }
}
