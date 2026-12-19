"use client";

import { useState, useEffect } from "react";
import { Flame, Megaphone, Send, Save } from "lucide-react";
import type { GlobalAnnouncement, ServerEvent } from "@/types/game";

interface Props {
  serverEvent: ServerEvent;
  announcements: GlobalAnnouncement[];
  onSaveEvent: (payload: {
    gemsMult: number;
    luckMult: number;
    active: boolean;
  }) => Promise<void>;
  onBroadcast: (payload: {
    message: string;
    kind: "admin" | "event" | "system";
  }) => Promise<void>;
}

export function EventsTab({
  serverEvent,
  announcements,
  onSaveEvent,
  onBroadcast,
}: Props) {
  const [gemsMult, setGemsMult] = useState(serverEvent.gemsMult);
  const [luckMult, setLuckMult] = useState(serverEvent.luckMult);
  const [active, setActive] = useState(serverEvent.active);
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<"admin" | "event" | "system">("admin");
  const [busyEvent, setBusyEvent] = useState(false);
  const [busyCast, setBusyCast] = useState(false);

  useEffect(() => {
    setGemsMult(serverEvent.gemsMult);
    setLuckMult(serverEvent.luckMult);
    setActive(serverEvent.active);
  }, [serverEvent]);

  const handleSaveEvent = async () => {
    setBusyEvent(true);
    try {
      await onSaveEvent({ gemsMult, luckMult, active });
    } finally {
      setBusyEvent(false);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = message.trim();
    if (!clean) return;
    setBusyCast(true);
    try {
      await onBroadcast({ message: clean, kind });
      setMessage("");
    } finally {
      setBusyCast(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="pixel-panel rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-amber-400" />
            <h3 className="pixel-title text-sm font-black uppercase tracking-wider text-amber-300">
              Global Server Multipliers
            </h3>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-purple-200">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Events Active
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border-2 border-sky-400/30 bg-sky-950/25 p-4">
            <div className="text-xs font-extrabold uppercase text-sky-300">
              Gems Multiplier
            </div>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setGemsMult(v);
                    if (v > 1) setActive(true);
                  }}
                  className={`flex-1 rounded-lg border py-2 text-sm font-black transition ${
                    gemsMult === v
                      ? "border-sky-300 bg-sky-400 text-slate-950"
                      : "border-sky-400/30 bg-[#120e1e] text-sky-200 hover:bg-sky-500/20"
                  }`}
                >
                  {v}x
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border-2 border-pink-400/30 bg-pink-950/25 p-4">
            <div className="text-xs font-extrabold uppercase text-pink-300">
              Gacha & Drop Luck
            </div>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setLuckMult(v);
                    if (v > 1) setActive(true);
                  }}
                  className={`flex-1 rounded-lg border py-2 text-sm font-black transition ${
                    luckMult === v
                      ? "border-pink-300 bg-pink-400 text-slate-950"
                      : "border-pink-400/30 bg-[#120e1e] text-pink-200 hover:bg-pink-500/20"
                  }`}
                >
                  {v}x
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={busyEvent}
          onClick={handleSaveEvent}
          className="pixel-btn pixel-btn-gold w-full gap-2 py-2 text-sm"
        >
          <Save className="h-4 w-4" />
          {busyEvent ? "Updating..." : "Apply Global Multipliers"}
        </button>
      </div>

      <div className="pixel-panel rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-pink-400" />
          <h3 className="pixel-title text-sm font-black uppercase tracking-wider text-amber-300">
            Live Global Server Broadcast
          </h3>
        </div>

        <form onSubmit={handleBroadcast} className="space-y-3">
          <div className="flex gap-2">
            {(["admin", "event", "system"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-lg border px-3 py-1 text-xs font-extrabold uppercase ${
                  kind === k
                    ? "border-amber-300 bg-amber-400/20 text-amber-200"
                    : "border-purple-500/25 bg-[#1a142a] text-purple-300"
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            placeholder="2x Gems & 2x Luck Weekend is LIVE! Use code HAVEN2026!"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] p-3 text-sm text-white outline-none focus:border-pink-400"
          />

          <button
            type="submit"
            disabled={busyCast || !message.trim()}
            className="pixel-btn pixel-btn-crimson w-full gap-2 py-2 text-sm"
          >
            <Send className="h-4 w-4" />
            {busyCast ? "Broadcasting..." : "Send Server Announcement"}
          </button>
        </form>

        <div className="border-t border-purple-500/20 pt-3">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-purple-300/80">
            Recent Announcements
          </div>
          <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
            {announcements.slice(0, 8).map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-purple-500/15 bg-[#1a142a]/80 px-3 py-2 text-xs"
              >
                <span className="text-white/90">{a.message}</span>
                <span className="shrink-0 rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                  {a.kind}
                </span>
              </div>
            ))}
            {announcements.length === 0 && (
              <div className="text-xs text-purple-300/50">
                No announcements yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
