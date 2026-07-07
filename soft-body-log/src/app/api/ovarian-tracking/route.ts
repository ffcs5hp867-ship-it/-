import { NextResponse } from "next/server";
import { getMemoryStore, DEMO_USER_ID } from "@/lib/serverStore";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { OvarianTracking } from "@/lib/types";

function withVolume(payload: OvarianTracking): OvarianTracking {
  return {
    ...payload,
    cyst_volume_ml: Number(((payload.cyst_length_mm * payload.cyst_width_mm * payload.cyst_height_mm * 0.523) / 1000).toFixed(2))
  };
}

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("ovarian_tracking")
      .select("*")
      .eq("user_id", DEMO_USER_ID)
      .order("measurement_date", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  return NextResponse.json(getMemoryStore().ovarianTracking);
}

export async function POST(request: Request) {
  const payload = withVolume((await request.json()) as OvarianTracking);
  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("users").upsert({ id: DEMO_USER_ID, display_name: "Soft Body Log" });
    const { data, error } = await supabase
      .from("ovarian_tracking")
      .insert({ ...payload, user_id: DEMO_USER_ID })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  const store = getMemoryStore();
  const next = { ...payload, id: crypto.randomUUID() };
  store.ovarianTracking = [next, ...store.ovarianTracking];
  return NextResponse.json(next);
}
