import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'
import { verifyCIPassword } from '@/lib/ci-encryption'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        })

        if (!user) return null

        // Try bcrypt first (new accounts), then fall back to CodeIgniter encryption (legacy admin)
        let isValid = false
        if (user.password.startsWith('$2')) {
          // bcrypt hash
          isValid = await bcrypt.compare(credentials.password, user.password)
        } else {
          // CI-encrypted (legacy MySQL admin)
          isValid = verifyCIPassword(credentials.password, user.password)
        }
        if (!isValid) return null

        return {
          id: String(user.id),
          email: user.email,
          role_id: user.role_id ?? 0,
        }
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.admin_id = user.id
        token.role_id = (user as { id: string; email: string; role_id: number }).role_id
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        ;(session.user as { id?: string; admin_id?: string; role_id?: number }).admin_id = token.admin_id as string
        ;(session.user as { id?: string; admin_id?: string; role_id?: number }).role_id = token.role_id as number
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
}
