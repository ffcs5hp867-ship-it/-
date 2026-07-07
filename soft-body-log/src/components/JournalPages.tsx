"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BodyMapSelector } from "./BodyMapSelector";
import { zoneLabel } from "@/lib/bodyZones";
import { gentleQuotes } from "@/lib/gentleQuotes";
import type { AppSnapshot, DailyLog, DailyPeriodValues, DayPeriod, OvarianTracking, PainEvent, PainEventLocation, PainType, SupplementCycle, SupplementItem } from "@/lib/types";

const today = new Date().toISOString().slice(0, 10);
const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const dateKey = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};
const mondayOf = (date: Date) => addDays(date, (date.getDay() || 7) * -1 + 1);
const dayPeriods: { key: DayPeriod; label: string }[] = [
  { key: "morning", label: "上午" },
  { key: "afternoon", label: "下午" },
  { key: "evening", label: "晚上" }
];

const emptySnapshot: AppSnapshot = {
  dailyLogs: [],
  painEvents: [],
  supplementCycles: [],
  ovarianTracking: []
};

const painTypeText: Record<PainType, string> = {
  sharp: "刺痛",
  dull: "钝痛",
  cramp: "绞痛",
  radiating: "放射痛"
};

function normalizeLocations(locations: unknown, fallbackLevel = 3): PainEventLocation[] {
  if (!Array.isArray(locations)) return [];
  return locations
    .map((location) => {
      if (typeof location === "string") {
        return { location_code: location, pain_level: fallbackLevel };
      }
      if (location && typeof location === "object") {
        const value = location as { location_code?: unknown; zone_code?: unknown; pain_level?: unknown };
        const locationCode = typeof value.location_code === "string"
          ? value.location_code
          : typeof value.zone_code === "string"
            ? value.zone_code
            : "";
        if (!locationCode) return null;
        return {
          location_code: locationCode,
          pain_level: typeof value.pain_level === "number" ? value.pain_level : fallbackLevel
        };
      }
      return null;
    })
    .filter((location): location is PainEventLocation => Boolean(location));
}

function locationCodes(locations: PainEventLocation[]) {
  return locations.map((location) => location.location_code);
}

function syncLocations(previous: PainEventLocation[], nextCodes: string[], fallbackLevel = 3) {
  return nextCodes.map((code) => {
    const existing = previous.find((location) => location.location_code === code);
    return existing ?? { location_code: code, pain_level: fallbackLevel };
  });
}

function average(values: Record<DayPeriod, number>) {
  return Number((Object.values(values).reduce((sum, value) => sum + value, 0) / dayPeriods.length).toFixed(1));
}

function roundedAverage(values: Record<DayPeriod, number>) {
  return Math.round(average(values));
}

function majority(values: Record<DayPeriod, boolean>) {
  return Object.values(values).filter(Boolean).length >= 2;
}

function dailyPeriodsFrom(daily: DailyLog): DailyPeriodValues {
  return daily.periods ?? {
    pain_level: { morning: daily.pain_level, afternoon: daily.pain_level, evening: daily.pain_level },
    mood: { morning: daily.mood, afternoon: daily.mood, evening: daily.mood },
    anxiety: { morning: daily.anxiety, afternoon: daily.anxiety, evening: daily.anxiety },
    sleep_hours: { morning: daily.sleep_hours, afternoon: daily.sleep_hours, evening: daily.sleep_hours },
    bleeding_level: { morning: daily.bleeding_level, afternoon: daily.bleeding_level, evening: daily.bleeding_level },
    stress: { morning: daily.stress, afternoon: daily.stress, evening: daily.stress }
  };
}

function dailyWithPeriods(daily: DailyLog, periods: DailyPeriodValues): DailyLog {
  return {
    ...daily,
    periods,
    pain_level: roundedAverage(periods.pain_level),
    mood: roundedAverage(periods.mood),
    anxiety: roundedAverage(periods.anxiety),
    sleep_hours: daily.sleep_hours,
    bleeding_level: roundedAverage(periods.bleeding_level),
    stress: majority(periods.stress)
  };
}

const navItems = [
  { href: "/", label: "首页", icon: "⌂" },
  { href: "/pain", label: "疼痛", icon: "☼" },
  { href: "/timeline", label: "时间轴", icon: "◷" },
  { href: "/supplement-cycle", label: "补剂", icon: "▣" },
  { href: "/ovarian-tracking", label: "记录", icon: "♡" }
];

function useJournalState() {
  const [snapshot, setSnapshot] = useState<AppSnapshot>(emptySnapshot);
  const [daily, setDaily] = useState<DailyLog>({
    log_date: today,
    pain_level: 4,
    mood: 6,
    anxiety: 3,
    energy: 5,
    sleep_hours: 7,
    sleep_start_time: "23:30",
    wake_time: "06:30",
    bleeding_level: 1,
    stress: true,
    notes: ""
  });
  const [pain, setPain] = useState<PainEvent>({
    start_time: nowLocal(),
    trigger_time: nowLocal(),
    trigger_note: "久坐后",
    duration_minutes: 120,
    pain_type: "sharp",
    locations: [
      { location_code: "T4L", pain_level: 7 },
      { location_code: "T6", pain_level: 6 },
      { location_code: "L3", pain_level: 3 }
    ],
    medication: {
      medication_name: "布洛芬",
      dosage: "200mg",
      onset_time_minutes: 30,
      relief_score: 6
    }
  });
  const [cycle, setCycle] = useState<SupplementCycle>({
    start_date: "2024-04-18",
    end_date: "2024-04-24",
    supplements: [
      { name: "NAC", dosage: "600mg", frequency: "每日1次", time_of_day: "上午" },
      { name: "镁（甘氨酸镁）", dosage: "200mg", frequency: "每日2次", time_of_day: "早晚" },
      { name: "鱼油", dosage: "1000mg", frequency: "每日1次", time_of_day: "晚餐后" },
      { name: "维生素D3", dosage: "2000 IU", frequency: "每日1次", time_of_day: "上午" },
      { name: "维生素C", dosage: "500mg", frequency: "每日1次", time_of_day: "中午" },
      { name: "锌", dosage: "15mg", frequency: "每日1次", time_of_day: "晚餐后" },
      { name: "益生菌", dosage: "1包", frequency: "每日1次", time_of_day: "早上空腹" },
      { name: "B族", dosage: "1粒", frequency: "每日1次", time_of_day: "早餐后" },
      { name: "肌醇", dosage: "2g", frequency: "每日2次", time_of_day: "早晚" },
      { name: "辅酶Q10", dosage: "100mg", frequency: "每日1次", time_of_day: "上午" },
      { name: "钙", dosage: "500mg", frequency: "每日1次", time_of_day: "晚上" },
      { name: "铁", dosage: "按当前记录", frequency: "按需记录", time_of_day: "与医生记录一致" }
    ],
    notes: ""
  });
  const [ovarian, setOvarian] = useState<OvarianTracking>({
    measurement_date: today,
    cyst_length_mm: 42,
    cyst_width_mm: 36,
    cyst_height_mm: 28,
    endometrial_thickness_mm: 6.5,
    cycle_day: 12,
    same_hospital_device: true,
    measurement_method: "",
    notes: ""
  });

  useEffect(() => {
    const saved = window.localStorage.getItem("soft-body-log");
    if (saved) setSnapshot(JSON.parse(saved));
    const savedDaily = window.localStorage.getItem("soft-body-log-daily");
    if (savedDaily) setDaily(JSON.parse(savedDaily));
    const savedCycle = window.localStorage.getItem("soft-body-log-cycle");
    if (savedCycle) setCycle(JSON.parse(savedCycle));
    const savedOvarian = window.localStorage.getItem("soft-body-log-ovarian");
    if (savedOvarian) setOvarian(JSON.parse(savedOvarian));
  }, []);

  useEffect(() => {
    window.localStorage.setItem("soft-body-log", JSON.stringify(snapshot));
  }, [snapshot]);

  useEffect(() => {
    window.localStorage.setItem("soft-body-log-daily", JSON.stringify(daily));
  }, [daily]);

  useEffect(() => {
    window.localStorage.setItem("soft-body-log-cycle", JSON.stringify(cycle));
  }, [cycle]);

  useEffect(() => {
    window.localStorage.setItem("soft-body-log-ovarian", JSON.stringify(ovarian));
  }, [ovarian]);

  async function post<T>(path: string, payload: T) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  }

  return {
    snapshot,
    setSnapshot,
    daily,
    setDaily,
    pain,
    setPain,
    cycle,
    setCycle,
    ovarian,
    setOvarian,
    post
  };
}

function RotatingSubtitle({ fallback, quotes }: { fallback?: string; quotes?: string[] }) {
  const [index, setIndex] = useState(0);
  const text = quotes?.length ? quotes[index % quotes.length] : fallback;

  useEffect(() => {
    if (!quotes?.length) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % quotes.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [quotes]);

  if (!text) return null;

  return (
    <p key={text} className="mt-1 max-w-[300px] animate-[fadeIn_520ms_ease] text-sm leading-5 text-[#8D7B6B]">
      {text}
    </p>
  );
}

function PhoneShell({
  title,
  subtitle,
  subtitleQuotes,
  children
}: {
  title: string;
  subtitle?: string;
  subtitleQuotes?: string[];
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#F7F3ED] text-[#5E5046]">
      <div className="mx-auto min-h-screen max-w-[430px] bg-[radial-gradient(circle_at_50%_0%,#FFF7EC_0%,#F7F3ED_48%,#F1E4D4_100%)] px-5 pb-24 pt-4 shadow-[0_0_60px_rgba(124,111,100,0.14)]">
        <div className="mb-5 flex items-center justify-between text-xs font-semibold text-[#2E241D]">
          <span>9:41</span>
          <span>▴ ᯤ ▰</span>
        </div>
        <header className="mb-6 flex items-start justify-between">
            <div>
              <h1 className="text-[23px] font-bold tracking-normal text-[#2E241D]">{title}</h1>
              <RotatingSubtitle fallback={subtitle} quotes={subtitleQuotes} />
            </div>
          <span className="rounded-full bg-[#FFF8EF]/80 px-2 py-1 text-[#A87D57]">⌘</span>
        </header>
        {children}
        <BottomNav />
      </div>
    </main>
  );
}

function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-1/2 z-40 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-5 border-t border-[#E5D6C4] bg-[#FFF8EF]/95 px-3 pb-3 pt-2 shadow-[0_-10px_30px_rgba(124,111,100,0.08)]">
      {navItems.map((item) => (
        <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1 text-[11px] text-[#9A846F]">
          <span className="text-lg leading-none text-[#C98253]">{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function Card({ title, children, action }: { title?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="mb-4 rounded-[18px] border border-[#EFE0CD] bg-[#FFFDF8]/82 p-5 shadow-[0_16px_36px_rgba(145,105,72,0.10)] backdrop-blur">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold text-[#5E5046]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-[#8D7B6B]">{label}</span>
      <div className="mt-2">{children}</div>
    </label>
  );
}

function SliderRow({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  const numeric = Number.parseFloat(value);
  const percent = Math.max(12, Math.min(100, numeric * 10));
  return (
    <div className="grid grid-cols-[26px_58px_1fr_44px] items-center gap-3 py-3">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F3E6D7] text-xs">{icon}</span>
      <span className="text-sm font-semibold">{label}</span>
      <span className="h-1.5 rounded-full bg-[#F0E5D9]">
        <span className="block h-full rounded-full" style={{ width: `${percent}%`, background: color }} />
      </span>
      <span className="text-right text-sm font-bold text-[#4C4037]">{value}</span>
    </div>
  );
}

function InteractiveSliderRow({
  icon,
  label,
  value,
  color,
  max = 10,
  unit = "/10",
  onChange
}: {
  icon: string;
  label: string;
  value: number;
  color: string;
  max?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const percent = Math.max(8, Math.min(100, (value / max) * 100));
  return (
    <div className="grid grid-cols-[26px_58px_1fr_58px] items-center gap-3 py-3">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F3E6D7] text-xs">{icon}</span>
      <span className="text-sm font-semibold">{label}</span>
      <label className="relative h-7">
        <span className="absolute left-0 top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-[#F0E5D9]" />
        <span className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ width: `${percent}%`, background: color }} />
        <input
          aria-label={label}
          type="range"
          min="0"
          max={max}
          step={max === 24 ? 0.5 : 1}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="absolute inset-0 h-7 w-full cursor-pointer opacity-0"
        />
      </label>
      <span className="text-right text-sm font-bold text-[#4C4037]">{value}{unit}</span>
    </div>
  );
}

function PeriodSliderGroup({
  icon,
  label,
  values,
  color,
  max = 10,
  unit = "/10",
  onChange
}: {
  icon: string;
  label: string;
  values: Record<DayPeriod, number>;
  color: string;
  max?: number;
  unit?: string;
  onChange: (period: DayPeriod, value: number) => void;
}) {
  return (
    <div className="border-b border-[#EFE0CD]/80 py-3 last:border-b-0">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F3E6D7] text-xs">{icon}</span>
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {dayPeriods.map((period) => {
          const value = values[period.key];
          const percent = Math.max(8, Math.min(100, (value / max) * 100));
          return (
            <label key={period.key} className="morandi-panel rounded-2xl px-2 py-2">
              <span className="mb-1 block text-center text-[11px] font-bold text-[#8D7B6B]">{period.label}</span>
              <span className="relative block h-6">
                <span className="absolute left-0 top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-[#EADCCD]" />
                <span className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ width: `${percent}%`, background: color }} />
                <input
                  aria-label={`${label}${period.label}`}
                  type="range"
                  min="0"
                  max={max}
                  step={max === 24 ? 0.5 : 1}
                  value={value}
                  onChange={(event) => onChange(period.key, Number(event.target.value))}
                  className="absolute inset-0 h-6 w-full cursor-pointer opacity-0"
                />
              </span>
              <span className="block text-center text-xs font-bold text-[#4C4037]">{value}{unit}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function PeriodBleedingGroup({
  values,
  onChange
}: {
  values: Record<DayPeriod, number>;
  onChange: (period: DayPeriod, value: number) => void;
}) {
  return (
    <div className="border-b border-[#EFE0CD]/80 py-3">
      <div className="mb-2 text-sm font-semibold">出血</div>
      <div className="grid grid-cols-3 gap-2">
        {dayPeriods.map((period) => (
          <div key={period.key} className="morandi-panel rounded-2xl px-2 py-2">
            <p className="mb-2 text-center text-[11px] font-bold text-[#8D7B6B]">{period.label}</p>
            <div className="flex justify-center gap-1">
              {[0, 1, 2, 3].map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-label={`${period.label}出血${level}`}
                  onClick={() => onChange(period.key, level)}
                  className={values[period.key] >= level && level > 0 ? "h-4 w-4 rounded-full bg-[#D99067]" : "h-4 w-4 rounded-full bg-[#EFE0CD]"}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function sleepHoursFromTimes(startTime: string, wakeTime: string) {
  if (!startTime || !wakeTime) return 0;
  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [wakeHour, wakeMinute] = wakeTime.split(":").map(Number);
  if ([startHour, startMinute, wakeHour, wakeMinute].some((value) => Number.isNaN(value))) return 0;

  const start = startHour * 60 + startMinute;
  let wake = wakeHour * 60 + wakeMinute;
  if (wake <= start) wake += 24 * 60;

  return Number(((wake - start) / 60).toFixed(1));
}

function SleepTimeGroup({
  startTime,
  wakeTime,
  sleepHours,
  onChange
}: {
  startTime: string;
  wakeTime: string;
  sleepHours: number;
  onChange: (next: { sleep_start_time: string; wake_time: string; sleep_hours: number }) => void;
}) {
  function update(nextStart: string, nextWake: string) {
    onChange({
      sleep_start_time: nextStart,
      wake_time: nextWake,
      sleep_hours: sleepHoursFromTimes(nextStart, nextWake)
    });
  }

  return (
    <div className="border-b border-[#EFE0CD]/80 py-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F3E6D7] text-xs">☾</span>
        <span>睡眠</span>
        <span className="ml-auto text-xs font-bold text-[#8D7B6B]">{sleepHours} 小时</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="morandi-panel rounded-2xl px-3 py-3">
          <span className="mb-2 block text-xs font-bold text-[#8D7B6B]">入睡时间</span>
          <input
            type="time"
            value={startTime}
            onChange={(event) => update(event.target.value, wakeTime)}
            className="w-full bg-transparent text-base font-bold text-[#4C4037] outline-none"
          />
        </label>
        <label className="morandi-panel rounded-2xl px-3 py-3">
          <span className="mb-2 block text-xs font-bold text-[#8D7B6B]">起床时间</span>
          <input
            type="time"
            value={wakeTime}
            onChange={(event) => update(startTime, event.target.value)}
            className="w-full bg-transparent text-base font-bold text-[#4C4037] outline-none"
          />
        </label>
      </div>
    </div>
  );
}

function PeriodStressGroup({
  values,
  onChange
}: {
  values: Record<DayPeriod, boolean>;
  onChange: (period: DayPeriod, value: boolean) => void;
}) {
  return (
    <div className="py-3">
      <div className="mb-2 text-sm font-semibold">压力</div>
      <div className="grid grid-cols-3 gap-2">
        {dayPeriods.map((period) => (
          <button
            key={period.key}
            type="button"
            onClick={() => onChange(period.key, !values[period.key])}
            className={values[period.key] ? "rounded-2xl bg-[#DED0C6] px-2 py-3 text-xs font-bold text-[#7A665A]" : "rounded-2xl bg-[#DDE3D0] px-2 py-3 text-xs font-bold text-[#6F795D]"}
          >
            <span className="block">{period.label}</span>
            <span className="mt-1 block">{values[period.key] ? "有点大" : "平稳"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="morandi-chip rounded-full px-3 py-1 text-xs">{children}</span>;
}

function SoftInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="w-full rounded-xl border border-[#EFE0CD] bg-[#FFF8EF] px-3 py-3 text-sm outline-none focus:border-[#C98B5D]" />;
}

export function TodayPage() {
  const { setSnapshot, daily, setDaily, post } = useJournalState();
  const [saving, setSaving] = useState(false);
  const periods = dailyPeriodsFrom(daily);

  function updateNumberPeriod(key: keyof Omit<DailyPeriodValues, "stress">, period: DayPeriod, value: number) {
    const nextPeriods = {
      ...periods,
      [key]: { ...periods[key], [period]: value }
    };
    setDaily(dailyWithPeriods(daily, nextPeriods));
  }

  function updateStressPeriod(period: DayPeriod, value: boolean) {
    const nextPeriods = {
      ...periods,
      stress: { ...periods.stress, [period]: value }
    };
    setDaily(dailyWithPeriods(daily, nextPeriods));
  }

  async function saveDaily() {
    setSaving(true);
    const saved = await post<DailyLog>("/api/daily-logs", dailyWithPeriods(daily, periods));
    setSnapshot((current) => ({ ...current, dailyLogs: [saved, ...current.dailyLogs.filter((log) => log.log_date !== saved.log_date)] }));
    setSaving(false);
  }

  return (
    <PhoneShell title="今天 · 身体记录" subtitle="好好照顾自己的一天" subtitleQuotes={gentleQuotes}>
      <Card title="今日状态">
        <PeriodSliderGroup icon="☹" label="疼痛" values={periods.pain_level} color="#D99067" onChange={(period, value) => updateNumberPeriod("pain_level", period, value)} />
        <PeriodSliderGroup icon="☻" label="情绪" values={periods.mood} color="#D7B55F" onChange={(period, value) => updateNumberPeriod("mood", period, value)} />
        <PeriodSliderGroup icon="◔" label="焦虑" values={periods.anxiety} color="#9BA77D" onChange={(period, value) => updateNumberPeriod("anxiety", period, value)} />
        <SleepTimeGroup
          startTime={daily.sleep_start_time ?? "23:30"}
          wakeTime={daily.wake_time ?? "07:00"}
          sleepHours={daily.sleep_hours}
          onChange={(next) => setDaily({ ...daily, ...next })}
        />
        <PeriodBleedingGroup values={periods.bleeding_level} onChange={(period, value) => updateNumberPeriod("bleeding_level", period, value)} />
        <PeriodStressGroup values={periods.stress} onChange={updateStressPeriod} />
      </Card>
      <button type="button" className="morandi-primary mt-1 w-full rounded-full py-4 text-sm font-bold" onClick={saveDaily}>
        {saving ? "保存中..." : "记录今天"}
      </button>
    </PhoneShell>
  );
}

function LegacyTodayPage() {
  const { snapshot, setSnapshot, daily, setDaily, post } = useJournalState();
  const [saving, setSaving] = useState(false);
  const [showLogSheet, setShowLogSheet] = useState(false);
  const periods = dailyPeriodsFrom(daily);

  function updateNumberPeriod(key: keyof Omit<DailyPeriodValues, "stress">, period: DayPeriod, value: number) {
    const nextPeriods = {
      ...periods,
      [key]: { ...periods[key], [period]: value }
    };
    setDaily(dailyWithPeriods(daily, nextPeriods));
  }

  function updateStressPeriod(period: DayPeriod, value: boolean) {
    const nextPeriods = {
      ...periods,
      stress: { ...periods.stress, [period]: value }
    };
    setDaily(dailyWithPeriods(daily, nextPeriods));
  }

  async function saveDaily() {
    setSaving(true);
    const saved = await post<DailyLog>("/api/daily-logs", daily);
    setSnapshot((current) => ({ ...current, dailyLogs: [saved, ...current.dailyLogs.filter((log) => log.log_date !== saved.log_date)] }));
    setSaving(false);
  }

  return (
    <PhoneShell title="今天 · 身体记录" subtitle="好好照顾自己的一天 🌿">
      <Card title="今日状态">
        <InteractiveSliderRow icon="☹" label="疼痛" value={daily.pain_level} color="#D99067" onChange={(value) => setDaily({ ...daily, pain_level: value })} />
        <InteractiveSliderRow icon="☻" label="情绪" value={daily.mood} color="#D7B55F" onChange={(value) => setDaily({ ...daily, mood: value })} />
        <InteractiveSliderRow icon="◔" label="焦虑" value={daily.anxiety} color="#9BA77D" onChange={(value) => setDaily({ ...daily, anxiety: value })} />
        <div className="mt-2 border-t border-[#EFE0CD] pt-3">
          <InteractiveSliderRow icon="☾" label="睡眠" value={daily.sleep_hours} color="#C49A73" max={24} unit=" 小时" onChange={(value) => setDaily({ ...daily, sleep_hours: value })} />
          <div className="flex items-center justify-between py-3 text-sm">
            <span>出血</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-label={`出血 ${level}`}
                  onClick={() => setDaily({ ...daily, bleeding_level: level })}
                  className={daily.bleeding_level >= level && level > 0 ? "h-5 w-5 rounded-full bg-[#D99067]" : "h-5 w-5 rounded-full bg-[#EFE0CD]"}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between py-3 text-sm">
            <span>压力</span>
            <button
              type="button"
              onClick={() => setDaily({ ...daily, stress: !daily.stress })}
              className={daily.stress ? "rounded-full bg-[#E9D9C7] px-4 py-2 font-bold text-[#7C5C43]" : "rounded-full bg-[#EEF0DF] px-4 py-2 font-bold text-[#7D8A5F]"}
            >
              {daily.stress ? "有点大 ☁" : "平稳"}
            </button>
          </div>
        </div>
      </Card>
      <button type="button" className="morandi-primary mt-1 w-full rounded-full py-4 text-sm font-bold" onClick={saveDaily}>
        {saving ? "保存中..." : "记录今天"}
      </button>

      {showLogSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#5E5046]/24 px-4 pb-4">
          <div className="w-full max-w-[390px] rounded-[24px] border border-[#EFE0CD] bg-[#FFFDF8] p-5 shadow-[0_20px_60px_rgba(94,80,70,0.22)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#2E241D]">记录今天</h2>
              <button type="button" className="text-xl" onClick={() => setShowLogSheet(false)}>×</button>
            </div>
            <div className="space-y-4">
              {[
                ["疼痛", "pain_level"],
                ["情绪", "mood"],
                ["焦虑", "anxiety"],
                ["能量", "energy"]
              ].map(([label, key]) => (
                <Field key={key} label={`${label}（0-10）`}>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={daily[key as keyof DailyLog] as number}
                    onChange={(event) => setDaily({ ...daily, [key]: Number(event.target.value) })}
                    className="w-full accent-[#D28B5B]"
                  />
                  <p className="text-right text-sm font-bold">{daily[key as keyof DailyLog] as number}/10</p>
                </Field>
              ))}
              <Field label="睡眠小时数">
                <SoftInput type="number" min="0" max="24" step="0.5" value={daily.sleep_hours} onChange={(event) => setDaily({ ...daily, sleep_hours: Number(event.target.value) })} />
              </Field>
              <Field label="出血（0-3）">
                <SoftInput type="number" min="0" max="3" value={daily.bleeding_level} onChange={(event) => setDaily({ ...daily, bleeding_level: Number(event.target.value) })} />
              </Field>
              <label className="flex items-center justify-between rounded-xl bg-[#F7F0E8] px-3 py-3 text-sm font-bold">
                压力
                <input type="checkbox" checked={daily.stress} onChange={(event) => setDaily({ ...daily, stress: event.target.checked })} />
              </label>
            </div>
            <button
              type="button"
              className="morandi-primary mt-5 w-full rounded-full py-4 text-sm font-bold"
              onClick={async () => {
                await saveDaily();
                setShowLogSheet(false);
              }}
            >
              {saving ? "保存中..." : "保存今天"}
            </button>
          </div>
        </div>
      )}
    </PhoneShell>
  );
}

export function PainPage() {
  const { snapshot, setSnapshot, pain, setPain, post } = useJournalState();
  const [showModal, setShowModal] = useState(false);
  const [usedMedication, setUsedMedication] = useState(false);
  const [saving, setSaving] = useState(false);

  async function savePain() {
    setSaving(true);
    const payload = {
      ...pain,
      start_time: pain.start_time || nowLocal(),
      trigger_time: pain.trigger_time || undefined,
      trigger_note: pain.trigger_note?.trim() || undefined,
      locations: normalizeLocations(pain.locations),
      medication: usedMedication ? pain.medication : undefined
    };
    const saved = await post<PainEvent>("/api/pain-events", payload);
    setSnapshot((current) => ({ ...current, painEvents: [saved, ...current.painEvents] }));
    setShowModal(false);
    setUsedMedication(false);
    setSaving(false);
  }

  return (
    <PhoneShell title="疼痛记录">
      <div className="mb-5 grid grid-cols-2 rounded-2xl bg-[#FFF8EF] p-1 text-sm">
        <span className="rounded-xl bg-[#F4E5D4] py-3 text-center font-semibold">选择部位</span>
        <span className="py-3 text-center text-[#9A846F]">记录发作</span>
      </div>
      <p className="mb-4 text-center text-sm text-[#9A846F]">点击身体部位选择疼痛区域（可多选）</p>
      <BodyMapSelector selected={locationCodes(normalizeLocations(pain.locations))} onChange={(locations) => setPain({ ...pain, locations: syncLocations(normalizeLocations(pain.locations), locations) })} />
      <button type="button" className="morandi-sage mt-5 w-full rounded-full py-4 text-sm font-bold" onClick={() => setShowModal(true)}>
        + 记录疼痛发作
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5E5046]/24 px-5">
          <div className="max-h-[92vh] w-full max-w-[390px] overflow-auto rounded-[22px] border border-[#EFE0CD] bg-[#FFFDF8] p-5 shadow-[0_20px_60px_rgba(94,80,70,0.22)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#2E241D]">记录疼痛发作</h2>
              <button type="button" className="text-xl" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="space-y-4">
              <Field label="发作时间">
                <SoftInput type="datetime-local" value={pain.start_time} onChange={(event) => setPain({ ...pain, start_time: event.target.value })} />
              </Field>
              <Field label="触发点时间">
                <SoftInput type="datetime-local" value={pain.trigger_time ?? ""} onChange={(event) => setPain({ ...pain, trigger_time: event.target.value })} />
              </Field>
              <Field label="触发点备注">
                <SoftInput placeholder="例如：久坐后、运动后、吃饭后、压力后" value={pain.trigger_note ?? ""} onChange={(event) => setPain({ ...pain, trigger_note: event.target.value })} />
              </Field>
              <Field label="疼痛类型">
                <div className="grid grid-cols-4 gap-2">
                  {(["sharp", "dull", "cramp", "radiating"] as PainType[]).map((type) => (
                    <button key={type} type="button" onClick={() => setPain({ ...pain, pain_type: type })} className={pain.pain_type === type ? "morandi-blue rounded-xl py-2 text-xs" : "morandi-muted rounded-xl py-2 text-xs"}>
                      {painTypeText[type]}
                    </button>
                  ))}
                </div>
              </Field>
              <div>
                <p className="text-xs font-semibold text-[#8D7B6B]">疼痛部位与独立强度</p>
                <div className="mt-2 space-y-3">
                  {normalizeLocations(pain.locations).length === 0 && <p className="text-sm text-[#9A846F]">请先在娃娃图上选择疼痛部位</p>}
                  {normalizeLocations(pain.locations).map((location) => (
                    <div key={location.location_code} className="rounded-2xl bg-[#F7F0E8] p-3">
                      <div className="mb-2 flex items-center justify-between text-sm font-bold">
                        <span>{zoneLabel(location.location_code)}</span>
                        <span>{location.pain_level}/10</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={location.pain_level}
                        onChange={(event) => {
                          const nextLevel = Number(event.target.value);
                          setPain({
                            ...pain,
                            locations: normalizeLocations(pain.locations).map((item) =>
                              item.location_code === location.location_code ? { ...item, pain_level: nextLevel } : item
                            )
                          });
                        }}
                        className="w-full accent-[#D28B5B]"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <Field label="持续时间（分钟）">
                <SoftInput type="number" min="0" value={pain.duration_minutes} onChange={(event) => setPain({ ...pain, duration_minutes: Number(event.target.value) })} />
              </Field>
              <Field label="是否用药">
                <div className="flex gap-3 text-sm">
                  <button type="button" onClick={() => setUsedMedication(true)} className={usedMedication ? "morandi-sage rounded-full px-4 py-2 font-bold" : "rounded-full px-4 py-2"}>是</button>
                  <button type="button" onClick={() => setUsedMedication(false)} className={!usedMedication ? "morandi-blue rounded-full px-4 py-2 font-bold" : "rounded-full px-4 py-2"}>否</button>
                </div>
              </Field>
              {usedMedication && (
                <div className="grid gap-3">
                  <SoftInput placeholder="药物名称" value={pain.medication?.medication_name ?? ""} onChange={(event) => setPain({ ...pain, medication: { ...pain.medication!, medication_name: event.target.value } })} />
                  <SoftInput placeholder="剂量" value={pain.medication?.dosage ?? ""} onChange={(event) => setPain({ ...pain, medication: { ...pain.medication!, dosage: event.target.value } })} />
                  <Field label="缓解程度">
                    <input type="range" min="0" max="10" value={pain.medication?.relief_score ?? 0} onChange={(event) => setPain({ ...pain, medication: { ...pain.medication!, relief_score: Number(event.target.value) } })} className="w-full accent-[#D28B5B]" />
                  </Field>
                </div>
              )}
            </div>
            <button type="button" className="morandi-primary mt-5 w-full rounded-full py-4 text-sm font-bold" disabled={normalizeLocations(pain.locations).length === 0} onClick={savePain}>
              {saving ? "保存中..." : "保存记录"}
            </button>
          </div>
        </div>
      )}
    </PhoneShell>
  );
}

export function TimelinePage() {
  const { snapshot, setSnapshot } = useJournalState();
  const [hiddenDemoIds, setHiddenDemoIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("2024-04-20");
  const demoEvents: PainEvent[] = [
    { id: "demo-1", start_time: "2024-04-20T19:20", trigger_time: "2024-04-20T17:40", trigger_note: "久坐后", duration_minutes: 120, pain_type: "sharp" as PainType, locations: [{ location_code: "T4L", pain_level: 7 }, { location_code: "T6", pain_level: 6 }, { location_code: "L3", pain_level: 3 }], medication: { medication_name: "布洛芬", dosage: "200mg", onset_time_minutes: 30, relief_score: 6 } },
    { id: "demo-2", start_time: "2024-04-20T14:10", trigger_time: "2024-04-20T13:30", trigger_note: "午后疲劳", duration_minutes: 60, pain_type: "dull" as PainType, locations: [{ location_code: "T5", pain_level: 4 }], medication: undefined },
    { id: "demo-3", start_time: "2024-04-20T09:30", trigger_time: "2024-04-20T09:00", trigger_note: "起床后", duration_minutes: 30, pain_type: "dull" as PainType, locations: [{ location_code: "U1", pain_level: 2 }], medication: undefined }
  ];
  const allEvents = snapshot.painEvents.length
    ? snapshot.painEvents
    : demoEvents.filter((event) => !hiddenDemoIds.includes(event.id ?? ""));
  const weekStart = useMemo(() => mondayOf(new Date(`${selectedDate}T12:00:00`)), [selectedDate]);
  const weekDays = useMemo(() => ["一", "二", "三", "四", "五", "六", "日"].map((day, index) => {
    const date = addDays(weekStart, index);
    return { day, date, key: dateKey(date) };
  }), [weekStart]);
  const events = allEvents.filter((event) => event.start_time.slice(0, 10) === selectedDate);
  const selectedDateText = new Date(`${selectedDate}T12:00:00`).toLocaleDateString("zh-CN", { month: "long", day: "numeric" });

  useEffect(() => {
    if (snapshot.painEvents.length > 0) {
      setSelectedDate(snapshot.painEvents[0].start_time.slice(0, 10));
    }
  }, [snapshot.painEvents]);

  async function deletePainEvent(event: PainEvent) {
    if (!event.id) return;
    setSnapshot((current) => ({ ...current, painEvents: current.painEvents.filter((item) => item.id !== event.id) }));
    if (event.id.startsWith("demo-")) {
      setHiddenDemoIds((current) => [...current, event.id!]);
      return;
    }

    await fetch(`/api/pain-events?id=${encodeURIComponent(event.id)}`, { method: "DELETE" });
  }

  return (
    <PhoneShell title="疼痛时间轴">
      <div className="mb-5 grid grid-cols-7 text-center text-sm text-[#9A846F]">
        {weekDays.map(({ day, date, key }) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedDate(key)}
            className={key === selectedDate ? "morandi-rose rounded-full py-2" : "rounded-full py-2 transition hover:bg-[#E8DCCF]"}
          >
            {day}<br /><span className="text-xs">{date.getDate()}</span>
          </button>
        ))}
      </div>
      <h2 className="mb-4 text-base font-bold">{selectedDateText}</h2>
      <div className="relative space-y-4 border-l border-dashed border-[#D9B08A] pl-5">
        {events.length === 0 && (
          <div className="rounded-[18px] bg-[#FFFDF8]/86 p-4 text-sm text-[#8D7B6B] shadow-[0_12px_30px_rgba(145,105,72,0.10)]">
            这一天还没有疼痛发作记录。
          </div>
        )}
        {events.map((event) => (
          <div key={event.id ?? event.start_time} className="relative rounded-[18px] bg-[#FFFDF8]/86 p-4 shadow-[0_12px_30px_rgba(145,105,72,0.10)]">
            <span className="absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-[#D28B5B] bg-[#FFFDF8]" />
            <div className="mb-2 flex items-center gap-2">
              <span className="font-bold">{new Date(event.start_time).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
              <Tag>{normalizeLocations(event.locations, "pain_level" in event ? Number(event.pain_level) : 3).length} 个部位</Tag>
              <button
                type="button"
                onClick={() => deletePainEvent(event)}
                className="morandi-muted ml-auto rounded-full px-3 py-1 text-xs font-bold"
              >
                删除
              </button>
            </div>
            <p className="mb-2 text-sm">{painTypeText[event.pain_type]} · 持续 {event.duration_minutes} 分钟</p>
            {(event.trigger_time || event.trigger_note) && (
              <p className="mb-2 rounded-xl bg-[#F4E5D4] px-3 py-2 text-xs text-[#8B6E52]">
                触发点：{event.trigger_time ? new Date(event.trigger_time).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "未记录"}
                {event.trigger_note ? ` · ${event.trigger_note}` : ""}
              </p>
            )}
            <div className="mb-3 flex flex-wrap gap-2">
              {normalizeLocations(event.locations, "pain_level" in event ? Number(event.pain_level) : 3).map((location) => (
                <Tag key={location.location_code}>{zoneLabel(location.location_code)} {location.pain_level}/10</Tag>
              ))}
            </div>
            <p className="text-sm font-semibold">{event.medication?.medication_name ? `${event.medication.medication_name} ${event.medication.dosage} · 缓解 ${event.medication.relief_score}/10` : "无用药"}</p>
          </div>
        ))}
      </div>
      <Link href="/pain" className="morandi-primary mt-5 block rounded-full py-4 text-center text-sm font-bold">+ 记录发作</Link>
    </PhoneShell>
  );
}

function SupplementEditInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="w-full rounded-xl border border-[#EFE0CD] bg-[#FFF8EF] px-3 py-2 text-sm outline-none focus:border-[#C98B5D]" />;
}

export function SupplementCyclePage() {
  const { cycle, setCycle } = useJournalState();
  const [newItem, setNewItem] = useState<SupplementItem>({ name: "", dosage: "", frequency: "", time_of_day: "" });
  const [taken, setTaken] = useState<Record<number, boolean>>(() => Object.fromEntries(cycle.supplements.map((_, index) => [index, index < 9])));
  const completedCount = cycle.supplements.filter((_, index) => taken[index]).length;

  function updateSupplement(index: number, field: keyof SupplementItem, value: string) {
    setCycle({
      ...cycle,
      supplements: cycle.supplements.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item))
    });
  }

  function removeSupplement(index: number) {
    setCycle({
      ...cycle,
      supplements: cycle.supplements.filter((_, itemIndex) => itemIndex !== index)
    });
    setTaken((current) => {
      const next: Record<number, boolean> = {};
      cycle.supplements.forEach((_, itemIndex) => {
        if (itemIndex < index) next[itemIndex] = current[itemIndex] ?? false;
        if (itemIndex > index) next[itemIndex - 1] = current[itemIndex] ?? false;
      });
      return next;
    });
  }

  function addSupplement() {
    if (!newItem.name.trim()) return;
    setCycle({
      ...cycle,
      supplements: [
        ...cycle.supplements,
        {
          name: newItem.name.trim(),
          dosage: newItem.dosage.trim() || "未填写",
          frequency: newItem.frequency.trim() || "未填写",
          time_of_day: newItem.time_of_day.trim() || "未填写"
        }
      ]
    });
    setNewItem({ name: "", dosage: "", frequency: "", time_of_day: "" });
  }

  return (
    <PhoneShell title="补剂周期">
      <Card title="当前周期" action={<span className="text-xs text-[#C98253]">{cycle.supplements.length} 种补剂</span>}>
        <p className="mb-4 text-lg font-bold">4月18日 - 4月24日</p>
        <div className="mb-5 grid grid-cols-7 gap-1 rounded-2xl bg-[#E2C79F] p-2 shadow-inner">
          {["一", "二", "三", "四", "五", "六", "日"].map((day) => (
            <div key={day} className="rounded-lg bg-[#F8E9CF] p-2 text-center text-xs text-[#7B5B3D] shadow-sm">
              <p className="mb-2 font-bold">{day}</p>
              <div className="mx-auto grid h-8 w-8 place-items-center rounded bg-[#CFA777]/45 text-[10px]">{cycle.supplements.length}</div>
            </div>
          ))}
        </div>
        <h3 className="mb-3 text-sm font-bold">补剂清单</h3>
        <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
          {cycle.supplements.map((item, index) => (
            <div key={`${item.name}-${index}`} className="morandi-panel rounded-2xl p-3">
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTaken((current) => ({ ...current, [index]: !current[index] }))}
                  className={taken[index] ? "morandi-sage grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs" : "grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#B8AA99] text-xs text-[#8B6E52]"}
                  aria-label={`${item.name} 今日服用`}
                >
                  ✓
                </button>
                <button type="button" onClick={() => removeSupplement(index)} className="morandi-muted rounded-full px-3 py-1 text-xs font-bold">
                  删除
                </button>
              </div>
              <div className="grid gap-2">
                <SupplementEditInput aria-label="补剂名称" value={item.name} onChange={(event) => updateSupplement(index, "name", event.target.value)} />
                <div className="grid grid-cols-3 gap-2">
                  <SupplementEditInput aria-label="剂量" value={item.dosage} onChange={(event) => updateSupplement(index, "dosage", event.target.value)} />
                  <SupplementEditInput aria-label="每日频率" value={item.frequency} onChange={(event) => updateSupplement(index, "frequency", event.target.value)} />
                  <SupplementEditInput aria-label="时间段" value={item.time_of_day} onChange={(event) => updateSupplement(index, "time_of_day", event.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div className="flex items-center justify-between">
          <span className="font-bold">今日是否已服用</span>
          <span className="rounded-full bg-[#DDE3D0] px-4 py-2 text-sm font-bold text-[#6F795D]">✓ {completedCount}/{cycle.supplements.length}</span>
        </div>
      </Card>
      <Card title="添加补剂">
        <div className="grid gap-3">
          <SoftInput placeholder="名称" value={newItem.name} onChange={(event) => setNewItem({ ...newItem, name: event.target.value })} />
          <SoftInput placeholder="剂量" value={newItem.dosage} onChange={(event) => setNewItem({ ...newItem, dosage: event.target.value })} />
          <SoftInput placeholder="每日频率" value={newItem.frequency} onChange={(event) => setNewItem({ ...newItem, frequency: event.target.value })} />
          <SoftInput placeholder="时间段（早 / 中 / 晚）" value={newItem.time_of_day} onChange={(event) => setNewItem({ ...newItem, time_of_day: event.target.value })} />
        </div>
      </Card>
      <button type="button" className="morandi-blue w-full rounded-full py-4 text-sm font-bold" onClick={addSupplement}>记录补剂调整</button>
    </PhoneShell>
  );
}

function LegacySupplementCyclePage() {
  const { cycle, setCycle } = useJournalState();
  const [newItem, setNewItem] = useState({ name: "", dosage: "", frequency: "", time_of_day: "" });
  const completedCount = Math.min(9, cycle.supplements.length);

  function addSupplement() {
    if (!newItem.name.trim()) return;
    setCycle({
      ...cycle,
      supplements: [
        ...cycle.supplements,
        {
          name: newItem.name.trim(),
          dosage: newItem.dosage.trim() || "未填写",
          frequency: newItem.frequency.trim() || "未填写",
          time_of_day: newItem.time_of_day.trim() || "未填写"
        }
      ]
    });
    setNewItem({ name: "", dosage: "", frequency: "", time_of_day: "" });
  }

  return (
    <PhoneShell title="补剂周期">
      <Card title="当前周期" action={<span className="text-xs text-[#C98253]">{cycle.supplements.length} 种补剂</span>}>
        <p className="mb-4 text-lg font-bold">4月18日 - 4月24日</p>
        <div className="mb-5 grid grid-cols-7 gap-1 rounded-2xl bg-[#E2C79F] p-2 shadow-inner">
          {["一", "二", "三", "四", "五", "六", "日"].map((day, index) => (
            <div key={day} className="rounded-lg bg-[#F8E9CF] p-2 text-center text-xs text-[#7B5B3D] shadow-sm">
              <p className="mb-2 font-bold">{day}</p>
              <div className="mx-auto grid h-8 w-8 place-items-center rounded bg-[#CFA777]/45 text-[10px]">{cycle.supplements.length}</div>
            </div>
          ))}
        </div>
        <h3 className="mb-3 text-sm font-bold">补剂清单</h3>
        <div className="max-h-[430px] space-y-4 overflow-y-auto pr-1">
          {cycle.supplements.map((item, index) => (
            <div key={item.name} className="flex items-center justify-between">
              <div>
                <p className="font-bold">{item.name}</p>
                <p className="text-xs text-[#9A846F]">{item.dosage} · {item.frequency} · {item.time_of_day}</p>
              </div>
              <span className={index < completedCount ? "morandi-sage grid h-6 w-6 place-items-center rounded-full text-xs" : "grid h-6 w-6 place-items-center rounded-full border border-[#B8AA99] text-xs"}>{index < completedCount ? "✓" : ""}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div className="flex items-center justify-between">
          <span className="font-bold">今日是否已服用</span>
          <span className="rounded-full bg-[#DDE3D0] px-4 py-2 text-sm font-bold text-[#6F795D]">✓ {completedCount}/{cycle.supplements.length}</span>
        </div>
      </Card>
      <Card title="添加补剂">
        <div className="grid gap-3">
          <SoftInput placeholder="名称" value={newItem.name} onChange={(event) => setNewItem({ ...newItem, name: event.target.value })} />
          <SoftInput placeholder="剂量" value={newItem.dosage} onChange={(event) => setNewItem({ ...newItem, dosage: event.target.value })} />
          <SoftInput placeholder="每日频率" value={newItem.frequency} onChange={(event) => setNewItem({ ...newItem, frequency: event.target.value })} />
          <SoftInput placeholder="时间段（早/中/晚）" value={newItem.time_of_day} onChange={(event) => setNewItem({ ...newItem, time_of_day: event.target.value })} />
        </div>
      </Card>
      <button type="button" className="morandi-blue w-full rounded-full py-4 text-sm font-bold" onClick={addSupplement}>记录补剂调整</button>
    </PhoneShell>
  );
}

export function OvarianTrackingPage() {
  const { snapshot, daily, cycle, ovarian, setOvarian } = useJournalState();
  const [weeklyBullets, setWeeklyBullets] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [archiveJson, setArchiveJson] = useState("");
  const [archiveMessage, setArchiveMessage] = useState("");
  const cystVolume = useMemo(
    () => Number(((ovarian.cyst_length_mm * ovarian.cyst_width_mm * ovarian.cyst_height_mm * 0.523) / 1000).toFixed(1)),
    [ovarian]
  );
  const cystSizeCm = `${(ovarian.cyst_length_mm / 10).toFixed(1)} × ${(ovarian.cyst_width_mm / 10).toFixed(1)} × ${(ovarian.cyst_height_mm / 10).toFixed(1)} cm`;
  const weeklySnapshot: AppSnapshot = {
    dailyLogs: [dailyWithPeriods(daily, dailyPeriodsFrom(daily)), ...snapshot.dailyLogs.filter((log) => log.log_date !== daily.log_date)],
    painEvents: snapshot.painEvents,
    supplementCycles: [{ ...cycle }, ...snapshot.supplementCycles.filter((item) => item.start_date !== cycle.start_date)],
    ovarianTracking: [{ ...ovarian, cyst_volume_ml: cystVolume }, ...snapshot.ovarianTracking.filter((item) => item.measurement_date !== ovarian.measurement_date)]
  };

  function exportFullArchive() {
    const archive = {
      meta: {
        app: "软体身体记录系统",
        export_type: "complete_archive",
        exported_at: new Date().toISOString(),
        version: 1,
        note: "私人记录数据导出；用于回溯、备份和趋势分析，不用于诊断。"
      },
      counts: {
        daily_logs: weeklySnapshot.dailyLogs.length,
        pain_events: weeklySnapshot.painEvents.length,
        supplement_cycles: weeklySnapshot.supplementCycles.length,
        ovarian_tracking: weeklySnapshot.ovarianTracking.length
      },
      current_editing_state: {
        today_daily_log: dailyWithPeriods(daily, dailyPeriodsFrom(daily)),
        supplement_cycle: cycle,
        ovarian_tracking: { ...ovarian, cyst_volume_ml: cystVolume }
      },
      records: weeklySnapshot,
      raw_browser_storage: {
        "soft-body-log": window.localStorage.getItem("soft-body-log"),
        "soft-body-log-daily": window.localStorage.getItem("soft-body-log-daily"),
        "soft-body-log-cycle": window.localStorage.getItem("soft-body-log-cycle"),
        "soft-body-log-ovarian": window.localStorage.getItem("soft-body-log-ovarian")
      }
    };
    const json = JSON.stringify(archive, null, 2);
    setArchiveJson(json);
    setArchiveMessage("完整档案已生成。如果没有看到下载，请使用下方复制。");
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `soft-body-log-complete-archive-${today}.json`;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyFullArchive() {
    if (!archiveJson) return;
    await navigator.clipboard.writeText(archiveJson);
    setArchiveMessage("完整档案 JSON 已复制。");
  }

  async function generateWeeklyReport() {
    setAnalyzing(true);
    const response = await fetch("/api/weekly-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(weeklySnapshot)
    });
    const data = (await response.json()) as { bullets?: string[] };
    setWeeklyBullets(data.bullets ?? []);
    setAnalyzing(false);
  }

  return (
    <PhoneShell title="巧囊记录">
      <Card>
        <Field label="记录日期">
          <SoftInput type="date" value={ovarian.measurement_date} onChange={(event) => setOvarian({ ...ovarian, measurement_date: event.target.value })} />
        </Field>
      </Card>
      <Card title="巧囊体积（估算）">
        <div className="space-y-3">
          <div className="flex justify-between"><span>体积</span><strong>{cystVolume} ml</strong></div>
          <div className="flex justify-between"><span>大小（长×宽×高）</span><strong>{cystSizeCm}</strong></div>
          <div className="flex justify-between"><span>内膜厚度</span><strong>{ovarian.endometrial_thickness_mm} mm</strong></div>
        </div>
      </Card>
      <Card title="录入尺寸">
        <div className="grid grid-cols-3 gap-3">
          <Field label="长 mm"><SoftInput type="number" value={ovarian.cyst_length_mm} onChange={(event) => setOvarian({ ...ovarian, cyst_length_mm: Number(event.target.value) })} /></Field>
          <Field label="宽 mm"><SoftInput type="number" value={ovarian.cyst_width_mm} onChange={(event) => setOvarian({ ...ovarian, cyst_width_mm: Number(event.target.value) })} /></Field>
          <Field label="高 mm"><SoftInput type="number" value={ovarian.cyst_height_mm} onChange={(event) => setOvarian({ ...ovarian, cyst_height_mm: Number(event.target.value) })} /></Field>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="内膜厚度 mm"><SoftInput type="number" value={ovarian.endometrial_thickness_mm} onChange={(event) => setOvarian({ ...ovarian, endometrial_thickness_mm: Number(event.target.value) })} /></Field>
          <Field label="周期天数"><SoftInput type="number" value={ovarian.cycle_day} onChange={(event) => setOvarian({ ...ovarian, cycle_day: Number(event.target.value) })} /></Field>
        </div>
      </Card>
      <Card title="变化趋势">
        <svg viewBox="0 0 320 150" className="h-40 w-full">
          <polyline points="20,35 90,55 160,75 230,92 300,108" fill="none" stroke="#C49A67" strokeWidth="3" />
          {[["20", "35", "22.1"], ["90", "55", "19.8"], ["160", "75", "18.4"], ["230", "92", "17.2"], ["300", "108", "16.5"]].map(([x, y, value]) => (
            <g key={x}>
              <circle cx={x} cy={y} r="5" fill="#C49A67" />
              <text x={x} y={Number(y) - 12} textAnchor="middle" fontSize="11" fill="#8D7B6B">{value}</text>
            </g>
          ))}
          <text x="20" y="140" fontSize="10" fill="#9A846F">03/20</text>
          <text x="85" y="140" fontSize="10" fill="#9A846F">03/30</text>
          <text x="155" y="140" fontSize="10" fill="#9A846F">04/10</text>
          <text x="225" y="140" fontSize="10" fill="#9A846F">04/20</text>
          <text x="290" y="140" fontSize="10" fill="#9A846F">04/30</text>
        </svg>
        <p className="rounded-xl bg-[#F4E5D4] p-3 text-xs leading-5 text-[#7B6656]">请保持在同一医院、同一设备下复查，方便观察趋势。</p>
      </Card>
      <Card title="数据备份与周报">
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="morandi-blue rounded-full py-3 text-sm font-bold" onClick={exportFullArchive}>
            导出完整档案
          </button>
          <button type="button" className="morandi-primary rounded-full py-3 text-sm font-bold" onClick={generateWeeklyReport}>
            {analyzing ? "分析中..." : "生成AI周报"}
          </button>
        </div>
        <p className="mt-3 text-xs leading-5 text-[#8D7B6B]">
          导出文件包含当前编辑状态、历史记录、疼痛发作详情、补剂周期、巧囊记录和原始浏览器备份。AI周报只做趋势观察，不包含诊断、治疗建议或用药建议。
        </p>
        {archiveMessage && (
          <div className="morandi-panel mt-4 rounded-2xl p-4 text-sm leading-6 text-[#5E5046]">
            <p>{archiveMessage}</p>
            {archiveJson && (
              <>
                <button type="button" className="morandi-muted mt-3 rounded-full px-4 py-2 text-xs font-bold" onClick={copyFullArchive}>
                  复制档案JSON
                </button>
                <textarea
                  readOnly
                  value={archiveJson}
                  className="mt-3 h-28 w-full rounded-2xl border border-[#EFE0CD] bg-[#FFFDF8] p-3 text-xs leading-5 text-[#7C6F64] outline-none"
                />
              </>
            )}
          </div>
        )}
        {weeklyBullets.length > 0 && (
          <div className="morandi-panel mt-4 space-y-2 rounded-2xl p-4 text-sm leading-6 text-[#5E5046]">
            {weeklyBullets.map((bullet) => (
              <p key={bullet}>· {bullet}</p>
            ))}
          </div>
        )}
      </Card>
    </PhoneShell>
  );
}
