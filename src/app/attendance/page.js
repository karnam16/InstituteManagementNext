'use client'

import { useEffect, useState } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/lib/useAuth'

export default function AttendancePage() {
  const [batches, setBatches] = useState([])
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [date, setDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [loading, setLoading] = useState(false)
  const [saveStatus, setSaveStatus] = useState(null)

  // Check if payment is due
  function isPaymentDue(joiningDate, lastPaidDate) {
    if (!lastPaidDate) return true
    
    const last = new Date(lastPaidDate)
    const today = new Date()
    const daysDiff = Math.floor((today - last) / (1000 * 60 * 60 * 24))
    
    return daysDiff >= 30
  }

  /* ================= FETCH BATCHES ================= */
  async function fetchBatches() {
    try {
      const res = await fetch('/api/batches')
      const data = await res.json()
      if (Array.isArray(data)) setBatches(data)
    } catch (error) {
      console.error('Error fetching batches:', error)
    }
  }

  /* ================= FETCH STUDENTS ================= */
  async function fetchStudents(batchId) {
    if (!batchId) {
      setStudents([])
      setAttendance({})
      return
    }

    try {
      const res = await fetch(`/api/students?batchId=${batchId}`)
      const data = await res.json()

      if (!Array.isArray(data)) {
        setStudents([])
        setAttendance({})
        return
      }

      setStudents(data)

      // Initialize attendance state - default everyone absent
      const initial = {}
      data.forEach(s => {
        initial[s.id] = 'absent'
      })
      setAttendance(initial)
      
      return data // Return students for use in fetchAttendance
    } catch (error) {
      console.error('Error fetching students:', error)
      setStudents([])
      setAttendance({})
    }
  }

  /* ================= FETCH ATTENDANCE ================= */
  async function fetchAttendance(batchId, date, studentsList = null) {
    if (!batchId || !date) return

    try {
      const res = await fetch(
        `/api/attendance?batchId=${batchId}&date=${date}`
      )
      const data = await res.json()

      if (!Array.isArray(data)) {
        // If no attendance records, ensure all students are marked absent
        const currentStudents = studentsList || students
        if (currentStudents.length > 0) {
          const initial = {}
          currentStudents.forEach(s => {
            initial[s.id] = 'absent'
          })
          setAttendance(initial)
        }
        return
      }

      // Get current students list
      const currentStudents = studentsList || students
      
      // Start with all absent, then update with fetched attendance
      const updated = {}
      currentStudents.forEach(s => {
        updated[s.id] = 'absent' // Default to absent
      })
      
      // Update with actual attendance records
      data.forEach(a => {
        if (updated.hasOwnProperty(a.student_id)) {
          updated[a.student_id] = a.status
        }
      })
      
      setAttendance(updated)
    } catch (error) {
      console.error('Error fetching attendance:', error)
    }
  }

  /* ================= SAVE ATTENDANCE ================= */
  async function saveAttendance() {
    if (!selectedBatchId || students.length === 0) {
      setSaveStatus({ type: 'error', message: 'Please select a batch with students' })
      return
    }

    setLoading(true)
    setSaveStatus(null)

    try {
      // Fix: Use student_id instead of studentId
      // Note: batch_id is not needed - it can be derived from student record
      const payload = students.map(s => ({
        student_id: s.id,
        date,
        status: attendance[s.id] ?? 'absent',
      }))

      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const result = await res.json()

      if (res.ok) {
        setSaveStatus({ type: 'success', message: 'Attendance saved successfully! ✅' })
        await fetchAttendance(selectedBatchId, date, students)
        setTimeout(() => setSaveStatus(null), 3000)
      } else {
        setSaveStatus({ type: 'error', message: result.error || 'Failed to save attendance ❌' })
      }
    } catch (error) {
      console.error('Error saving attendance:', error)
      setSaveStatus({ type: 'error', message: 'Failed to save attendance ❌' })
    } finally {
      setLoading(false)
    }
  }

  /* ================= MARK AS PAID ================= */
  async function markAsPaid(studentId) {
    try {
      const res = await fetch('/api/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId })
      })

      if (res.ok) {
        await fetchStudents(selectedBatchId)
        setSaveStatus({ type: 'success', message: 'Payment marked successfully! ✅' })
        setTimeout(() => setSaveStatus(null), 3000)
      } else {
        setSaveStatus({ type: 'error', message: 'Failed to mark as paid ❌' })
      }
    } catch (error) {
      console.error('Error marking as paid:', error)
      setSaveStatus({ type: 'error', message: 'Failed to mark as paid ❌' })
    }
  }

  /* ================= EFFECTS ================= */
  useEffect(() => {
    fetchBatches()
  }, [])

  useEffect(() => {
    if (!selectedBatchId) {
      setStudents([])
      setAttendance({})
      return
    }

    ;(async () => {
      const studentsList = await fetchStudents(selectedBatchId)
      // Wait a bit to ensure state is updated, then fetch attendance
      if (studentsList && studentsList.length > 0) {
        await fetchAttendance(selectedBatchId, date, studentsList)
      }
    })()
  }, [selectedBatchId, date])

  /* ================= UI ================= */
  const { user, logout } = useAuth()

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
        <div className="max-w-5xl mx-auto">
          {/* HEADER */}
          <header className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Attendance Management</h1>
              <p className="text-gray-400">
                {user ? `Welcome, ${user.name}` : 'Mark daily attendance and manage payments'}
              </p>
            </div>
            <div className="flex gap-3 items-center">
              <a 
                href="/" 
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors duration-200 font-medium shadow-lg"
              >
                ← Back to Dashboard
              </a>
              <button
                onClick={logout}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors duration-200 font-medium shadow-lg"
              >
                Logout
              </button>
            </div>
          </header>

        {/* STATUS MESSAGE */}
        {saveStatus && (
          <div className={`mb-6 p-4 rounded-lg shadow-lg ${
            saveStatus.type === 'success' 
              ? 'bg-green-500/20 border border-green-500 text-green-300' 
              : 'bg-red-500/20 border border-red-500 text-red-300'
          }`}>
            <p className="font-medium">{saveStatus.message}</p>
          </div>
        )}

        {/* DATE AND BATCH SELECTION */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* DATE */}
          <section className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 p-6 rounded-xl shadow-xl">
            <label className="block mb-3 font-semibold text-white text-lg">Select Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full border border-gray-600 bg-gray-900 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </section>

          {/* SELECT BATCH */}
          <section className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 p-6 rounded-xl shadow-xl">
            <label className="block mb-3 font-semibold text-white text-lg">Select Batch</label>
            <select
              value={selectedBatchId}
              onChange={e => setSelectedBatchId(e.target.value)}
              className="w-full border border-gray-600 bg-gray-900 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              <option value="" className="bg-gray-900">Choose batch...</option>
              {batches.map(b => (
                <option key={b.id} value={b.id} className="bg-gray-900">
                  {b.name}
                </option>
              ))}
            </select>
          </section>
        </div>

        {/* STUDENTS ATTENDANCE */}
        {selectedBatchId && (
          <section className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 p-6 rounded-xl shadow-xl mb-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Mark Attendance</h2>
              {students.length > 0 && (
                <div className="text-sm text-gray-400">
                  {students.filter(s => attendance[s.id] === 'present').length} Present / {students.length} Total
                </div>
              )}
            </div>

            {students.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-400 text-lg">No students found in this batch</p>
              </div>
            ) : (
              <div className="space-y-3">
                {students.map(s => {
                  const paymentDue = isPaymentDue(s.date_of_joining, s.last_paid_date)
                  return (
                    <div
                      key={s.id}
                      className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-all duration-200"
                    >
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        {/* Student Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-lg font-semibold text-white">
                              {s.roll_no} - {s.name}
                            </span>
                            {s.monthly_fee && (
                              <span className="text-sm text-gray-400">₹{s.monthly_fee}/month</span>
                            )}
                          </div>
                          {/* Payment Status */}
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium px-2 py-1 rounded ${
                              paymentDue 
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                                : 'bg-green-500/20 text-green-400 border border-green-500/30'
                            }`}>
                              {paymentDue ? '❌ Payment Due' : '✅ Paid'}
                            </span>
                            {paymentDue && (
                              <button
                                onClick={() => markAsPaid(s.id)}
                                className="text-xs px-3 py-1 bg-yellow-600 hover:bg-yellow-500 text-white rounded transition-colors duration-200 font-medium"
                              >
                                Mark as Paid
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Attendance Buttons */}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() =>
                              setAttendance(p => ({ ...p, [s.id]: 'present' }))
                            }
                            className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 ${
                              attendance[s.id] === 'present'
                                ? 'bg-green-600 text-white shadow-lg shadow-green-500/50 scale-105'
                                : 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600'
                            }`}
                          >
                            Present
                          </button>

                          <button
                            onClick={() =>
                              setAttendance(p => ({ ...p, [s.id]: 'absent' }))
                            }
                            className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 ${
                              attendance[s.id] === 'absent'
                                ? 'bg-red-600 text-white shadow-lg shadow-red-500/50 scale-105'
                                : 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600'
                            }`}
                          >
                            Absent
                          </button>

                          <div className={`ml-2 px-3 py-1 rounded-lg font-semibold text-sm ${
                            attendance[s.id] === 'present'
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}>
                            {attendance[s.id] === 'present' ? '✓ Present' : '✗ Absent'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* SAVE BUTTON */}
        {students.length > 0 && (
          <div className="flex justify-end">
            <button
              onClick={saveAttendance}
              disabled={loading}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed text-white rounded-lg font-semibold text-lg shadow-lg shadow-blue-500/50 transition-all duration-200 transform hover:scale-105 disabled:scale-100"
            >
              {loading ? 'Saving...' : '💾 Save Attendance'}
            </button>
          </div>
        )}
      </div>
    </main>
    </ProtectedRoute>
  )
}
