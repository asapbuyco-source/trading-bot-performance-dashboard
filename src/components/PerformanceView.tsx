
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  ReferenceLine,
} from "recharts";
import type { PerformanceSnapshot, Trade } from "../data/simulation";
import type { Stats } from "../data/simulation";

type Props = {
  curve: PerformanceSnapshot[];
  trades: Trade[];
  stats: Stats | null;
};

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-xs">
        <div className="text-zinc-400 mb-1">Trade #{label}</div>
        {payload.map((p: any) => (
          <div key={p.name} className="flex gap-2 items-center">
            <span style={{ color: p.color }}>{p.name}:</span>
            <span className="text-white font-mono">{typeof p.value === "number" ? p.value.toFixed(2) : p.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export default function PerformanceView({ curve, trades, stats }: Props) {
  if (!stats) return null;
  const closed = trades.filter((t) => t.status === "CLOSED" && t.pnl !== null);

  // Equity curve with index as x
  const equityData = curve.map((s, i) => ({
    index: i + 1,
    equity: s.equity,
    drawdown: -s.drawdown,
    winRate: s.winRate,
  }));

  // P&L histogram buckets
  const pnls = closed.map((t) => t.pnl!);
  const bucketSize = 50;
  const buckets: Record<string, number> = {};
  pnls.forEach((p) => {
    const bucket = Math.floor(p / bucketSize) * bucketSize;
    buckets[bucket] = (buckets[bucket] ?? 0) + 1;
  });
  const histData = Object.entries(buckets)
    .map(([k, v]) => ({ range: `${Number(k) >= 0 ? "+" : ""}${k}`, count: v, positive: Number(k) >= 0 }))
    .sort((a, b) => Number(a.range) - Number(b.range));

  // Streak analysis
  let maxStreak = 0;
  let curStreak = 0;
  let maxLoss = 0;
  let curLoss = 0;
  closed.forEach((t) => {
    if ((t.pnl ?? 0) > 0) {
      curStreak++;
      curLoss = 0;
      maxStreak = Math.max(maxStreak, curStreak);
    } else {
      curLoss++;
      curStreak = 0;
      maxLoss = Math.max(maxLoss, curLoss);
    }
  });

  // Strategy breakdown
  const stratMap: Record<string, { wins: number; losses: number; pnl: number }> = {};
  closed.forEach((t) => {
    if (!stratMap[t.strategy]) stratMap[t.strategy] = { wins: 0, losses: 0, pnl: 0 };
    if ((t.pnl ?? 0) > 0) stratMap[t.strategy].wins++;
    else stratMap[t.strategy].losses++;
    stratMap[t.strategy].pnl += t.pnl ?? 0;
  });
  const stratData = Object.entries(stratMap).map(([name, v]) => ({
    name: name.split(" ").slice(0, 2).join(" "),
    fullName: name,
    winRate: Math.round((v.wins / (v.wins + v.losses)) * 100),
    pnl: parseFloat(v.pnl.toFixed(2)),
    trades: v.wins + v.losses,
  }));

  return (
    <div className="space-y-6">
      {/* Equity Curve */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-white font-semibold text-sm">Equity Curve</h3>
            <p className="text-zinc-500 text-xs mt-0.5">Cumulative P&L across all closed trades</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 bg-violet-400" />
              <span className="text-zinc-400">Equity</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 bg-rose-400" />
              <span className="text-zinc-400">Drawdown</span>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={equityData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis dataKey="index" tick={{ fontSize: 10, fill: "#52525b" }} />
            <YAxis tick={{ fontSize: 10, fill: "#52525b" }} width={60} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="equity"
              name="Equity ($)"
              stroke="#7C3AED"
              fill="url(#equityGrad)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Drawdown + Win Rate Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
          <h3 className="text-white font-semibold text-sm mb-1">Drawdown</h3>
          <p className="text-zinc-500 text-xs mb-4">Underwater curve (negative = drawdown)</p>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={equityData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="ddGrad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#a0152cff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="index" tick={{ fontSize: 10, fill: "#52525b" }} />
              <YAxis tick={{ fontSize: 10, fill: "#52525b" }} width={45} />
              <ReferenceLine y={0} stroke="#52525b" strokeDasharray="4 4" />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="drawdown"
                name="Drawdown (%)"
                stroke="#f43f5e"
                fill="url(#ddGrad2)"
                strokeWidth={1.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
          <h3 className="text-white font-semibold text-sm mb-1">Rolling Win Rate</h3>
          <p className="text-zinc-500 text-xs mb-4">Win rate evolution over trade sequence</p>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={equityData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="index" tick={{ fontSize: 10, fill: "#52525b" }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#52525b" }} width={35} />
              <ReferenceLine y={50} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="winRate"
                name="Win Rate (%)"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* P&L Histogram + Strategy Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
          <h3 className="text-white font-semibold text-sm mb-1">P&L Distribution</h3>
          <p className="text-zinc-500 text-xs mb-4">Trade outcome histogram by $50 buckets</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={histData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="range" tick={{ fontSize: 9, fill: "#52525b" }} />
              <YAxis tick={{ fontSize: 10, fill: "#52525b" }} width={30} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Trades" radius={[3, 3, 0, 0]}>
                {histData.map((entry, i) => (
                  <rect
                    key={i}
                    fill={entry.positive ? "#10b981" : "#f43f5e"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
          <h3 className="text-white font-semibold text-sm mb-3">Strategy Breakdown</h3>
          <div className="space-y-3">
            {stratData.map((s) => (
              <div key={s.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-300 truncate max-w-[160px]" title={s.fullName}>
                    {s.fullName}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-500 font-mono">{s.trades}T</span>
                    <span className={`font-mono font-semibold ${s.pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {s.pnl >= 0 ? "+" : ""}${s.pnl.toFixed(0)}
                    </span>
                    <span className={`font-mono ${s.winRate >= 50 ? "text-emerald-400" : "text-rose-400"}`}>
                      {s.winRate}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${s.winRate >= 50 ? "bg-emerald-500" : "bg-rose-500"}`}
                    style={{ width: `${s.winRate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Streak + Advanced Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Best Win Streak", value: `${maxStreak}W`, color: "text-emerald-400" },
          { label: "Worst Loss Streak", value: `${maxLoss}L`, color: "text-rose-400" },
          { label: "Profit Factor", value: stats.profitFactor === 999 ? "∞" : stats.profitFactor.toFixed(2), color: "text-violet-400" },
          { label: "Sharpe Ratio", value: stats.sharpe.toFixed(3), color: stats.sharpe > 0 ? "text-emerald-400" : "text-rose-400" },
          { label: "Avg Duration", value: formatDuration(stats.avgDuration), color: "text-zinc-300" },
          { label: "Max Drawdown", value: `${stats.maxDrawdown.toFixed(2)}%`, color: "text-rose-400" },
          { label: "Best Trade", value: `+$${stats.maxWin.toFixed(2)}`, color: "text-emerald-400" },
          { label: "Worst Trade", value: `$${stats.maxLoss.toFixed(2)}`, color: "text-rose-400" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3">
            <div className="text-zinc-500 text-[10px] uppercase tracking-widest">{label}</div>
            <div className={`font-mono font-bold text-base mt-1 ${color}`}>{value}</div>
          </div>
        ))}
      </div>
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
