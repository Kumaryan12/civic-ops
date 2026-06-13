import { NextResponse } from "next/server";
import { getComplaintsFromSupabase } from "@/lib/services/complaintStorage";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json({
        mode: "local",
        configured: false,
        complaints: null,
        message:
          "Supabase is not configured. Frontend should use localStorage demo mode.",
      });
    }

    const complaints = await getComplaintsFromSupabase();

    return NextResponse.json({
      mode: "supabase",
      configured: true,
      complaints: complaints ?? [],
    });
  } catch (error) {
    console.error("[GET /api/complaints]", error);

    return NextResponse.json(
      {
        mode: "error",
        configured: false,
        complaints: null,
        message:
          error instanceof Error
            ? error.message
            : "Failed to fetch complaints.",
      },
      {
        status: 500,
      }
    );
  }
}
