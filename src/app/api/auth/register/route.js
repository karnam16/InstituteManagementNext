import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { hashPassword, generateToken, setAuthToken } from '@/lib/auth'

export async function POST(req) {
  try {
    const { name, email, password } = await req.json()

    // Validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email.toLowerCase())
      .single()

    if (checkError) {
      // PGRST116 is "not found" error, which is fine (user doesn't exist yet)
      // PGRST202 is "table not found" error
      if (checkError.code === 'PGRST202' || checkError.message?.includes('Could not find the table')) {
        console.error('Users table not found in database:', checkError)
        return NextResponse.json(
          { 
            error: 'Database configuration error. Please ensure the users table exists in your Supabase database.',
            hint: 'Run the SQL migration to create the users table.'
          },
          { status: 500 }
        )
      }
      if (checkError.code !== 'PGRST116') {
        // PGRST116 is "not found" error, which is fine
        console.error('Error checking user:', checkError)
        return NextResponse.json(
          { error: 'Error checking user existence' },
          { status: 500 }
        )
      }
    }

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create user
    const { data: user, error: createError } = await supabase
      .from('users')
      .insert([
        {
          name,
          email: email.toLowerCase(),
          password: hashedPassword,
        },
      ])
      .select('id, email, name')
      .single()

    if (createError || !user) {
      console.error('Error creating user:', createError)
      return NextResponse.json(
        { error: 'Failed to create user' },
        { status: 500 }
      )
    }

    // Generate token
    const token = generateToken(user.id, user.email)

    // Set auth cookie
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
      { status: 201 }
    )
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

