"use client";

import { Monitor, Smartphone, Sparkles, Tablet } from "lucide-react";
import { ModalFrame } from "./ModalFrame";

export type DisplayMode = "auto" | "pc" | "ipad" | "mobile";

interface SettingsModalProps {
  displayMode: DisplayMode;
  hideFx: boolean;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onToggleHideFx: () => void;
  onClose: () => void;
}

const MODES: Array<{
  id: DisplayMode;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: "auto",
    label: "AUTO",
    desc: "ตรวจจับขนาดหน้าจออัตโนมัติ",
    icon: <Sparkles className="h-7 w-7 text-amber-300" />,
  },
  {
    id: "pc",
    label: "PC / DESKTOP",
    desc: "หน้าจอคอมใหญ่ ตัวละครใหญ่เต็มตา UI คมชัด",
    icon: <Monitor className="h-7 w-7 text-sky-300" />,
  },
  {
    id: "ipad",
    label: "iPAD / TABLET",
    desc: "จอแนวนอนแท็บเล็ต ปุ่มกดง่าย สัดส่วนสมดุล",
    icon: <Tablet className="h-7 w-7 text-pink-300" />,
  },
  {
    id: "mobile",
    label: "MOBILE",
    desc: "จอมือถือ ย่อ HUD & ปุ่มให้ไม่บังฉากสู้",
    icon: <Smartphone className="h-7 w-7 text-emerald-300" />,
  },
];

export function SettingsModal({
  displayMode,
  hideFx,
  onChangeDisplayMode,
  onToggleHideFx,
  onClose,
}: SettingsModalProps) {
  return (
    <ModalFrame
      title="DISPLAY SETTINGS"
      subtitle="เลือกโหมดการแสดงผลและเอฟเฟกต์ให้เหมาะกับเครื่องที่เล่น (บันทึกอัตโนมัติ)"
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MODES.map((m) => {
          const active = displayMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeDisplayMode(m.id)}
              className={`pixel-panel flex items-center gap-4 p-4 text-left transition ${
                active
                  ? "ring-2 ring-amber-300 brightness-115"
                  : "opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-white/15 bg-black/50">
                {m.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-white">{m.label}</span>
                  {active && (
                    <span className="rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold text-purple-200/85">
                  {m.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="pixel-panel mt-4 flex items-center justify-between gap-3 p-4">
        <div>
          <div className="text-sm font-black text-white">HIDE FX (ลดแสง/อนุภาค)</div>
          <p className="mt-0.5 text-xs font-semibold text-purple-200/85">
            ปิดเอฟเฟกต์แสงออร่าและประกายโจมตี ช่วยให้เล่นลื่นขึ้นและประหยัดแบตบน iPad / มือถือ
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleHideFx}
          className={`pixel-btn min-w-[110px] py-2 text-xs ${
            hideFx ? "pixel-btn-green" : "pixel-btn-blue"
          }`}
        >
          {hideFx ? "ON (ลื่นสุด)" : "OFF (สวยสุด)"}
        </button>
      </div>
    </ModalFrame>
  );
}
