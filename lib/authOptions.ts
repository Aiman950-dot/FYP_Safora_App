import { AuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'crypto'
import { connectDB } from '@/lib/db'
import User from '@/lib/models/User'
import UserSettings from '@/lib/models/UserSettings'

// Google sign-in is enabled only when credentials are configured.
const providers: AuthOptions['providers'] = [
  CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        await connectDB()
        const user = await User.findOne({ email: credentials.email.toLowerCase() })
        if (!user) return null

        const isValid = await bcrypt.compare(credentials.password, user.password)
        if (!isValid) return null

        // Block sign-in until the email has been verified via OTP.
        if (!user.isVerified) {
          throw new Error('EMAIL_NOT_VERIFIED')
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          isVerified: user.isVerified,
        }
      },
    }),
]

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  )
}

export const authOptions: AuthOptions = {
  providers,
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    // Create a DB user the first time someone signs in with Google.
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        const email = user.email?.toLowerCase()
        if (!email) return false
        await connectDB()
        const existing = await User.findOne({ email })
        if (!existing) {
          const created = await User.create({
            name: user.name || email.split('@')[0],
            email,
            password: await bcrypt.hash(randomBytes(24).toString('hex'), 12),
            isVerified: true,
            profileImage: user.image || '',
          })
          await UserSettings.create({ userId: created._id })
        }
      }
      return true
    },
    async jwt({ token, user, account }) {
      if (user) {
        if (account?.provider === 'google') {
          // Map the Google identity to our MongoDB user id.
          await connectDB()
          const dbUser = await User.findOne({ email: user.email?.toLowerCase() })
          if (dbUser) {
            token.id = dbUser._id.toString()
            token.isVerified = true
          }
        } else {
          token.id = user.id
          token.isVerified = user.isVerified
        }
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
      }
      return session
    },
  },
  pages: {
    signIn: '/',
  },
  secret: process.env.NEXTAUTH_SECRET,
}
