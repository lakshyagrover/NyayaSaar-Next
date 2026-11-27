import { NextResponse } from 'next/server'

const PUBLIC_PATHS = ['/', '/login', '/register']

export function proxy(request) {
  const { pathname } = request.nextUrl
  const hasSession = request.cookies.has('session')

  if (!hasSession && !PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\..*).*)'],
}
