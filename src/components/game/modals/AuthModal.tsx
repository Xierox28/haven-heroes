"use client";

import { useState } from "react";

interface AuthModalProps {
  onSuccess: () => void;
}

export function AuthModal({ onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Authentication failed");
        return;
      }
      onSuccess();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09070f]/92 p-4 backdrop-blur-sm">
      <div className="pixel-panel w-full max-w-md overflow-hidden">
        <div className="relative h-32 w-full overflow-hidden border-b-2 border-amber-400">
          <img
            src="/sprites/banner-anime-multiverse.webp"
            alt="Haven Heroes"
            className="h-full w-full object-cover pixelated"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120d24] via-[#120d24]/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-2.5 flex flex-col items-center text-center">
            <h1 className="pixel-title text-2xl leading-none">
              HAVEN HEROES
            </h1>
            <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-amber-200 drop-shadow-[0_1px_0_#09070f]">
              Pixel Anime Idle RPG &amp; Gacha
            </p>
          </div>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`pixel-btn py-2 text-xs ${
                mode === "login" ? "pixel-btn-gold" : "pixel-btn-blue opacity-70"
              }`}
            >
              LOGIN
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`pixel-btn py-2 text-xs ${
                mode === "register" ? "pixel-btn-crimson" : "pixel-btn-blue opacity-70"
              }`}
            >
              REGISTER
            </button>
          </div>

          <form onSubmit={submit} className="mt-4 space-y-3">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-amber-200">
                Username
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={20}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="HavenMaster"
                className="mt-1 w-full rounded border-2 border-amber-500/50 bg-[#0d0a1a] px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-300"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-amber-200">
                Password
              </label>
              <input
                type="password"
                required
                minLength={4}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded border-2 border-amber-500/50 bg-[#0d0a1a] px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-300"
              />
            </div>

            {error && (
              <div className="rounded border-2 border-rose-400 bg-rose-950/80 px-3 py-2 text-center text-xs font-black text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="pixel-btn pixel-btn-green w-full py-2.5 text-sm"
            >
              {loading
                ? "PLEASE WAIT..."
                : mode === "login"
                  ? "ENTER WORLD"
                  : "CREATE ACCOUNT"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
