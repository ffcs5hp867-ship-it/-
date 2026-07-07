"use client";

import { zoneLabel } from "@/lib/bodyZones";

type Props = {
  selected: string[];
  onChange: (zones: string[]) => void;
};

type HitArea = {
  code: string;
  x: number;
  y: number;
  w: number;
  h: number;
  shape?: "pill" | "circle";
};

const hitAreas: HitArea[] = [
  { code: "D2", x: 16, y: 3, w: 68, h: 92, shape: "pill" },
  { code: "H1", x: 36, y: 3, w: 28, h: 15, shape: "circle" },
  { code: "H2", x: 33, y: 11, w: 34, h: 6, shape: "pill" },
  { code: "H3", x: 39, y: 4, w: 22, h: 7, shape: "pill" },
  { code: "H4", x: 42, y: 23, w: 16, h: 5, shape: "pill" },
  { code: "U1", x: 28, y: 28, w: 17, h: 7, shape: "pill" },
  { code: "U1", x: 55, y: 28, w: 17, h: 7, shape: "pill" },
  { code: "U2", x: 20, y: 34, w: 13, h: 18, shape: "pill" },
  { code: "U2", x: 67, y: 34, w: 13, h: 18, shape: "pill" },
  { code: "U3", x: 15, y: 50, w: 13, h: 6, shape: "pill" },
  { code: "U3", x: 72, y: 50, w: 13, h: 6, shape: "pill" },
  { code: "U4", x: 11, y: 54, w: 16, h: 7, shape: "pill" },
  { code: "U4", x: 73, y: 54, w: 16, h: 7, shape: "pill" },
  { code: "T1", x: 36, y: 32, w: 28, h: 8, shape: "pill" },
  { code: "T2", x: 37, y: 40, w: 26, h: 7, shape: "pill" },
  { code: "T3", x: 37, y: 45, w: 26, h: 7, shape: "pill" },
  { code: "T4L", x: 36, y: 52, w: 14, h: 8, shape: "pill" },
  { code: "T4R", x: 50, y: 52, w: 14, h: 8, shape: "pill" },
  { code: "T5", x: 36, y: 56, w: 28, h: 7, shape: "pill" },
  { code: "T6", x: 39, y: 60, w: 22, h: 7, shape: "pill" },
  { code: "D1", x: 38, y: 58, w: 24, h: 10, shape: "pill" },
  { code: "L1", x: 32, y: 61, w: 36, h: 8, shape: "pill" },
  { code: "L2", x: 34, y: 68, w: 12, h: 14, shape: "pill" },
  { code: "L2", x: 54, y: 68, w: 12, h: 14, shape: "pill" },
  { code: "L3", x: 33, y: 80, w: 13, h: 6, shape: "circle" },
  { code: "L3", x: 54, y: 80, w: 13, h: 6, shape: "circle" },
  { code: "L4", x: 34, y: 87, w: 12, h: 10, shape: "pill" },
  { code: "L4", x: 54, y: 87, w: 12, h: 10, shape: "pill" },
  { code: "L5", x: 31, y: 97, w: 16, h: 5, shape: "pill" },
  { code: "L5", x: 53, y: 97, w: 16, h: 5, shape: "pill" },
  { code: "L6", x: 26, y: 101, w: 21, h: 5, shape: "pill" },
  { code: "L6", x: 53, y: 101, w: 21, h: 5, shape: "pill" },
  { code: "D3", x: 30, y: 95, w: 40, h: 7, shape: "pill" }
];

export function BodyMapSelector({ selected, onChange }: Props) {
  const toggle = (code: string) => {
    onChange(selected.includes(code) ? selected.filter((item) => item !== code) : [...selected, code]);
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto h-[560px] w-full max-w-[390px] overflow-hidden rounded-[28px] bg-[#FFFDF8]/42">
        <div className="absolute left-1/2 top-0 h-full w-[310px] -translate-x-1/2">
          <img
            src="/images/waldorf-doll-cropped.png"
            alt="华德福风格疼痛部位娃娃图"
            className="h-full w-full object-contain drop-shadow-[0_18px_22px_rgba(133,93,64,0.16)]"
            draggable={false}
          />

          {hitAreas.map((area, index) => {
            const active = selected.includes(area.code);
            const wholeBody = area.code === "D2";
            return (
              <button
                key={`${area.code}-${index}`}
                type="button"
                aria-label={`${area.code} ${zoneLabel(area.code)}`}
                aria-pressed={active}
                title={`${area.code} ${zoneLabel(area.code)}`}
                onClick={() => toggle(area.code)}
                className={[
                  "absolute border transition",
                  area.shape === "circle" ? "rounded-full" : "rounded-[999px]",
                  active ? "border-[#A87868] bg-[#C7A29A]/34 shadow-[0_0_0_3px_rgba(167,135,121,0.14)]" : "border-transparent bg-transparent hover:bg-[#AAB7BF]/18",
                  wholeBody ? "opacity-0 hover:opacity-10" : ""
                ].join(" ")}
                style={{
                  left: `${area.x}%`,
                  top: `${area.y}%`,
                  width: `${area.w}%`,
                  height: `${area.h}%`,
                  zIndex: wholeBody ? 1 : 2
                }}
              />
            );
          })}
        </div>
      </div>

      <div className="rounded-[18px] bg-[#FFFDF8]/80 p-4 shadow-[0_10px_24px_rgba(145,105,72,0.08)]">
        <p className="mb-3 text-sm font-bold">已选部位</p>
        <div className="flex flex-wrap gap-2">
          {selected.length === 0 ? (
            <span className="text-sm text-[#9A846F]">尚未选择疼痛部位</span>
          ) : (
            selected.map((code) => (
              <button key={code} type="button" onClick={() => toggle(code)} className="morandi-chip rounded-full px-3 py-1 text-xs">
                {zoneLabel(code)} ×
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
