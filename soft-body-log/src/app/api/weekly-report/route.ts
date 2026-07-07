import { NextResponse } from "next/server";
import { generateAiInsights } from "@/lib/insights";
import type { AppSnapshot } from "@/lib/types";

export async function POST(request: Request) {
  const snapshot = (await request.json()) as AppSnapshot;
  const bullets = await generateAiInsights(snapshot);
  return NextResponse.json({ bullets });
}
