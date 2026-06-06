import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { otpMessage, waMeUrl } from "@/lib/wa";
import type { Employee, OrgSettings, Trip } from "@/lib/types";

/**
 * POST /api/otp  { trip_id, employee_id }
 * Generates a single-use boarding OTP, stores only its hash (via RPC), and
 * returns the plaintext code once + a WhatsApp link to send it to the rider.
 */
export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!rateLimit(`otp:${user.id}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { trip_id, employee_id } = (await req.json()) as {
    trip_id?: string;
    employee_id?: string;
  };
  if (!trip_id || !employee_id) {
    return NextResponse.json({ error: "trip_id and employee_id required" }, { status: 400 });
  }

  const { data: trip } = await supabase
    .from("trips")
    .select("id, org_id")
    .eq("id", trip_id)
    .single<Pick<Trip, "id" | "org_id">>();
  if (!trip) return NextResponse.json({ error: "trip not found" }, { status: 404 });

  const { data: settings } = await supabase
    .from("org_settings")
    .select("*")
    .eq("org_id", trip.org_id)
    .single<OrgSettings>();
  const length = settings?.otp_length ?? Number(process.env.OTP_LENGTH ?? 4);
  const ttl = settings?.otp_ttl_seconds ?? Number(process.env.OTP_TTL_SECONDS ?? 300);

  const code = generateOtp(length);
  const { error } = await supabase.rpc("create_trip_otp", {
    p_trip_id: trip_id,
    p_employee_id: employee_id,
    p_purpose: "start",
    p_code: code,
    p_ttl: ttl,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const { data: employee } = await supabase
    .from("employees")
    .select("name, phone")
    .eq("id", employee_id)
    .single<Pick<Employee, "name" | "phone">>();

  const waUrl = waMeUrl(employee?.phone, otpMessage("Your", code, ttl));

  return NextResponse.json({ ok: true, code, expires_in: ttl, wa_url: waUrl });
}
