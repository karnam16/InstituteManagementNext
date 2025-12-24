import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { supabase } from './supabase'
import { cookies } from 'next/headers'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const JWT_EXPIRES_IN = '7d'

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password) {
  const saltRounds = 10
  return await bcrypt.hash(password, saltRounds)
}

/**
 * Compare a password with a hash
 */
export async function comparePassword(password, hash) {
  return await bcrypt.compare(password, hash)
}

/**
 * Generate a JWT token for a user
 */
export function generateToken(userId, email) {
  return jwt.sign(
    { userId, email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  )
}

/**
 * Verify a JWT token
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch {
    return null
  }
}

/**
 * Get current user from request (server-side)
 */
export async function getCurrentUser() {
  try {
    // ✅ MUST await cookies()
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) return null

    const decoded = verifyToken(token)
    if (!decoded) return null

    const { data, error } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('id', decoded.userId)
      .single()

    if (error || !data) return null

    return data
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
}

/**
 * Set auth token in cookie (server-side)
 */
export async function setAuthToken(token) {
  // ✅ MUST await cookies()
  const cookieStore = await cookies()

  cookieStore.set('auth-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })
}

/**
 * Clear auth token from cookie (server-side)
 */
export async function clearAuthToken() {
  // ✅ MUST await cookies()
  const cookieStore = await cookies()
  cookieStore.delete('auth-token')
}
