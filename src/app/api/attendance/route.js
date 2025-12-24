import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

/**
 * GET attendance for a batch on a specific date
 * /api/attendance?batchId=...&date=YYYY-MM-DD
 */
export async function GET(req) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const batchId = searchParams.get("batchId");
    const date = searchParams.get("date");

    if (!batchId || !date) {
      return NextResponse.json(
        { error: "batchId and date are required" },
        { status: 400 }
      );
    }

    // Verify batch belongs to user
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("id")
      .eq("id", batchId)
      .eq("user_id", user.id)
      .single();

    if (batchError || !batch) {
      return NextResponse.json(
        { error: "Batch not found or unauthorized" },
        { status: 403 }
      );
    }

    // 1. Get students of batch
    const { data: students, error: studentError } = await supabase
      .from("students")
      .select("id")
      .eq("batch_id", batchId);

    if (studentError) {
      console.error(studentError);
      return NextResponse.json(
        { error: studentError.message },
        { status: 500 }
      );
    }

    const studentIds = students.map((s) => s.id);

    if (studentIds.length === 0) {
      return NextResponse.json([]);
    }

    // 2. Get attendance for those students on that date
    const { data, error } = await supabase
      .from("attendance")
      .select("student_id, status")
      .in("student_id", studentIds)
      .eq("date", date);

    if (error) {
      console.error(error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(data || []);
  } catch (err) {
    console.error("Attendance GET error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * POST bulk attendance
 * body: [{ student_id, date, status }]
 * Note: batch_id is not stored in attendance table - it can be derived from student record
 */
export async function POST(req) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const rows = await req.json();

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: "Attendance data required" },
        { status: 400 }
      );
    }

    // IMPORTANT: expect student_id (not studentId)
    // Note: batch_id is not stored in attendance table - it can be derived from student
    const payload = rows.map((r) => ({
      student_id: r.student_id,
      date: r.date,
      status: r.status,
    }));

    const { error } = await supabase
      .from("attendance")
      .upsert(payload, {
        onConflict: "student_id,date",
      });

    if (error) {
      console.error("Attendance upsert error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Attendance POST error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
