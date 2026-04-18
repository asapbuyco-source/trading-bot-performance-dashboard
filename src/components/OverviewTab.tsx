import { TrendingUp, TrendingDown, DollarSign, Target, Percent, Clock } from "lucide-react";
import StatCard from "./StatCard";
import SentinelPanel from "./SentinelPanel";
import MiniChart from "./MiniChart";
import type { Stats, Trade, Candle } from "../data/simulation";

type Props = {
  stats: Stats | null;
  trades: Trade[];
  candles: Candle[];
  latestAdx: number;
  latestZScore: number;
};

function LiveTicker({ trades }: { trades: Trade[] }) {
  const recent = [...trades]
    .filter((t) => t.status === "CLOSED")
    .sort((a, b) => b.time - a.time)
    .slice(0, 5);

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-white font-semibold text-sm">Recent Trades</span>
        <span className="text-zinc-500 text-[10px]">Latest 5</span>
      </div>
      <div className="space-y-2">
        {recent.map((t) => (
          <div key={t.id} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-4 rounded-sm ${
                  t.side === "LONG" ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              <div>
                <div className="text-zinc-200 font-semibold">{t.pair}</div>
                <div className="text-zinc-500 text-[10px]">{t.strategy.split(" ").slice(0, 2).join(" ")}</div>
              </div>
            </div>
            <div className="text-right">
              <div
                className={`font-mono font-semibold ${
                  (t.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {(t.pnl ?? 0) >= 0 ? "+" : ""}${(t.pnl ?? 0).toFixed(2)}
              </div>
              <div className="text-zinc-600 text-[10px]">
                {new Date(t.time * 1000).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OpenPositions({ trades }: { trades: Trade[] }) {
  const open = trades.filter((t) => t.status === "OPEN");

  if (open.length === 0) {
    return (
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex items-center justify-center min-h-[100px]">
        <span className="text-zinc-600 text-sm">No open positions</span>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-white font-semibold text-sm">Open Positions</span>
        <span className="flex items-center gap-1 text-amber-400 text-[10px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          LIVE
        </span>
      </div>
      {open.map((t) => (
        <div
          key={t.id}
          className="border border-amber-500/20 bg-amber-500/5 rounded-lg p-3 space-y-2"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  t.side === "LONG"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-rose-500/20 text-rose-400"
                }`}
              >
                {t.side}
              </span>
              <span className="text-white font-semibold text-sm">{t.pair}</span>
            </div>
            <span className="text-amber-400 text-xs font-semibold">SIZE {t.size} BTC</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            <div>
              <div className="text-zinc-500">Entry</div>
              <div className="text-zinc-200 font-mono">${t.entry.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-zinc-500">Strategy</div>
              <div className="text-zinc-200 truncate">{t.strategy.split(" ")[0]}</div>
            </div>
            <div>
              <div className="text-zinc-500">ADX</div>
              <div className="text-amber-400 font-mono">{t.adx}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function OverviewTab({ stats, trades, candles, latestAdx, latestZScore }: Props) {
  const sentiment = 0.64;
  const skewness = 0.31;
  const verdict: "ENTRY" | "EXIT" | "WAIT" =
    latestAdx > 25 && Math.abs(latestZScore) > 1.5 ? "ENTRY" : "WAIT";

  return (
    <div className="space-y-5">
      {!stats ? (
        <div className="flex flex-col items-center justify-center p-20 space-y-4">
           <div className="w-10 h-10 border-4 border-violet-500/20 border-t-violet-500 rounded-full animate-spin" />
           <div className="text-zinc-500 text-sm animate-pulse">Syncing with Railway Engine...</div>
        </div>
      ) : (
        <>
      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Total P&L"
          value={`${stats.totalPnl >= 0 ? "+" : ""}$${stats.totalPnl.toFixed(2)}`}
          color={stats.totalPnl >= 0 ? "green" : "red"}
          icon={<DollarSign size={13} />}
          big
        />
        <StatCard
          label="Win Rate"
          value={`${stats.winRate.toFixed(1)}%`}
          color={stats.winRate >= 50 ? "green" : "red"}
          icon={<Percent size={13} />}
          sub={`${stats.totalTrades} trades`}
        />
        <StatCard
          label="Profit Factor"
          value={stats.profitFactor === 999 ? "∞" : stats.profitFactor.toFixed(2)}
          color="violet"
          icon={<TrendingUp size={13} />}
          sub="Gross W / Gross L"
        />
        <StatCard
          label="Current Equity"
          value={`$${stats.currentEquity.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
          color="default"
          icon={<DollarSign size={13} />}
        />
        <StatCard
          label="Max Drawdown"
          value={`${stats.maxDrawdown.toFixed(2)}%`}
          color="red"
          icon={<TrendingDown size={13} />}
        />
        <StatCard
          label="Open Positions"
          value={stats.openTrades}
          color={stats.openTrades > 0 ? "amber" : "default"}
          icon={<Target size={13} />}
          sub={stats.openTrades > 0 ? "Live exposure" : "Flat"}
        />
      </div>

      {/* ADX + ZScore live indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="ADX (14)"
          value={latestAdx.toFixed(1)}
          color={latestAdx >= 25 ? "green" : latestAdx >= 15 ? "amber" : "red"}
          sub={latestAdx >= 25 ? "Strong Trend" : latestAdx >= 15 ? "Weak Trend" : "Flat"}
        />
        <StatCard
          label="Z-Score (50)"
          value={`${latestZScore.toFixed(3)}σ`}
          color={Math.abs(latestZScore) >= 1.5 ? "violet" : Math.abs(latestZScore) >= 1 ? "amber" : "default"}
          sub={Math.abs(latestZScore) >= 1.5 ? "Strong Signal" : Math.abs(latestZScore) >= 1 ? "Signal" : "Neutral"}
        />
        <StatCard
          label="Sentiment"
          value={`${(sentiment * 100).toFixed(0)}%`}
          color={sentiment > 0.5 ? "green" : "red"}
          sub={sentiment > 0.5 ? "Bullish Bias" : "Bearish Bias"}
        />
        <StatCard
          label="Avg Trade Duration"
          value={formatDuration(stats.avgDuration)}
          color="default"
          icon={<Clock size={13} />}
        />
      </div>

      {/* Chart + Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <MiniChart candles={candles} trades={trades} />
        </div>
        <div className="space-y-4">
          <SentinelPanel
            adx={latestAdx}
            zScore={latestZScore}
            sentiment={sentiment}
            skewness={skewness}
            verdict={verdict}
          />
          <OpenPositions trades={trades} />
          <LiveTicker trades={trades} />
        </div>
        </div>
      </>
      )}
    </div>
  );
}

function formatDuration(secs: number) {
  if (!secs) return "—";
  const m = Math.floor(secs / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}
