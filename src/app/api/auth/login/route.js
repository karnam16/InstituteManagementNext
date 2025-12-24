import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { comparePassword, generateToken, setAuthToken } from '@/lib/auth'

export async function POST(req) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, name, password')
      .eq('email', email.toLowerCase())
      .single()

    if (error) {
      // Check if table doesn't exist
      if (error.code === 'PGRST202' || error.message?.includes('Could not find the table')) {
        console.error('Users table not found in database:', error)
        return NextResponse.json(
          { 
            error: 'Database configuration error. Please ensure the users table exists in your Supabase database.',
            hint: 'Run the SQL migration to create the users table.'
          },
          { status: 500 }
        )
      }
      // PGRST116 is "not found" - user doesn't exist, which is fine
      if (error.code !== 'PGRST116') {
        console.error('Error fetching user:', error)
      }
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const isValid = await comparePassword(password, user.password)

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const token = generateToken(user.id, user.email)

    // ✅ sets httpOnly cookie
    await setAuthToken(token)

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      },
      { status: 200 }
    )
  } catch (err) {
    console.error('Login error:', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
