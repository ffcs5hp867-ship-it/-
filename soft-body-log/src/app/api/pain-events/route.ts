import { NextResponse } from "next/server";
import { getMemoryStore, DEMO_USER_ID } from "@/lib/serverStore";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { PainEvent } from "@/lib/types";

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data: events, error } = await supabase
      .from("pain_events")
      .select("*, pain_locations(zone_code, pain_level, side), pain_medication(*)")
      .eq("user_id", DEMO_USER_ID)
      .order("start_time", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(events);
  }

  return NextResponse.json(getMemoryStore().painEvents);
}

export async function POST(request: Request) {
  const payload = (await request.json()) as PainEvent;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("users").upsert({ id: DEMO_USER_ID, display_name: "Soft Body Log" });
    const { data: event, error } = await supabase
      .from("pain_events")
      .insert({
        user_id: DEMO_USER_ID,
        start_time: payload.start_time,
        trigger_time: payload.trigger_time || null,
        trigger_note: payload.trigger_note || null,
        duration_minutes: payload.duration_minutes,
        pain_type: payload.pain_type
      })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (payload.locations.length > 0) {
      await supabase.from("pain_locations").insert(
        payload.locations.map((location) => ({
          pain_event_id: event.id,
          zone_code: location.location_code,
          pain_level: location.pain_level,
          side: "center"
        }))
      );
    }

    if (payload.medication?.medication_name) {
      await supabase.from("pain_medication").insert({
        pain_event_id: event.id,
        medication_name: payload.medication.medication_name,
        dosage: payload.medication.dosage,
        onset_time_minutes: payload.medication.onset_time_minutes,
        relief_score: payload.medication.relief_score
      });
    }

    return NextResponse.json({ ...event, locations: payload.locations, medication: payload.medication });
  }

  const store = getMemoryStore();
  const next = { ...payload, id: crypto.randomUUID() };
  store.painEvents = [next, ...store.painEvents];
  return NextResponse.json(next);
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing pain event id" }, { status: 400 });

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from("pain_events")
      .delete()
      .eq("id", id)
      .eq("user_id", DEMO_USER_ID);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  const store = getMemoryStore();
  store.painEvents = store.painEvents.filter((event) => event.id !== id);
  return NextResponse.json({ ok: true });
}
