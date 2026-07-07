import { NextResponse } from "next/server";
import { getMemoryStore, DEMO_USER_ID } from "@/lib/serverStore";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { DailyLog } from "@/lib/types";

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", DEMO_USER_ID)
      .order("log_date", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  return NextResponse.json(getMemoryStore().dailyLogs);
}

export async function POST(request: Request) {
  const payload = (await request.json()) as DailyLog;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("users").upsert({ id: DEMO_USER_ID, display_name: "Soft Body Log" });
    const { data, error } = await supabase
      .from("daily_logs")
      .upsert({ ...payload, user_id: DEMO_USER_ID }, { onConflict: "user_id,log_date" })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  const store = getMemoryStore();
  const next = { ...payload, id: payload.id ?? crypto.randomUUID() };
  store.dailyLogs = [next, ...store.dailyLogs.filter((log) => log.log_date !== next.log_date)];
  return NextResponse.json(next);
}
