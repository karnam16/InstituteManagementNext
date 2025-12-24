'use client'

import { useEffect, useState } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/lib/useAuth'

export default function Home() {
  const [batches, setBatches] = useState([])
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const [students, setStudents] = useState([])
  const [name, setName] = useState('')
  const [rollNo, setRollNo] = useState('')
  const [joiningDate, setJoiningDate] = useState('')
  const [phone, setPhone] = useState('')
  const [parentPhone, setParentPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [monthlyFee, setMonthlyFee] = useState('')
  
  // Batch creation
  const [batchName, setBatchName] = useState('')
  const [batchDescription, setBatchDescription] = useState('')

  // Check if payment is due (30 days since last paid or never paid)
  function isPaymentDue(joiningDate, lastPaidDate) {
    if (!lastPaidDate) return true
    
    const last = new Date(lastPaidDate)
    const today = new Date()
    const daysDiff = Math.floor((today - last) / (1000 * 60 * 60 * 24))
    
    return daysDiff >= 30
  }

  // Fetch batches on load
  async function fetchBatches() {
    try {
      const res = await fetch('/api/batches')
      const data = await res.json()
      if (Array.isArray(data)) {
        setBatches(data)
      }
    } catch (error) {
      console.error('Error fetching batches:', error)
    }
  }

  // Fetch students when batch changes
  async function fetchStudents(batchId) {
    if (!batchId) {
      setStudents([])
      return
    }
    
    try {
      const res = await fetch(`/api/students?batchId=${batchId}`)
      
      if (!res.ok) {
        console.error('API error:', res.status)
        setStudents([])
        return
      }
      
      const data = await res.json()
      
      if (Array.isArray(data)) {
        setStudents(data)
      } else {
        setStudents([])
      }
    } catch (error) {
      console.error('Error fetching students:', error)
      setStudents([])
    }
  }

  async function createBatch(e) {
    e.preventDefault()

    if (!batchName) return

    try {
      const res = await fetch('/api/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: batchName,
          description: batchDescription,
        })
      })

      if (res.ok) {
        setBatchName('')
        setBatchDescription('')
        fetchBatches()
        alert('Batch created successfully!')
      } else {
        alert('Error creating batch')
      }
    } catch (error) {
      console.error('Error creating batch:', error)
      alert('Error creating batch')
    }
  }

  async function markAsPaid(studentId) {
    try {
      const res = await fetch('/api/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId })
      })

      if (res.ok) {
        fetchStudents(selectedBatchId)
        alert('Payment marked!')
      }
    } catch (error) {
      console.error('Error marking as paid:', error)
      alert('Error marking as paid')
    }
  }

  async function addStudent(e) {
    e.preventDefault()

    if (!selectedBatchId || !name || !rollNo || !monthlyFee) {
      alert('Please fill required fields')
      return
    }

    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: selectedBatchId,
          rollNo: parseInt(rollNo),
          name,
          joiningDate: joiningDate || null,
          phone: phone || null,
          parentPhone: parentPhone || null,
          email: email || null,
          address: address || null,
          monthlyFee: parseInt(monthlyFee),
        })
      })

      if (res.ok) {
        setName('')
        setRollNo('')
        setJoiningDate('')
        setPhone('')
        setParentPhone('')
        setEmail('')
        setAddress('')
        setMonthlyFee('')
        fetchStudents(selectedBatchId)
        alert('Student added successfully!')
      } else {
        const errorData = await res.json()
        alert(`Error: ${errorData.error}`)
      }
    } catch (error) {
      console.error('Error adding student:', error)
      alert('Error adding student')
    }
  }

  useEffect(() => {
    fetchBatches()
  }, [])

  useEffect(() => {
    if (selectedBatchId) {
      fetchStudents(selectedBatchId)
    }
  }, [selectedBatchId])

  const { user, logout } = useAuth()

  return (
    <ProtectedRoute>
      <main className="p-6 max-w-4xl mx-auto">
        {/* HEADER */}
        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Institute Management</h1>
            <p className="text-sm text-gray-400">
              {user ? `Welcome, ${user.name}` : 'Internal use'}
            </p>
          </div>

          <div className="flex gap-3 items-center">
            <a
              href="/attendance"
              className="px-4 py-2 border rounded hover:bg-gray-800"
            >
              Attendance →
            </a>
            <button
              onClick={logout}
              className="px-4 py-2 border rounded hover:bg-gray-800 text-red-400"
            >
              Logout
            </button>
          </div>
        </header>

      {/* CREATE BATCH */}
      <section className="border rounded p-4 mb-6 bg-gray-900">
        <h2 className="text-lg font-semibold mb-4">Create New Batch</h2>

        <form onSubmit={createBatch} className="space-y-3">
          <div className="flex gap-3 flex-wrap">
            <input
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="Batch name (e.g., JEE 2025)"
              className="border px-3 py-2 rounded bg-black flex-1 min-w-[200px]"
              required
            />

            <input
              value={batchDescription}
              onChange={(e) => setBatchDescription(e.target.value)}
              placeholder="Description (optional)"
              className="border px-3 py-2 rounded bg-black flex-1 min-w-[200px]"
            />

            <button
              type="submit"
              disabled={!batchName}
              className="px-4 py-2 border rounded hover:bg-gray-800 disabled:opacity-50 bg-blue-600"
            >
              Create Batch
            </button>
          </div>
        </form>
      </section>

      {/* SELECT BATCH */}
      <section className="border rounded p-4 mb-6 bg-gray-900">
        <h2 className="text-lg font-semibold mb-3">Select Batch</h2>
        <select
          value={selectedBatchId}
          onChange={(e) => setSelectedBatchId(e.target.value)}
          className="border px-3 py-2 rounded bg-black w-full"
        >
          <option value="">Choose a batch...</option>
          {batches.map((batch) => (
            <option key={batch.id} value={batch.id}>
              {batch.name} {batch.description && `- ${batch.description}`}
            </option>
          ))}
        </select>
      </section>

      {/* ADD STUDENT */}
      {selectedBatchId && (
        <section className="border rounded p-4 mb-6 bg-gray-900">
          <h2 className="text-lg font-semibold mb-4">Add Student</h2>

          <form onSubmit={addStudent} className="space-y-3">
            <div className="flex gap-3 flex-wrap">
              <input
                type="number"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="Roll No *"
                className="border px-3 py-2 rounded bg-black w-24"
                required
              />

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Student name *"
                className="border px-3 py-2 rounded bg-black flex-1 min-w-[200px]"
                required
              />

              <input
                type="number"
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                placeholder="Monthly Fee *"
                className="border px-3 py-2 rounded bg-black w-32"
                required
              />

              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                placeholder="Joining Date"
                className="border px-3 py-2 rounded bg-black"
              />
            </div>

            <div className="flex gap-3 flex-wrap">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="border px-3 py-2 rounded bg-black w-40"
              />

              <input
                type="tel"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="Parent Phone"
                className="border px-3 py-2 rounded bg-black w-40"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="border px-3 py-2 rounded bg-black flex-1 min-w-[200px]"
              />
            </div>

            <div className="flex gap-3 flex-wrap">
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address"
                className="border px-3 py-2 rounded bg-black flex-1 min-w-[200px]"
              />

              <button
                type="submit"
                className="px-4 py-2 border rounded hover:bg-gray-800 bg-green-600"
              >
                Add Student
              </button>
            </div>
          </form>
        </section>
      )}

      {/* STUDENTS LIST */}
      <section className="border rounded p-4 bg-gray-900">
        <h2 className="text-lg font-semibold mb-4">Students</h2>

        <div className="space-y-3">
          {Array.isArray(students) && students.length > 0 ? (
            students.map((s) => {
              const due = isPaymentDue(s.date_of_joining, s.last_paid_date)

              return (
                <div
                  key={s.id}
                  className="flex justify-between items-center border rounded px-4 py-2 bg-gray-800"
                >
                  <div>
                    <p className="font-medium">{s.roll_no} - {s.name}</p>
                    <p className="text-sm text-gray-400">₹{s.monthly_fee}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`font-semibold ${
                        due ? 'text-red-500' : 'text-green-500'
                      }`}
                    >
                      {due ? '❌ Amount Due' : '✅ Paid'}
                    </span>

                    {due && (
                      <button
                        onClick={() => markAsPaid(s.id)}
                        className="px-3 py-1 border rounded hover:bg-gray-700 bg-yellow-600"
                      >
                        Mark as Paid
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          ) : selectedBatchId ? (
            <p className="text-gray-400">No students in this batch</p>
          ) : (
            <p className="text-gray-400">Select a batch to see students</p>
          )}
        </div>
      </section>
    </main>
    </ProtectedRoute>
  )
}