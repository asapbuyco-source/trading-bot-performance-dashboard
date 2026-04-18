import { useState } from "react";
import { ArrowUpRight, ArrowDownRight, Circle, Filter } from "lucide-react";
import type { Trade } from "../data/simulation";

type Props = { trades: Trade[] };

function formatTime(unix: number) {
  return new Date(unix * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(secs: number | null) {
  if (!secs) return "—";
  const m = Math.floor(secs / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}

export default function TradesTable({ trades }: Props) {
  const [filter, setFilter] = useState<"ALL" | "LONG" | "SHORT" | "OPEN">("ALL");
  const [sort, setSort] = useState<"time" | "pnl">("time");

  const filtered = trades
    .filter((t) => {
      if (filter === "LONG") return t.side === "LONG";
      if (filter === "SHORT") return t.side === "SHORT";
      if (filter === "OPEN") return t.status === "OPEN";
      return true;
    })
    .sort((a, b) => {
      if (sort === "pnl") return (b.pnl ?? 0) - (a.pnl ?? 0);
      return b.time - a.time;
    });

  const filters: Array<"ALL" | "LONG" | "SHORT" | "OPEN"> = ["ALL", "LONG", "SHORT", "OPEN"];

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Filter size={13} className="text-zinc-500" />
          <span className="text-zinc-400 text-xs font-medium">Filter:</span>
          <div className="flex gap-1">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-0.5 rounded text-[11px] font-semibold transition-all ${
                  filter === f
                    ? "bg-violet-600 text-white"
                    : "bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-500 text-xs">Sort:</span>
          {(["time", "pnl"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSort(s)}
              className={`px-2.5 py-0.5 rounded text-[11px] font-semibold transition-all ${
                sort === s
                  ? "bg-violet-600 text-white"
                  : "bg-zinc-800 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {s === "time" ? "Time" : "P&L"}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-800">
              {["Time", "Pair", "Side", "Strategy", "Entry", "Exit", "Size", "P&L", "P&L%", "Duration", "ADX", "Z-Score", "Status"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-3 py-2.5 text-left text-[10px] font-semibold text-zinc-500 uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {filtered.map((trade) => {
              const isWin = (trade.pnl ?? 0) > 0;
              const isOpen = trade.status === "OPEN";

              return (
                <tr
                  key={trade.id}
                  className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors"
                >
                  <td className="px-3 py-2.5 text-zinc-400 whitespace-nowrap font-mono">
                    {formatTime(trade.time)}
                  </td>
                  <td className="px-3 py-2.5 text-white font-semibold">{trade.pair}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        trade.side === "LONG"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {trade.side === "LONG" ? (
                        <ArrowUpRight size={10} />
                      ) : (
                        <ArrowDownRight size={10} />
                      )}
                      {trade.side}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-zinc-400 max-w-[140px] truncate">
                    {trade.strategy}
                  </td>
                  <td className="px-3 py-2.5 text-zinc-200 font-mono">
                    ${trade.entry.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-zinc-400 font-mono">
                    {trade.exit ? `$${trade.exit.toLocaleString()}` : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-zinc-400 font-mono">{trade.size}</td>
                  <td className={`px-3 py-2.5 font-mono font-semibold ${
                    isOpen ? "text-amber-400" : isWin ? "text-emerald-400" : "text-rose-400"
                  }`}>
                    {isOpen
                      ? "LIVE"
                      : trade.pnl !== null
                      ? `${trade.pnl >= 0 ? "+" : ""}$${trade.pnl.toFixed(2)}`
                      : "—"}
                  </td>
                  <td className={`px-3 py-2.5 font-mono font-semibold ${
                    isOpen ? "text-amber-400" : isWin ? "text-emerald-400" : "text-rose-400"
                  }`}>
                    {isOpen
                      ? "—"
                      : trade.pnlPct !== null
                      ? `${trade.pnlPct >= 0 ? "+" : ""}${trade.pnlPct.toFixed(2)}%`
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-zinc-400 font-mono">
                    {formatDuration(trade.duration)}
                  </td>
                  <td className={`px-3 py-2.5 font-mono ${
                    trade.adx >= 25 ? "text-emerald-400" : trade.adx >= 15 ? "text-amber-400" : "text-zinc-500"
                  }`}>
                    {trade.adx.toFixed(1)}
                  </td>
                  <td className={`px-3 py-2.5 font-mono ${
                    Math.abs(trade.zScore) >= 1.5 ? "text-violet-400" : Math.abs(trade.zScore) >= 1 ? "text-amber-400" : "text-zinc-500"
                  }`}>
                    {trade.zScore.toFixed(3)}
                  </td>
                  <td className="px-3 py-2.5">
                    {isOpen ? (
                      <span className="flex items-center gap-1 text-amber-400 text-[10px] font-bold">
                        <Circle size={8} className="fill-amber-400 animate-pulse" />
                        OPEN
                      </span>
                    ) : trade.status === "STOPPED" ? (
                      <span className="text-rose-500 text-[10px] font-bold">STOPPED</span>
                    ) : (
                      <span className={`text-[10px] font-bold ${isWin ? "text-emerald-400" : "text-rose-400"}`}>
                        {isWin ? "WIN" : "LOSS"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2 border-t border-zinc-800 text-zinc-600 text-[10px]">
        Showing {filtered.length} of {trades.length} trades
      </div>
    </div>
  );
}
