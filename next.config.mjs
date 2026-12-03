const nextConfig = {
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', '@napi-rs/canvas', 'tesseract.js'],
  // pdfjs-dist resolves its worker script with an internal dynamic import that
  // Vercel's serverless file tracer can't follow ("Cannot find module
  // '.../pdf.worker.mjs'" at runtime even though it works locally). Same
  // problem one level deeper with tesseract.js: it runs its OCR engine on a
  // `new Worker(path)` node worker thread, so the tracer never sees that
  // entrypoint either, and ships none of the files it needs (its own
  // worker-script tree, plus the tesseract.js-core wasm/js core it loads
  // conditionally based on SIMD support). Force-including both whole package
  // folders covers every file either one can reach at runtime.
  outputFileTracingIncludes: {
    '**/*': [
      './node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
      './node_modules/tesseract.js/**',
      './node_modules/tesseract.js-core/**',
    ],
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
