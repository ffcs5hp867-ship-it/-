import OpenAI from "openai";
import { bodyZones, zoneLabel } from "./bodyZones";
import type { AppSnapshot } from "./types";

const clamp = (value: number) => Number.isFinite(value) ? value : 0;

function average(values: number[]) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function generateRuleBasedInsights(snapshot: AppSnapshot) {
  const bullets: string[] = [];
  const logs = snapshot.dailyLogs.slice(-14);
  const painEvents = snapshot.painEvents.slice(-30);

  const lowSleep = logs.filter((log) => log.sleep_hours < 6);
  const lowSleepPain = average(lowSleep.map((log) => log.pain_level));
  const restedPain = average(logs.filter((log) => log.sleep_hours >= 6).map((log) => log.pain_level));
  if (lowSleep.length > 0) {
    bullets.push(`睡眠较少的日子里，疼痛平均为 ${lowSleepPain.toFixed(1)}/10；睡眠较长的日子里，疼痛平均为 ${restedPain.toFixed(1)}/10。`);
  }

  const stressLogs = logs.filter((log) => log.stress);
  if (stressLogs.length > 0) {
    bullets.push(`压力被记录了 ${stressLogs.length} 天；这些日子的平均疼痛为 ${average(stressLogs.map((log) => log.pain_level)).toFixed(1)}/10。`);
  }

  const locationCounts = new Map<string, number>();
  painEvents.forEach((event) => event.locations.forEach((location) => {
    const code = typeof location === "string" ? location : location.location_code;
    locationCounts.set(code, (locationCounts.get(code) ?? 0) + 1);
  }));
  const topLocation = [...locationCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topLocation) {
    bullets.push(`疼痛部位中，「${zoneLabel(topLocation[0])}」出现最多，共 ${topLocation[1]} 次。`);
  }

  const medicated = painEvents.filter((event) => event.medication?.medication_name);
  if (medicated.length > 0) {
    bullets.push(`有用药记录的疼痛发作中，平均缓解评分为 ${average(medicated.map((event) => clamp(event.medication?.relief_score ?? 0))).toFixed(1)}/10。`);
  }

  const latestCycle = snapshot.supplementCycles.at(-1);
  if (latestCycle) {
    bullets.push(`当前补剂周期为 ${latestCycle.start_date} 至 ${latestCycle.end_date}，记录了 ${latestCycle.supplements.length} 个补剂。`);
  }

  const ovarian = snapshot.ovarianTracking.slice(-3);
  if (ovarian.length >= 2) {
    const first = ovarian[0].cyst_volume_ml ?? 0;
    const last = ovarian[ovarian.length - 1].cyst_volume_ml ?? 0;
    bullets.push(`近期巧囊体积记录从 ${first.toFixed(2)} ml 到 ${last.toFixed(2)} ml；这只是记录趋势，不代表诊断。`);
  }

  if (bullets.length === 0) {
    bullets.push("目前记录还不够多。继续记录几天后，可以看到睡眠、压力、疼痛部位、用药和补剂周期之间的趋势。");
  }

  bullets.push("简单总结：以上只是一周内的记录关系，不包含诊断、治疗建议或用药建议。");
  return bullets;
}

export async function generateAiInsights(snapshot: AppSnapshot) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return generateRuleBasedInsights(snapshot);

  const client = new OpenAI({ apiKey });
  const zoneMap = Object.fromEntries(bodyZones.map((zone) => [zone.code, zone.label]));

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "你为私人健康记录生成温和的中文趋势观察。不要诊断，不要给医疗建议，不要给治疗建议，不要给药物建议，不要使用警示语气。必须覆盖睡眠vs疼痛、压力vs情绪、疼痛部位频率、用药效果、补剂周期影响。输出纯文字列表和一句简单总结。"
        },
        {
          role: "user",
          content: JSON.stringify({ zoneMap, snapshot })
        }
      ],
      temperature: 0.3
    });

    const text = response.choices[0]?.message?.content ?? "";
    const bullets = text
      .split("\n")
      .map((line) => line.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);
    return bullets.length ? bullets : generateRuleBasedInsights(snapshot);
  } catch {
    return generateRuleBasedInsights(snapshot);
  }
}
