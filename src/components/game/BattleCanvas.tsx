"use client";

import { useEffect, useRef } from "react";
import {
  ELEMENT_META,
  FALLBACK_SPRITE,
  RARITY_META,
  computeHeroStats,
  getElementMultiplier,
  getHeroById,
  getWaveData,
} from "@/lib/game-data";
import type {
  BattleSpeed,
  HeroDefinition,
  HeroElement,
  PlayerGear,
  PlayerHero,
  Rarity,
} from "@/types/game";
import type { PlayModeType } from "@/lib/modes-data";
import { formatNum } from "./format";

export interface PartyTelemetry {
  heroInstanceId: string;
  slot: number;
  hp: number;
  maxHp: number;
  ultPct: number;
  damageDealt: number;
  damageTaken: number;
  healingDone: number;
}

export interface BossTelemetry {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
  timeLeft: number | null;
  isRaid: boolean;
}

export interface UltCutInEvent {
  id: number;
  heroId: string;
  heroName: string;
  skillName: string;
  rarity: Rarity;
  auraColor: string;
  sprite: string;
}

export interface BattleModeConfig {
  mode: PlayModeType;
  runKey: string;
  wave: number;
  bgSprite?: string;
  forceBoss?: boolean;
  bossName?: string;
  bossSprite?: string;
  bossElement?: HeroElement;
  raidTimeLimit?: number;
}

interface BattleCanvasProps {
  config: BattleModeConfig;
  speed: BattleSpeed;
  paused: boolean;
  autoUlt: boolean;
  hideFx?: boolean;
  reduceShake?: boolean;
  hideDmgNumbers?: boolean;
  reduceFlash?: boolean;
  partyHeroes: PlayerHero[];
  gear: PlayerGear[];
  customHeroes: HeroDefinition[];
  onWaveClear: (clearedWave: number) => void;
  onRaidTimeout: () => void;
  onTelemetry: (telemetry: PartyTelemetry[]) => void;
  onBossTelemetry: (boss: BossTelemetry) => void;
  onUltCast: (evt: UltCutInEvent) => void;
  ultTriggerRef: React.MutableRefObject<((slot: number) => void) | null>;
  resetStatsRef?: React.MutableRefObject<(() => void) | null>;
}

interface FighterUnit {
  instanceId: string;
  heroId: string;
  slot: number;
  def: HeroDefinition;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  lunge: number;
  hp: number;
  maxHp: number;
  atk: number;
  atkSpd: number;
  critRate: number;
  critDmg: number;
  skillHaste: number;
  attackCd: number;
  ultGauge: number;
  hitFlash: number;
  animState: "idle" | "attack" | "ult";
  animTimer: number;
  damageDealt: number;
  damageTaken: number;
  healingDone: number;
}

interface EnemyUnit {
  id: string;
  name: string;
  element: HeroElement;
  x: number;
  y: number;
  targetX: number;
  hp: number;
  ghostHp: number;
  maxHp: number;
  atk: number;
  isBoss: boolean;
  sprite: string;
  hitFlash: number;
  attackCd: number;
  scale: number;
  animTimer: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface VfxEffect {
  kind: "purple" | "beam" | "lightning" | "slash" | "lance" | "burst";
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
  life: number;
  maxLife: number;
}

function getHeroVfxKind(def: HeroDefinition): VfxEffect["kind"] {
  if (def.id === "gojo-haven") return "purple";
  if (def.id === "zero-two-haven") return "beam";
  if (def.id === "gear5-haven" || def.element === "storm") return "lightning";
  if (def.id === "strelitzia-haven") return "lance";
  if (def.id === "sukuna-haven" || def.id === "tanjiro-haven" || def.id === "zoro-haven") {
    return "slash";
  }
  return "burst";
}

export function BattleCanvas({
  config,
  speed,
  paused,
  autoUlt,
  hideFx = false,
  reduceShake = false,
  hideDmgNumbers = false,
  reduceFlash = false,
  partyHeroes,
  gear,
  customHeroes,
  onWaveClear,
  onRaidTimeout,
  onTelemetry,
  onBossTelemetry,
  onUltCast,
  ultTriggerRef,
  resetStatsRef,
}: BattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    config,
    speed,
    paused,
    autoUlt,
    hideFx,
    reduceShake,
    hideDmgNumbers,
    reduceFlash,
    partyHeroes,
    gear,
    customHeroes,
    onWaveClear,
    onRaidTimeout,
    onTelemetry,
    onBossTelemetry,
    onUltCast,
  });
  propsRef.current = {
    config,
    speed,
    paused,
    autoUlt,
    hideFx,
    reduceShake,
    hideDmgNumbers,
    reduceFlash,
    partyHeroes,
    gear,
    customHeroes,
    onWaveClear,
    onRaidTimeout,
    onTelemetry,
    onBossTelemetry,
    onUltCast,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgCache = new Map<string, HTMLImageElement>();
    const loadImg = (src: string): HTMLImageElement | null => {
      let img = imgCache.get(src);
      if (!img) {
        img = new Image();
        img.src = src;
        imgCache.set(src, img);
      }
      if (img.complete && img.naturalWidth > 0) return img;
      return null;
    };
    loadImg(FALLBACK_SPRITE);
    loadImg("/sprites/bg-infinity-castle.webp");
    loadImg("/sprites/enemy-slime.png");
    loadImg("/sprites/enemy-boss.png");

    let fighters: FighterUnit[] = [];
    let enemies: EnemyUnit[] = [];
    let texts: FloatingText[] = [];
    let sparks: SparkParticle[] = [];
    let vfx: VfxEffect[] = [];
    let shake = 0;
    let bossFlash = 0;
    let ultSlowMo = 0;
    let ultSeq = 0;
    let activeRunKey = "";
    let activeWave = -1;
    let waveClearing = false;
    let waveClearDelay = 0;
    let raidTimer: number | null = null;
    let raidTimedOut = false;
    let partySignature = "";
    let telemetryTimer = 0;
    let time = 0;

    const spawnSparks = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 3 + Math.random() * 4,
          color,
          life: 0.25 + Math.random() * 0.2,
          maxLife: 0.45,
        });
      }
    };

    const rebuildParty = (w: number, h: number) => {
      const { partyHeroes: pHeroes, gear: allGear, customHeroes: cHeroes } = propsRef.current;
      const sorted = [...pHeroes]
        .filter((ph) => ph.partySlot !== null && ph.partySlot >= 0 && ph.partySlot < 4)
        .sort((a, b) => (a.partySlot ?? 0) - (b.partySlot ?? 0));

      const slotOffsets = [
        { rx: 0.36, ry: 0.73 },
        { rx: 0.36, ry: 0.51 },
        { rx: 0.21, ry: 0.73 },
        { rx: 0.21, ry: 0.52 },
      ];

      const prevMap = new Map(fighters.map((f) => [f.instanceId, f]));
      fighters = sorted
        .map((inst, idx) => {
          const def = getHeroById(inst.heroId, cHeroes);
          if (!def) return null;
          const eq = allGear.filter((g) => g.equippedHeroId === inst.id);
          const stats = computeHeroStats(def, inst, eq);
          const pos = slotOffsets[inst.partySlot ?? idx] ?? slotOffsets[0];
          const prev = prevMap.get(inst.id);
          const bx = w * pos.rx;
          const by = h * pos.ry;
          return {
            instanceId: inst.id,
            heroId: inst.heroId,
            slot: inst.partySlot ?? idx,
            def,
            x: bx,
            y: by,
            baseX: bx,
            baseY: by,
            lunge: 0,
            hp: prev ? Math.min(stats.hp, Math.max(stats.hp * 0.4, prev.hp)) : stats.hp,
            maxHp: stats.hp,
            atk: stats.atk,
            atkSpd: stats.atkSpd,
            critRate: stats.critRate,
            critDmg: stats.critDmg,
            skillHaste: stats.skillHaste,
            attackCd: prev ? prev.attackCd : 0.3 + idx * 0.15,
            ultGauge: prev ? prev.ultGauge : 25 + idx * 12,
            hitFlash: 0,
            animState: "idle" as FighterUnit["animState"],
            animTimer: 0,
            damageDealt: prev ? prev.damageDealt : 0,
            damageTaken: prev ? prev.damageTaken : 0,
            healingDone: prev ? prev.healingDone : 0,
          };
        })
        .filter((x): x is FighterUnit => x !== null);
      if (resetStatsRef) {
        resetStatsRef.current = () => {
          for (const f of fighters) {
            f.damageDealt = 0;
            f.damageTaken = 0;
            f.healingDone = 0;
          }
        };
      }
      for (const f of fighters) {
        loadImg(`/sprites/anim/${f.heroId}-idle.png`);
        loadImg(`/sprites/anim/${f.heroId}-attack.png`);
        loadImg(`/sprites/anim/${f.heroId}-ult.png`);
      }
    };

    const spawnWave = (cfg: BattleModeConfig, w: number, h: number) => {
      const data = getWaveData(cfg.wave);
      activeRunKey = cfg.runKey;
      activeWave = cfg.wave;
      waveClearing = false;
      waveClearDelay = 0;
      raidTimedOut = false;

      const isRaid = cfg.mode === "raid";
      const isBoss = isRaid || Boolean(cfg.forceBoss) || data.isBoss;
      raidTimer = isRaid ? (cfg.raidTimeLimit ?? 60) : null;

      if (isBoss) {
        bossFlash = 1.0;
        const bossHp = isRaid ? Math.round(data.enemy.hp * 2.2) : data.enemy.hp;
        enemies = [
          {
            id: `${data.enemy.id}-boss`,
            name: cfg.bossName ?? data.enemy.name,
            element: cfg.bossElement ?? data.enemy.element,
            x: w * 0.94,
            y: h * 0.61,
            targetX: w * 0.71,
            hp: bossHp,
            ghostHp: bossHp,
            maxHp: bossHp,
            atk: data.enemy.atk,
            isBoss: true,
            sprite: cfg.bossSprite ?? "/sprites/enemy-boss.png",
            hitFlash: 0,
            attackCd: 1.4,
            scale: isRaid ? 1.72 : 1.45,
            animTimer: 0,
          },
        ];
      } else {
        const count = 3;
        const perHp = Math.max(1, Math.round(data.enemy.hp / count));
        const enemyCoords = [
          { tx: 0.61, ty: 0.66 },
          { tx: 0.75, ty: 0.74 },
          { tx: 0.82, ty: 0.53 },
        ];
        enemies = Array.from({ length: count }, (_, i) => ({
          id: `${data.enemy.id}-${i}`,
          name: data.enemy.name,
          element: data.enemy.element,
          x: w * (0.94 + i * 0.08),
          y: h * enemyCoords[i].ty,
          targetX: w * enemyCoords[i].tx,
          hp: perHp,
          ghostHp: perHp,
          maxHp: perHp,
          atk: Math.max(1, Math.round(data.enemy.atk / 2)),
          isBoss: false,
          sprite: data.enemy.sprite,
          hitFlash: 0,
          attackCd: 1.2 + i * 0.35,
          scale: 0.95,
          animTimer: 0,
        }));
      }

      for (const f of fighters) {
        f.hp = f.maxHp;
      }
    };

    const castUlt = (f: FighterUnit) => {
      const alive = enemies.filter((e) => e.hp > 0);
      if (alive.length === 0) return;
      f.ultGauge = 0;
      f.lunge = 1;
      f.animState = "ult";
      f.animTimer = 0.78;
      ultSlowMo = 0.34;
      shake = Math.max(shake, f.def.rarity === "divine" || f.def.rarity === "secret" ? 12 : 8);

      ultSeq += 1;
      propsRef.current.onUltCast({
        id: ultSeq,
        heroId: f.heroId,
        heroName: f.def.name,
        skillName: f.def.skill.name,
        rarity: f.def.rarity,
        auraColor: f.def.auraColor || RARITY_META[f.def.rarity].color,
        sprite: f.def.sprite,
      });

      const primary = alive[0];
      const targets = f.def.skill.aoe ? alive : [primary];
      const kind = getHeroVfxKind(f.def);

      vfx.push({
        kind,
        x: f.x + 28,
        y: f.y - 12,
        tx: primary.x,
        ty: primary.y - 12,
        color: f.def.auraColor || RARITY_META[f.def.rarity].color,
        life: 0.55,
        maxLife: 0.55,
      });

      texts.push({
        x: f.x,
        y: f.y - 68,
        vy: -26,
        text: `${f.def.skill.name.toUpperCase()}!`,
        color: RARITY_META[f.def.rarity].color,
        size: 13,
        life: 0.95,
        maxLife: 0.95,
      });

      if (f.def.heroClass === "healer") {
        for (const ally of fighters) {
          const heal = Math.round(ally.maxHp * 0.32);
          ally.hp = Math.min(ally.maxHp, ally.hp + heal);
          f.healingDone += heal;
          texts.push({
            x: ally.x,
            y: ally.y - 54,
            vy: -36,
            text: `+${formatNum(heal)} HP`,
            color: "#4ade80",
            size: 14,
            life: 0.9,
            maxLife: 0.9,
          });
        }
      } else if (f.def.heroClass === "support") {
        for (const ally of fighters) {
          if (ally.instanceId !== f.instanceId) {
            ally.ultGauge = Math.min(100, ally.ultGauge + 15);
          }
          texts.push({
            x: ally.x,
            y: ally.y - 58,
            vy: -30,
            text: "BUFF!",
            color: "#facc15",
            size: 13,
            life: 0.85,
            maxLife: 0.85,
          });
        }
      }

      for (const t of targets) {
        const elemMult = getElementMultiplier(f.def.element, t.element);
        const isCrit = Math.random() < f.critRate + 0.15;
        const dmg = Math.max(
          1,
          Math.round(f.atk * f.def.skill.multiplier * elemMult * (isCrit ? f.critDmg : 1))
        );
        t.hp = Math.max(0, t.hp - dmg);
        t.hitFlash = 0.22;
        f.damageDealt += dmg;
        if (!propsRef.current.hideFx) {
          spawnSparks(t.x, t.y - 10, f.def.auraColor || "#fde047", 12);
        }
        const suffix = elemMult > 1 ? " SUPER!" : elemMult < 1 ? " RES" : "";
        texts.push({
          x: t.x + (Math.random() - 0.5) * 32,
          y: t.y - 44,
          vy: -48,
          text: `${isCrit ? `CRIT ${formatNum(dmg)}!` : formatNum(dmg)}${suffix}`,
          color: elemMult > 1 ? "#38bdf8" : isCrit ? "#fde047" : "#f472b6",
          size: isCrit ? 19 : 16,
          life: 0.85,
          maxLife: 0.85,
        });
      }
    };

    ultTriggerRef.current = (slot: number) => {
      const unit = fighters.find((f) => f.slot === slot);
      if (unit && unit.ultGauge >= 100) {
        castUlt(unit);
      }
    };

    const resize = () => {
      const dpr = 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(240, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildParty(rect.width, rect.height);
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTs = performance.now();

    const drawRarityAura = (x: number, y: number, rarity: Rarity, auraColor: string, t: number) => {
      const idx = ["common", "uncommon", "rare", "epic", "legend", "mythic", "secret", "divine"].indexOf(rarity);
      if (idx < 2) return;
      ctx.save();
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      const radius = (30 + idx * 3) * pulse;
      const grad = ctx.createRadialGradient(x, y + 6, 4, x, y + 6, radius);
      if (rarity === "divine" || rarity === "secret") {
        const hue = (t * 140) % 360;
        grad.addColorStop(0, `hsla(${hue}, 95%, 70%, 0.55)`);
        grad.addColorStop(0.55, `hsla(${(hue + 60) % 360}, 95%, 60%, 0.28)`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
      } else {
        grad.addColorStop(0, `${auraColor}66`);
        grad.addColorStop(0.6, `${auraColor}24`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y + 10, radius, radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawVfx = (fx: VfxEffect) => {
      const p = 1 - fx.life / fx.maxLife;
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.kind === "purple") {
        const cx = fx.x + (fx.tx - fx.x) * Math.min(1, p * 1.4);
        const cy = fx.y + (fx.ty - fx.y) * Math.min(1, p * 1.4);
        const r = 18 + p * 46;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.35, "#c084fc");
        g.addColorStop(0.75, "#7e22ce");
        g.addColorStop(1, "rgba(88,28,135,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === "beam") {
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 24 * alpha;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.tx + 40, fx.ty);
        ctx.stroke();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 9 * alpha;
        ctx.stroke();
      } else if (fx.kind === "lightning") {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(fx.tx, fx.ty - 140);
        for (let i = 1; i <= 5; i++) {
          ctx.lineTo(
            fx.tx + (i % 2 === 0 ? -18 : 18) * alpha,
            fx.ty - 140 + (140 * i) / 5
          );
        }
        ctx.stroke();
        ctx.fillStyle = "rgba(253, 224, 71, 0.35)";
        ctx.beginPath();
        ctx.arc(fx.tx, fx.ty, 36 * p + 12, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === "lance") {
        const cx = fx.x + (fx.tx - fx.x) * p;
        const cy = fx.y + (fx.ty - fx.y) * p;
        ctx.strokeStyle = "#2dd4bf";
        ctx.lineWidth = 10 * alpha;
        ctx.beginPath();
        ctx.moveTo(cx - 50, cy);
        ctx.lineTo(cx + 50, cy);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (fx.kind === "slash") {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 5 * alpha;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(fx.tx - 45, fx.ty - 30 + i * 20);
          ctx.lineTo(fx.tx + 45, fx.ty + 30 + i * 20);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx.tx, fx.ty, 14 + p * 44, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      if (document.hidden || now - lastTs < 15.5) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const rawDt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const {
        config: propCfg,
        speed: propSpeed,
        paused: propPaused,
        autoUlt: propAutoUlt,
        partyHeroes: pHeroes,
        gear: allGear,
        customHeroes: cHeroes,
        onWaveClear: emitClear,
        onRaidTimeout: emitRaidTimeout,
        onTelemetry: emitTelemetry,
        onBossTelemetry: emitBossTelemetry,
      } = propsRef.current;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      const nextSig =
        pHeroes
          .map((ph) => `${ph.id}:${ph.heroId}:${ph.level}:${ph.stars}:${ph.partySlot}`)
          .join("|") +
        "::" +
        allGear
          .filter((g) => g.equippedHeroId)
          .map((g) => `${g.id}:${g.level}:${g.equippedHeroId}`)
          .join("|") +
        "::" +
        cHeroes.length;

      if (nextSig !== partySignature) {
        partySignature = nextSig;
        rebuildParty(w, h);
      }

      if (propCfg.runKey !== activeRunKey || (propCfg.wave !== activeWave && !waveClearing)) {
        spawnWave(propCfg, w, h);
      }

      if (ultSlowMo > 0) ultSlowMo = Math.max(0, ultSlowMo - rawDt);
      if (bossFlash > 0) bossFlash = Math.max(0, bossFlash - rawDt * 1.1);

      const slowFactor = ultSlowMo > 0 ? 0.45 : 1;
      const dt = propPaused ? 0 : rawDt * propSpeed * slowFactor;
      time += dt;

      if (!propPaused) {
        shake = Math.max(0, shake - rawDt * 28);

        if (raidTimer !== null && !waveClearing && !raidTimedOut) {
          raidTimer = Math.max(0, raidTimer - rawDt);
          if (raidTimer <= 0) {
            raidTimedOut = true;
            emitRaidTimeout();
          }
        }

        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (e.x > e.targetX) {
            e.x = Math.max(e.targetX, e.x - 165 * dt);
          } else {
            e.attackCd -= dt;
            if (e.attackCd <= 0 && fighters.length > 0) {
              e.attackCd = e.isBoss ? 1.5 : 1.9;
              const frontRow = fighters.filter((f) => f.slot < 2 && f.hp > f.maxHp * 0.15);
              const pool = frontRow.length > 0 ? frontRow : fighters;
              const target = pool[Math.floor(Math.random() * pool.length)];
              const elemMult = getElementMultiplier(e.element, target.def.element);
              const dmg = Math.max(1, Math.round(e.atk * 0.45 * elemMult));
              target.hp = Math.max(Math.round(target.maxHp * 0.15), target.hp - dmg);
              target.hitFlash = 0.16;
              target.damageTaken += dmg;
              e.animTimer = 0.34;
            }
          }
          e.hitFlash = Math.max(0, e.hitFlash - dt);
          e.animTimer = Math.max(0, e.animTimer - dt);
        }

        const aliveEnemies = enemies.filter((e) => e.hp > 0);
        for (const f of fighters) {
          f.hitFlash = Math.max(0, f.hitFlash - dt);
          f.lunge = Math.max(0, f.lunge - dt * 4.5);
          f.animTimer = Math.max(0, f.animTimer - dt);
          if (f.animTimer <= 0) f.animState = "idle";
          f.x = f.baseX + Math.sin(f.lunge * Math.PI) * 38;
          f.y = f.baseY + Math.sin(time * 3.8 + f.slot * 1.4) * 4;

          if (aliveEnemies.length > 0 && !raidTimedOut) {
            const ultRate = (100 / Math.max(2, f.def.skill.cooldown * (1 - f.skillHaste))) * dt;
            f.ultGauge = Math.min(100, f.ultGauge + ultRate);

            if (propAutoUlt && f.ultGauge >= 100) {
              castUlt(f);
            } else {
              f.attackCd -= dt;
              if (f.attackCd <= 0) {
                f.attackCd = 1 / Math.max(0.4, f.atkSpd);
                f.lunge = 0.75;
                f.animState = "attack";
                f.animTimer = 0.3;
                const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
                if (target) {
                  const elemMult = getElementMultiplier(f.def.element, target.element);
                  const isCrit = Math.random() < f.critRate;
                  const dmg = Math.max(1, Math.round(f.atk * elemMult * (isCrit ? f.critDmg : 1)));
                  target.hp = Math.max(0, target.hp - dmg);
                  target.hitFlash = 0.14;
                  f.damageDealt += dmg;
                  f.ultGauge = Math.min(100, f.ultGauge + 7);
                  if (!propsRef.current.hideFx) {
                    spawnSparks(
                      target.x,
                      target.y - 12,
                      isCrit ? "#fde047" : ELEMENT_META[f.def.element].color,
                      isCrit ? 8 : 4
                    );
                  }
                  if (isCrit) shake = Math.max(shake, 3.5);
                  const label = `${isCrit ? `${formatNum(dmg)}!` : formatNum(dmg)}${
                    elemMult > 1 ? " ▲" : elemMult < 1 ? " ▼" : ""
                  }`;
                  texts.push({
                    x: target.x + (Math.random() - 0.5) * 26,
                    y: target.y - 36,
                    vy: -38,
                    text: label,
                    color: elemMult > 1 ? "#38bdf8" : isCrit ? "#fde047" : "#ffffff",
                    size: isCrit ? 16 : 13,
                    life: 0.68,
                    maxLife: 0.68,
                  });
                }
              }
            }
          }
        }

        if (enemies.length > 0 && enemies.every((e) => e.hp <= 0) && !waveClearing && !raidTimedOut) {
          waveClearing = true;
          waveClearDelay = propCfg.mode === "raid" ? 999 : 0.72;
          const waveData = getWaveData(activeWave);
          if (propCfg.mode === "infinite") {
            texts.push({
              x: w * 0.52,
              y: h * 0.66,
              vy: -28,
              text: `+${formatNum(waveData.enemy.rewardGems)} GEMS!  +${formatNum(waveData.enemy.rewardSeeds)} SEEDS`,
              color: "#38bdf8",
              size: 18,
              life: 1.35,
              maxLife: 1.35,
            });
            if (waveData.enemy.rewardCrystals > 0) {
              texts.push({
                x: w * 0.52,
                y: h * 0.6,
                vy: -32,
                text: `+${waveData.enemy.rewardCrystals} CRYSTALS!`,
                color: "#f472b6",
                size: 18,
                life: 1.45,
                maxLife: 1.45,
              });
            }
          }
          emitClear(activeWave);
        }

        if (waveClearing) {
          waveClearDelay -= rawDt;
          if (waveClearDelay <= 0) {
            spawnWave(propsRef.current.config, w, h);
          }
        }

        vfx = vfx
          .map((fx) => ({ ...fx, life: fx.life - dt }))
          .filter((fx) => fx.life > 0);
        sparks = sparks
          .map((sp) => ({
            ...sp,
            x: sp.x + sp.vx * rawDt,
            y: sp.y + sp.vy * rawDt,
            vy: sp.vy + 260 * rawDt,
            life: sp.life - rawDt,
          }))
          .filter((sp) => sp.life > 0);
        texts = texts
          .map((tx) => ({ ...tx, y: tx.y + tx.vy * rawDt, life: tx.life - rawDt }))
          .filter((tx) => tx.life > 0);
      }

      telemetryTimer += rawDt;
      if (telemetryTimer >= 0.14) {
        telemetryTimer = 0;
        emitTelemetry(
          fighters.map((f) => ({
            heroInstanceId: f.instanceId,
            slot: f.slot,
            hp: Math.round(f.hp),
            maxHp: f.maxHp,
            ultPct: Math.min(100, Math.round(f.ultGauge)),
            damageDealt: Math.round(f.damageDealt),
            damageTaken: Math.round(f.damageTaken),
            healingDone: Math.round(f.healingDone),
          }))
        );
        const boss = enemies.find((e) => e.isBoss);
        emitBossTelemetry(
          boss
            ? {
                active: true,
                name: boss.name,
                hp: Math.max(0, Math.round(boss.hp)),
                maxHp: boss.maxHp,
                timeLeft: raidTimer !== null ? Math.ceil(raidTimer) : null,
                isRaid: propCfg.mode === "raid",
              }
            : {
                active: false,
                name: "",
                hp: 0,
                maxHp: 1,
                timeLeft: null,
                isRaid: false,
              }
        );
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (shake > 0.2 && !propsRef.current.reduceShake) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      const activeWaveBg = propCfg.bgSprite ?? getWaveData(activeWave).bgSprite;
      const bg = loadImg(activeWaveBg) || loadImg("/sprites/bg-infinity-castle.webp");
      if (bg) {
        const scale = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
        const bw = bg.naturalWidth * scale;
        const bh = bg.naturalHeight * scale;
        ctx.drawImage(bg, (w - bw) / 2, (h - bh) / 2, bw, bh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#1c0b16");
        grad.addColorStop(0.55, "#4c1d18");
        grad.addColorStop(0.68, "#7c2d12");
        grad.addColorStop(1, "#431407");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const floorGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
      floorGrad.addColorStop(0, "rgba(12, 8, 22, 0)");
      floorGrad.addColorStop(1, "rgba(9, 6, 18, 0.55)");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, h * 0.78, w, h * 0.22);

      const heroSize = Math.round(Math.max(135, Math.min(220, h * 0.21)));

      for (const f of fighters) {
        if (!propsRef.current.hideFx) {
          drawRarityAura(f.x, f.y, f.def.rarity, f.def.auraColor, time);
        }

        const size = heroSize;
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + size * 0.38, size * 0.32, Math.max(10, size * 0.08), 0, 0, Math.PI * 2);
        ctx.fill();

        const animPath = `/sprites/anim/${f.heroId}-${f.animState}.png`;
        const sprite =
          loadImg(animPath) ||
          loadImg(f.def.sprite) ||
          loadImg(FALLBACK_SPRITE);
        const drawScale = f.animState === "ult" ? 1.14 : f.animState === "attack" ? 1.06 : 1;
        const drawSize = size * drawScale;
        if (sprite) {
          ctx.save();
          if (f.hitFlash > 0) ctx.globalAlpha = 0.65;
          ctx.drawImage(sprite, f.x - drawSize / 2, f.y - drawSize / 2 - 6, drawSize, drawSize);
          ctx.restore();
        } else {
          ctx.fillStyle = RARITY_META[f.def.rarity].color;
          ctx.fillRect(f.x - size * 0.25, f.y - size * 0.3, size * 0.5, size * 0.55);
        }

        const barW = Math.round(size * 0.56);
        const hpRatio = Math.max(0, Math.min(1, f.hp / Math.max(1, f.maxHp)));
        ctx.fillStyle = "rgba(10, 10, 20, 0.88)";
        ctx.fillRect(f.x - barW / 2 - 1, f.y - size / 2 - 16, barW + 2, 10);
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(f.x - barW / 2, f.y - size / 2 - 15, barW * hpRatio, 8);
      }

      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const size = Math.round(heroSize * e.scale);
        ctx.fillStyle = "rgba(0,0,0,0.46)";
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + size * 0.38, size * 0.34, Math.max(11, size * 0.08), 0, 0, Math.PI * 2);
        ctx.fill();

        const bob = Math.sin(time * 4.5 + e.targetX) * 4;
        const enemyBase = e.sprite.replace("/sprites/", "").replace(".png", "");
        const enemyAnimPath = `/sprites/anim/${enemyBase}-${e.animTimer > 0 ? "attack" : "idle"}.png`;
        const sprite = loadImg(enemyAnimPath) || loadImg(e.sprite);
        const lungeX = e.animTimer > 0 ? -18 : 0;
        if (sprite) {
          ctx.save();
          if (e.hitFlash > 0) ctx.globalAlpha = 0.55;
          ctx.drawImage(sprite, e.x + lungeX - size / 2, e.y - size / 2 + bob, size, size);
          ctx.restore();
        } else {
          ctx.fillStyle = e.isBoss ? "#ef4444" : "#a855f7";
          ctx.fillRect(e.x - 36, e.y - 36 + bob, 72, 72);
        }

        const barW = e.isBoss ? Math.round(size * 0.72) : Math.round(size * 0.56);
        e.ghostHp = Math.max(e.hp, e.ghostHp + (e.hp - e.ghostHp) * Math.min(1, rawDt * 4.5));
        const ratio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
        const ghostRatio = Math.max(ratio, Math.min(1, e.ghostHp / Math.max(1, e.maxHp)));
        ctx.fillStyle = "rgba(10, 10, 20, 0.9)";
        ctx.fillRect(e.x - barW / 2 - 1, e.y - size / 2 - 18, barW + 2, 11);
        ctx.fillStyle = "#fde68a";
        ctx.fillRect(e.x - barW / 2, e.y - size / 2 - 17, barW * ghostRatio, 9);
        ctx.fillStyle = e.isBoss ? "#f43f5e" : "#ef4444";
        ctx.fillRect(e.x - barW / 2, e.y - size / 2 - 17, barW * ratio, 9);

        ctx.font = "900 13px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(formatNum(e.hp), e.x, e.y - size / 2 - 23);

        ctx.fillStyle = ELEMENT_META[e.element].color;
        ctx.beginPath();
        ctx.arc(e.x - barW / 2 - 10, e.y - size / 2 - 13, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#09070f";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      for (const fx of vfx) drawVfx(fx);

      for (const sp of sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - sp.size / 2, sp.y - sp.size / 2, sp.size, sp.size);
        ctx.restore();
      }

      if (!propsRef.current.hideDmgNumbers) {
        for (const tx of texts) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, tx.life / tx.maxLife));
          ctx.font = `900 ${tx.size}px ui-monospace, SFMono-Regular, monospace`;
          ctx.textAlign = "center";
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = "#09070f";
          ctx.strokeText(tx.text, tx.x, tx.y);
          ctx.fillStyle = tx.color;
          ctx.fillText(tx.text, tx.x, tx.y);
          ctx.restore();
        }
      }

      if (bossFlash > 0 && !propsRef.current.reduceFlash) {
        ctx.save();
        ctx.fillStyle = `rgba(225, 29, 72, ${bossFlash * 0.28})`;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = Math.min(1, bossFlash * 1.4);
        ctx.font = "900 44px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#09070f";
        const warnText = propCfg.mode === "raid" ? "RAID BOSS!" : "BOSS INCOMING!";
        ctx.strokeText(warnText, w / 2, h * 0.44);
        ctx.fillStyle = "#fde047";
        ctx.fillText(warnText, w / 2, h * 0.44);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [ultTriggerRef]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full block pixelated"
    />
  );
}
