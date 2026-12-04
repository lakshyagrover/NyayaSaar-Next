const nextConfig = {
  // nodemailer does its own dynamic requires internally to pick a transport
  // (SMTP/Gmail/SES/etc.), which can confuse bundlers the same way the OCR
  // packages below did -- externalizing it upfront avoids that surprise.
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', '@napi-rs/canvas', 'tesseract.js', 'nodemailer'],
  // pdfjs-dist resolves its worker script with an internal dynamic import that
  // Vercel's serverless file tracer can't follow ("Cannot find module
  // '.../pdf.worker.mjs'" at runtime even though it works locally). Same
  // problem one level deeper with tesseract.js: it runs its OCR engine on a
  // `new Worker(path)` node worker thread, so the tracer never sees that
  // entrypoint either, and ships none of the files it needs (its own
  // worker-script tree, plus the tesseract.js-core wasm/js core it loads
  // conditionally based on SIMD support) -- including everything that tree
  // itself requires (bmp-js, node-fetch and its own whatwg-url/tr46/
  // webidl-conversions, idb-keyval, is-electron, is-url, regenerator-runtime,
  // wasm-feature-detect, zlibjs), checked by walking every require() in
  // tesseract.js's worker-script source so nothing was missed. Force-
  // including each whole package folder covers every file any of them can
  // reach at runtime.
  outputFileTracingIncludes: {
    '**/*': [
      './node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
      './node_modules/tesseract.js/**',
      './node_modules/tesseract.js-core/**',
      './node_modules/bmp-js/**',
      './node_modules/idb-keyval/**',
      './node_modules/is-electron/**',
      './node_modules/is-url/**',
      './node_modules/node-fetch/**',
      './node_modules/regenerator-runtime/**',
      './node_modules/wasm-feature-detect/**',
      './node_modules/zlibjs/**',
      './node_modules/whatwg-url/**',
      './node_modules/tr46/**',
      './node_modules/webidl-conversions/**',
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
