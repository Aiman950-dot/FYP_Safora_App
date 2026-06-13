import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow public auth routes without token
        const path = req.nextUrl.pathname
        const publicRoutes = [
          '/api/auth',
          '/api/auth/signup',
          '/api/auth/verify-otp',
          '/api/auth/resend-otp',
          '/api/auth/forgot-password',
          '/api/auth/reset-password',
        ]

        if (publicRoutes.some(route => path.startsWith(route))) {
          return true
        }

        // Public read for live-location share tokens. POST/PUT/DELETE still require auth.
        if (path.startsWith('/api/location/share/') && req.method === 'GET') {
          return true
        }

        // All other matched routes require authentication
        return !!token
      },
    },
  }
)

export const config = {
  matcher: ['/api/((?!auth).*)'],
}
