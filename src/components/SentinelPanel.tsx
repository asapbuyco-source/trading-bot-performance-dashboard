
import { Shield, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";

type Gate = {
  label: string;
  value: string;
  pass: boolean;
  warn?: boolean;
};

type Props = {
  adx: number;
  zScore: number;
  sentiment: number;
  skewness: number;
  verdict: "ENTRY" | "EXIT" | "WAIT";
};

export default function SentinelPanel({ adx, zScore, sentiment, skewness, verdict }: Props) {
  const gates: Gate[] = [
    {
      label: "ADX Trend Strength",
      value: `${adx.toFixed(1)} ${adx >= 25 ? "✓ Trending" : "▽ Flat"}`,
      pass: adx >= 20,
      warn: adx >= 15 && adx < 25,
    },
    {
      label: "Z-Score Signal",
      value: `${zScore.toFixed(3)}σ`,
      pass: Math.abs(zScore) >= 1.0,
      warn: Math.abs(zScore) >= 0.7 && Math.abs(zScore) < 1.0,
    },
    {
      label: "Sentiment Score",
      value: `${(sentiment * 100).toFixed(0)}% ${sentiment > 0.5 ? "Bullish" : "Bearish"}`,
      pass: sentiment > 0.45,
      warn: sentiment > 0.35 && sentiment <= 0.45,
    },
    {
      label: "Skewness Bias",
      value: `${skewness > 0 ? "+" : ""}${skewness.toFixed(3)}`,
      pass: Math.abs(skewness) < 1.5,
      warn: Math.abs(skewness) >= 1.0 && Math.abs(skewness) < 1.5,
    },
  ];

  const allPass = gates.every((g) => g.pass);
  const anyWarn = gates.some((g) => g.warn);

  const verdictColor =
    verdict === "ENTRY"
      ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
      : verdict === "EXIT"
      ? "text-rose-400 bg-rose-500/10 border-rose-500/30"
      : "text-amber-400 bg-amber-500/10 border-amber-500/30";

  const verdictIcon =
    verdict === "ENTRY" ? "🟢" : verdict === "EXIT" ? "🔴" : "🟡";

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield size={14} className="text-violet-400" />
          <span className="text-white text-sm font-semibold">Sentinel Gate</span>
        </div>
        <div className={`px-3 py-0.5 rounded-full border text-xs font-bold tracking-wider ${verdictColor}`}>
          {verdictIcon} {verdict}
        </div>
      </div>

      <div className="space-y-2">
        {gates.map((gate) => (
          <div key={gate.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {gate.pass ? (
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
              ) : gate.warn ? (
                <AlertTriangle size={13} className="text-amber-400 shrink-0" />
              ) : (
                <XCircle size={13} className="text-rose-400 shrink-0" />
              )}
              <span className="text-zinc-400 text-xs">{gate.label}</span>
            </div>
            <span
              className={`text-xs font-mono font-semibold ${
                gate.pass
                  ? "text-emerald-400"
                  : gate.warn
                  ? "text-amber-400"
                  : "text-rose-400"
              }`}
            >
              {gate.value}
            </span>
          </div>
        ))}
      </div>

      <div
        className={`mt-1 rounded-lg p-2.5 text-center text-xs font-bold tracking-widest uppercase border ${
          allPass
            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            : anyWarn
            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
            : "bg-rose-500/10 text-rose-400 border-rose-500/20"
        }`}
      >
        {allPass ? "✓ All Gates Green — Ready" : anyWarn ? "⚠ Partial — Caution" : "✗ Gates Blocked — No Entry"}
      </div>
    </div>
  );
}
