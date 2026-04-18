import { useState, useEffect, useCallback, useRef } from "react";
import Header from "./components/Header";
import OverviewTab from "./components/OverviewTab";
import TradesTable from "./components/TradesTable";
import BotThinking from "./components/BotThinking";
import PerformanceView from "./components/PerformanceView";
import {
  generateCandles,
  generateTrades,
  generateBotThoughts,
  computeADX,
  computeZScore,
  computePerformanceCurve,
  computeStats,
  type Candle,
  type Trade,
  type BotThought,
} from "./data/simulation";

// ── Initial data generation ───────────────────────────────────────────────────
const INITIAL_CANDLES: Candle[] = [];
const INITIAL_ADX: number[] = [];
const INITIAL_ZSCORES: number[] = [];
const INITIAL_TRADES: Trade[] = [];
const INITIAL_THOUGHTS: BotThought[] = [];
const INITIAL_CURVE: PerformanceSnapshot[] = [];
const INITIAL_STATS = null;

// ── Phase generators for live thoughts ───────────────────────────────────────
const LIVE_THOUGHTS: Omit<BotThought, "id" | "time">[] = [
  {
    phase: "SCAN",
    message: "Tick received. BTC/USD last price updated. Checking for new candle close.",
    confidence: 97,
    tags: ["tick", "live"],
  },
  {
    phase: "FILTER",
    message: `ADX recalculated: ${(Math.random() * 15 + 20).toFixed(1)}. Trend still directional. Holding strategy parameters.`,
    confidence: 84,
    tags: ["ADX", "real-time"],
    indicators: { adx: parseFloat((Math.random() * 15 + 20).toFixed(1)) },
  },
  {
    phase: "MONITOR",
    message: "Open position P&L recalculated. Trailing stop adjusted to lock in +0.8% profit.",
    confidence: 91,
    tags: ["trailing-stop", "monitor"],
  },
  {
    phase: "SIGNAL",
    message: "Z-Score crossing back toward 0. Mean reversion trade playing out as expected.",
    confidence: 77,
    tags: ["z-score", "mean-reversion"],
    indicators: { zScore: parseFloat((Math.random() * 0.8 - 0.4).toFixed(3)) },
  },
  {
    phase: "RISK",
    message: "Drawdown check passed. Session P&L: positive. Risk gates remain open.",
    confidence: 99,
    tags: ["drawdown", "session", "risk"],
  },
];

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

const API_BASE_URL = "https://quant-desk-backend-production.up.railway.app";

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [isConnected, setIsConnected] = useState(false);
  
  // Start with empty arrays to ensure data is live from the first fetch
  const [candles, setCandles] = useState<Candle[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [thoughts, setThoughts] = useState<BotThought[]>([]);
  
  const [curve, setCurve] = useState<PerformanceSnapshot[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [adxValues, setAdxValues] = useState<number[]>([]);
  const [zScoreValues, setZScoreValues] = useState<number[]>([]);

  // ── Fetch Live Data ──────────────────────────────────────────────────────
  const fetchLiveData = useCallback(async () => {
    try {
      // 1. Fetch live candles
      const histRes = await fetch(`${API_BASE_URL}/history?symbol=BTCUSDT&interval=15m&limit=250`);
      if (histRes.ok) {
        const histData = await histRes.json();
        if (Array.isArray(histData) && histData.length > 0) {
           const liveCandles: Candle[] = histData.map((k: any) => ({
             time: Math.floor(k[0] / 1000),
             open: k[1], high: k[2], low: k[3], close: k[4], volume: k[5]
           }));
           setCandles(liveCandles);
           setAdxValues(computeADX(liveCandles));
           setZScoreValues(computeZScore(liveCandles));
           setIsConnected(true);
        }
      }
      
      // 2. Fetch Live Binance Trades
      const tradesRes = await fetch(`${API_BASE_URL}/live-trades?symbol=BTCUSDT&limit=100`);
      if (tradesRes.ok) {
        const tradesData = await tradesRes.json();
        if (tradesData.success && tradesData.trades) {
          const liveTrades: Trade[] = tradesData.trades
             .filter((t: any) => t.pnl !== 0) // Only closing legs have realised PnL on Binance
             .map((t: any) => {
                // If the closing leg was a BUY, the position was a SHORT.
                const wasShort = t.side === "BUY";
                 return {
                    id: String(t.order_id || Math.random()),
                    time: t.timestamp,
                    pair: "BTC/USDT",
                    side: wasShort ? "SHORT" : "LONG",
                    entry: wasShort ? t.entry + (t.pnl / t.qty) : t.entry - (t.pnl / t.qty),
                    exit: t.entry,
                    size: t.qty,
                    pnl: t.pnl,
                    pnlPct: (t.pnl / (t.entry * t.qty)) * 100,
                    status: "CLOSED" as const,
                    strategy: "Algorithmic execution",
                    adx: 25,
                    zScore: 1.5,
                    sentiment: 0.5,
                    verdict: "EXIT" as const,
                    duration: 7200
                };
             });
          if (liveTrades.length > 0) {
             setTrades(liveTrades);
             
             // Build custom equity curve based on actual Binance PnL
             let eq = 10000;
             const newCurve = [eq];
             liveTrades.forEach(t => { eq += t.pnl; newCurve.push(eq); });
             // setCurve(newCurve); 
             // We can also let computeStats run on liveTrades
             setCurve(computePerformanceCurve(liveTrades));
             setStats(computeStats(liveTrades, computePerformanceCurve(liveTrades)));
          }
        }
      }
      
      // 3. Fetch Bot Intelligence
      const intelRes = await fetch(`${API_BASE_URL}/analyze?symbol=BTCUSDT`);
      if (intelRes.ok) {
         const intel = await intelRes.json();
         const newThought: BotThought = {
            id: uid(),
            time: Math.floor(Date.now() / 1000),
            confidence: intel.confidence ? intel.confidence * 100 : 85,
            message: intel.analysis || `Market condition evaluated. Verdict: ${intel.verdict}`,
            phase: intel.verdict === "ENTRY" ? "SIGNAL" : "SCAN",
            tags: ["live-ai"],
            indicators: { adx: 25, zScore: 1.5 } // mocked here so we don't have to bind dependencies
         };
         setThoughts(prev => [newThought, ...prev].slice(0, 80));
      }
    } catch (e) {
      console.error("Live data fetch error:", e);
    }
  }, []); // Remove adxValues dependency to prevent infinite loops

  useEffect(() => {
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 60000); // Polling every minute
    return () => clearInterval(interval);
  }, [fetchLiveData]);

  // The local random ticks are disabled in favor of the live fetch polling above.

  // ── Recompute stats when trades change ───────────────────────────────────
  useEffect(() => {
    const newCurve = computePerformanceCurve(trades);
    const newStats = computeStats(trades, newCurve);
    setCurve(newCurve);
    setStats(newStats);
  }, [trades]);

  // ── Derived live values ───────────────────────────────────────────────────
  const lastCandle = candles[candles.length - 1];
  const prevCandle = candles[candles.length - 2];
  const currentPrice = lastCandle?.close ?? 68000;
  const priceChange = prevCandle
    ? ((currentPrice - prevCandle.close) / prevCandle.close) * 100
    : 0;
  const latestAdx = adxValues[adxValues.length - 1] ?? 0;
  const latestZScore = zScoreValues[zScoreValues.length - 1] ?? 0;

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <Header
        connected={isConnected}
        currentPrice={currentPrice}
        priceChange={priceChange}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="flex-1 p-4 max-w-screen-2xl mx-auto w-full">
        {activeTab === "overview" && (
          <OverviewTab
            stats={stats}
            trades={trades}
            candles={candles}
            latestAdx={latestAdx}
            latestZScore={latestZScore}
          />
        )}

        {activeTab === "trades" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="text-white font-semibold">All Trades</h2>
              <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 text-xs">
                {trades.length} total
              </span>
            </div>
            <TradesTable trades={trades} />
          </div>
        )}

        {activeTab === "thinking" && (
          <BotThinking thoughts={thoughts} />
        )}

        {activeTab === "performance" && (
          <div className="space-y-4">
            <h2 className="text-white font-semibold">Performance Analytics</h2>
            <PerformanceView curve={curve} trades={trades} stats={stats} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/50 px-4 py-2 flex items-center justify-between text-[10px] text-zinc-600">
        <span>TRADING BOT TERMINAL — Sentinel Logic Engine v2.1</span>
        <span>
          ADX: <span className={latestAdx >= 25 ? "text-emerald-400" : "text-amber-400"}>{latestAdx.toFixed(1)}</span>
          {" · "}
          Z: <span className="text-violet-400">{latestZScore.toFixed(3)}σ</span>
          {" · "}
          <span className="text-zinc-500">Powered by Gemini Intelligence</span>
        </span>
      </footer>
    </div>
  );
}
