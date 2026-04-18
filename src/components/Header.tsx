
import { Activity, Cpu, Wifi, WifiOff } from "lucide-react";

type Props = {
  connected: boolean;
  currentPrice: number;
  priceChange: number;
  activeTab: string;
  setActiveTab: (t: string) => void;
};

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "trades", label: "Trades" },
  { id: "thinking", label: "Bot Thinking" },
  { id: "performance", label: "Performance" },
];

export default function Header({ connected, currentPrice, priceChange, activeTab, setActiveTab }: Props) {
  const pos = priceChange >= 0;
  return (
    <header className="bg-zinc-950 border-b border-zinc-800 px-4 py-0">
      {/* Top bar */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center">
              <Activity size={14} className="text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-sm tracking-tight uppercase">Trading bot</div>
              <div className="text-zinc-500 text-[10px] uppercase tracking-widest">Bot Performance Terminal</div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 ml-4 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800">
            <span className="text-zinc-400 text-xs">BTC/USD</span>
            <span className="text-white text-sm font-mono font-semibold">
              ${currentPrice.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
            <span className={`text-xs font-mono font-semibold ${pos ? "text-emerald-400" : "text-rose-400"}`}>
              {pos ? "+" : ""}{priceChange.toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            connected
              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
          }`}>
            {connected ? <Wifi size={11} /> : <WifiOff size={11} />}
            {connected ? "LIVE" : "SIMULATED"}
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-violet-500/10 text-violet-400 border border-violet-500/20">
            <Cpu size={11} />
            SENTINEL ACTIVE
          </div>
        </div>
      </div>

      {/* Tab nav */}
      <div className="flex gap-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === tab.id
                ? "border-violet-500 text-violet-400"
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </header>
  );
}
