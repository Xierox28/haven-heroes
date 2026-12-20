"use client";

import { Monitor, Smartphone, Sparkles, Tablet } from "lucide-react";
import { ModalFrame } from "./ModalFrame";

export type DisplayMode = "auto" | "pc" | "ipad" | "mobile";

export interface ComfortSettings {
  hideFx: boolean;
  reduceShake: boolean;
  hideRaidLootPopup: boolean;
  hideDmgNumbers: boolean;
  reduceFlash: boolean;
}

interface SettingsModalProps {
  displayMode: DisplayMode;
  comfort: ComfortSettings;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onToggleComfort: (key: keyof ComfortSettings) => void;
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

const COMFORT_ITEMS: Array<{
  key: keyof ComfortSettings;
  label: string;
  desc: string;
}> = [
  {
    key: "hideFx",
    label: "HIDE FX (ลดแสง/อนุภาค)",
    desc: "ปิดแสงออร่าและประกายโจมตี เล่นลื่นและประหยัดแบตบน iPad / มือถือ",
  },
  {
    key: "reduceShake",
    label: "NO SCREEN SHAKE (ปิดจอสั่น)",
    desc: "ปิดการสั่นหน้าจอเวลาคริติคอลและปล่อยอัลติ ลดอาการลายตา",
  },
  {
    key: "hideRaidLootPopup",
    label: "HIDE RAID LOOT POPUP (ปิดหน้าต่างของดรอป Raid)",
    desc: "จบ Raid ไม่เด้งหน้าต่างบังจอ ขึ้น Toast สั้นๆ แล้วตีซ้ำต่อเนื่องทันที",
  },
  {
    key: "hideDmgNumbers",
    label: "HIDE DAMAGE NUMBERS (ปิดตัวเลขดาเมจ)",
    desc: "ซ่อนตัวเลขดาเมจเด้ง ลดอาการรกจอและแล็กเวลาเปิด 3x",
  },
  {
    key: "reduceFlash",
    label: "REDUCE FLASH (ลดแสงวาบ)",
    desc: "ปิดแฟลชแสงวาบตอนบอสเกิดและตอนอัลติ สบายตาขึ้นเวลาฟาร์มนานๆ",
  },
];

export function SettingsModal({
  displayMode,
  comfort,
  onChangeDisplayMode,
  onToggleComfort,
  onClose,
}: SettingsModalProps) {
  return (
    <ModalFrame
      title="SETTINGS"
      subtitle="เลือกขนาดหน้าจอและตัวเลือกความสบายตา (บันทึกอัตโนมัติในเครื่อง)"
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
              className={`pixel-panel flex items-center gap-4 p-3.5 text-left transition ${
                active
                  ? "ring-2 ring-amber-300 brightness-115"
                  : "opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-white/15 bg-black/50">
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
                <p className="mt-0.5 text-xs font-semibold text-purple-200/85">
                  {m.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-2.5">
        {COMFORT_ITEMS.map((item) => {
          const on = comfort[item.key];
          return (
            <div
              key={item.key}
              className="pixel-panel flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black text-white">{item.label}</div>
                <p className="mt-0.5 text-[11px] font-semibold text-purple-200/85">
                  {item.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleComfort(item.key)}
                className={`pixel-btn min-w-[92px] py-1.5 text-xs ${
                  on ? "pixel-btn-green" : "pixel-btn-blue"
                }`}
              >
                {on ? "ON" : "OFF"}
              </button>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
