import UploadForm from './UploadForm'

export const metadata = { title: 'Upload Judgment' }

// OCR on scanned PDFs takes longer than plain text extraction.
export const maxDuration = 60

export default function UploadPage() {
  return <UploadForm />
}
