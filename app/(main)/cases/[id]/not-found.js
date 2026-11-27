import Link from 'next/link'

export default function CaseNotFound() {
  return (
    <div className="space-y-4">
      <Link href="/cases" className="text-sm text-gray-500 hover:text-primary-700">← Back to All Cases</Link>
      <div className="card text-center py-16 border-red-200 bg-red-50/50">
        <h2 className="text-lg font-bold text-red-800">Error Loading Case</h2>
        <p className="text-sm text-red-600 mt-1 max-w-md mx-auto">
          Case not found or you do not have permission to view it.
        </p>
        <div className="mt-5">
          <Link href="/cases" className="btn-primary">Return to Cases List</Link>
        </div>
      </div>
    </div>
  )
}
