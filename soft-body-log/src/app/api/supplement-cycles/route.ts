import { NextResponse } from "next/server";
import { getMemoryStore, DEMO_USER_ID } from "@/lib/serverStore";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { SupplementCycle } from "@/lib/types";

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("supplement_cycles")
      .select("*, supplement_items(*)")
      .eq("user_id", DEMO_USER_ID)
      .order("start_date", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  return NextResponse.json(getMemoryStore().supplementCycles);
}

export async function POST(request: Request) {
  const payload = (await request.json()) as SupplementCycle;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("users").upsert({ id: DEMO_USER_ID, display_name: "Soft Body Log" });
    const { data: cycle, error } = await supabase
      .from("supplement_cycles")
      .insert({
        user_id: DEMO_USER_ID,
        start_date: payload.start_date,
        end_date: payload.end_date,
        notes: payload.notes
      })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (payload.supplements.length > 0) {
      await supabase.from("supplement_items").insert(
        payload.supplements.map((item) => ({
          supplement_cycle_id: cycle.id,
          ...item
        }))
      );
    }

    return NextResponse.json({ ...cycle, supplements: payload.supplements });
  }

  const store = getMemoryStore();
  const next = { ...payload, id: crypto.randomUUID() };
  store.supplementCycles = [next, ...store.supplementCycles];
  return NextResponse.json(next);
}
