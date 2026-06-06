import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/otp/verify  { trip_id, employee_id, code }
 * Driver-side verification. Returns { verified: boolean }. On success the RPC
 * marks the OTP consumed, the rider boarded, and starts the trip.
 */
export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!rateLimit(`otpv:${user.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  }

  const { trip_id, employee_id, code } = (await req.json()) as {
    trip_id?: string;
    employee_id?: string;
    code?: string;
  };
  if (!trip_id || !employee_id || !code) {
    return NextResponse.json({ error: "trip_id, employee_id and code required" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("verify_trip_otp", {
    p_trip_id: trip_id,
    p_employee_id: employee_id,
    p_purpose: "start",
    p_code: code,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ verified: data === true });
}

