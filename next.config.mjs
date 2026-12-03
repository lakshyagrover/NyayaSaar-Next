const nextConfig = {
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', '@napi-rs/canvas', 'tesseract.js'],
  // pdfjs-dist resolves its worker script with an internal dynamic import that
  // Vercel's serverless file tracer can't follow, so the worker file gets left
  // out of the deployed bundle ("Cannot find module '.../pdf.worker.mjs'" at
  // runtime even though it works locally). Force-include it for every route.
  outputFileTracingIncludes: {
    '**/*': ['./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'],
  },
  turbopack: {
    root: process.cwd(),
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '20mb',
    },
  },
}

export default nextConfig
