import { useState, useEffect, useRef } from "react";
import { Brain, Cpu, Zap, Shield, Activity, Eye, LogOut } from "lucide-react";
import type { BotThought } from "../data/simulation";

type Props = { thoughts: BotThought[] };

const PHASE_META: Record<
  BotThought["phase"],
  { icon: React.ReactNode; color: string; bg: string; border: string }
> = {
  SCAN: {
    icon: <Eye size={12} />,
    color: "text-sky-400",
    bg: "bg-sky-500/10",
    border: "border-sky-500/20",
  },
  FILTER: {
    icon: <Activity size={12} />,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  SIGNAL: {
    icon: <Zap size={12} />,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    border: "border-violet-500/20",
  },
  RISK: {
    icon: <Shield size={12} />,
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
  },
  EXECUTE: {
    icon: <Cpu size={12} />,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
  },
  MONITOR: {
    icon: <Activity size={12} />,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
  },
  EXIT: {
    icon: <LogOut size={12} />,
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
  },
};

function formatAgo(unix: number) {
  const diff = Math.floor(Date.now() / 1000) - unix;
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function ConfidenceBar({ value }: { value: number }) {
  const color =
    value >= 80 ? "bg-emerald-500" : value >= 60 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-[10px] text-zinc-500 font-mono w-8 text-right">{value}%</span>
    </div>
  );
}

function ThoughtCard({ thought, isNew }: { thought: BotThought; isNew?: boolean }) {
  const meta = PHASE_META[thought.phase];
  return (
    <div
      className={`border rounded-xl p-4 transition-all ${meta.border} ${meta.bg} ${
        isNew ? "animate-pulse-once ring-1 ring-violet-500/30" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${meta.color} ${meta.bg} ${meta.border}`}
          >
            {meta.icon}
            {thought.phase}
          </span>
          {thought.verdict && (
            <span
              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                thought.verdict === "ENTRY"
                  ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                  : thought.verdict === "EXIT"
                  ? "text-rose-400 bg-rose-500/10 border-rose-500/20"
                  : "text-amber-400 bg-amber-500/10 border-amber-500/20"
              }`}
            >
              → {thought.verdict}
            </span>
          )}
        </div>
        <span className="text-zinc-600 text-[10px] font-mono whitespace-nowrap">
          {formatAgo(thought.time)}
        </span>
      </div>

      <p className="text-zinc-200 text-sm leading-relaxed">{thought.message}</p>

      {thought.indicators && Object.keys(thought.indicators).length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {thought.indicators.adx !== undefined && (
            <span className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 text-[10px] font-mono">
              ADX: <span className="text-amber-400">{thought.indicators.adx}</span>
            </span>
          )}
          {thought.indicators.zScore !== undefined && (
            <span className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 text-[10px] font-mono">
              Z: <span className="text-violet-400">{thought.indicators.zScore}σ</span>
            </span>
          )}
          {thought.indicators.sentiment !== undefined && (
            <span className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 text-[10px] font-mono">
              Sentiment: <span className="text-sky-400">{(thought.indicators.sentiment * 100).toFixed(0)}%</span>
            </span>
          )}
          {thought.indicators.rsi !== undefined && (
            <span className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 text-[10px] font-mono">
              RSI: <span className="text-emerald-400">{thought.indicators.rsi}</span>
            </span>
          )}
          {thought.indicators.skewness !== undefined && (
            <span className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 text-[10px] font-mono">
              Skew: <span className="text-pink-400">{thought.indicators.skewness}</span>
            </span>
          )}
          {thought.indicators.volume !== undefined && (
            <span className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 text-[10px] font-mono">
              Vol: <span className="text-zinc-300">{thought.indicators.volume.toLocaleString()}</span>
            </span>
          )}
        </div>
      )}

      {thought.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {thought.tags.map((tag) => (
            <span key={tag} className="text-[9px] text-zinc-600 font-mono">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <ConfidenceBar value={thought.confidence} />
    </div>
  );
}

export default function BotThinking({ thoughts }: Props) {
  const [phaseFilter, setPhaseFilter] = useState<BotThought["phase"] | "ALL">("ALL");
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const prevCountRef = useRef(thoughts.length);

  useEffect(() => {
    if (thoughts.length > prevCountRef.current) {
      const added = thoughts.slice(0, thoughts.length - prevCountRef.current);
      setNewIds(new Set(added.map((t) => t.id)));
      const timer = setTimeout(() => setNewIds(new Set()), 2000);
      prevCountRef.current = thoughts.length;
      return () => clearTimeout(timer);
    }
    prevCountRef.current = thoughts.length;
  }, [thoughts]);

  const phases: Array<BotThought["phase"] | "ALL"> = [
    "ALL",
    "SCAN",
    "FILTER",
    "SIGNAL",
    "RISK",
    "EXECUTE",
    "MONITOR",
    "EXIT",
  ];

  const filtered =
    phaseFilter === "ALL" ? thoughts : thoughts.filter((t) => t.phase === phaseFilter);

  const phaseCounts = phases.reduce((acc, p) => {
    acc[p] = p === "ALL" ? thoughts.length : thoughts.filter((t) => t.phase === p).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Brain size={16} className="text-violet-400" />
          <h2 className="text-white font-semibold text-sm">Bot Reasoning Log</h2>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
          <span className="text-violet-400 text-[10px] font-semibold">LIVE STREAM</span>
        </div>
      </div>

      {/* Phase filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {phases.map((p) => {
          const meta = p !== "ALL" ? PHASE_META[p] : null;
          return (
            <button
              key={p}
              onClick={() => setPhaseFilter(p)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all border ${
                phaseFilter === p
                  ? p === "ALL"
                    ? "bg-violet-600 text-white border-violet-600"
                    : `${meta?.bg} ${meta?.color} ${meta?.border}`
                  : "bg-zinc-800/60 text-zinc-500 border-zinc-700 hover:text-zinc-300"
              }`}
            >
              {meta?.icon}
              {p}
              <span className="opacity-60">({phaseCounts[p]})</span>
            </button>
          );
        })}
      </div>

      {/* Thought stream */}
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1 scroll-smooth">
        {filtered.length === 0 ? (
          <div className="text-center text-zinc-600 py-12 text-sm">No thoughts in this phase</div>
        ) : (
          filtered.map((thought) => (
            <ThoughtCard
              key={thought.id}
              thought={thought}
              isNew={newIds.has(thought.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
