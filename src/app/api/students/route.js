import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

/* ================================
   GET STUDENTS BY BATCH
   ================================ */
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

    if (!batchId) {
      return NextResponse.json(
        { error: "batchId is required" },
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

    const { data, error } = await supabase
      .from("students")
      .select("id, roll_no, name, monthly_fee, date_of_joining, last_paid_date")
      .eq("batch_id", batchId)
      .order("roll_no", { ascending: true });

    if (error) {
      console.error("Get students error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(data || []);
  } catch (err) {
    console.error("Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ================================
   ADD STUDENT
   ================================ */
export async function POST(req) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      batchId,
      rollNo,
      name,
      joiningDate,
      phone,
      parentPhone,
      email,
      address,
      monthlyFee,
    } = body;

    if (!batchId || !rollNo || !name || !monthlyFee) {
      return NextResponse.json(
        { error: "Missing required fields" },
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

    const { data, error } = await supabase
      .from("students")
      .insert([
        {
          batch_id: batchId,
          roll_no: Number(rollNo),
          name,
          date_of_joining: joiningDate || null,
          phone: phone || null,
          parent_phone: parentPhone || null,
          email: email || null,
          address: address || null,
          monthly_fee: Number(monthlyFee),
        },
      ])
      .select();

    if (error) {
      console.error("Create student error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(data[0], { status: 201 });
  } catch (err) {
    console.error("Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ================================
   MARK STUDENT AS PAID (FEES)
   ================================ */
export async function PATCH(req) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { studentId } = await req.json();

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("students")
      .update({ last_paid_date: today })
      .eq("id", studentId)
      .select();

    if (error) {
      console.error("Mark paid error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(data[0], { status: 200 });
  } catch (err) {
    console.error("Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
