// ─── Simulation Engine for Quant Desk Terminal ──────────────────────────────
// Mirrors the synthetic data generator in the original Quad-desk/claude repo.

export type Candle = {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type Trade = {
  id: string;
  time: number;
  pair: string;
  side: "LONG" | "SHORT";
  entry: number;
  exit: number | null;
  size: number;       // units
  pnl: number | null; // USD
  pnlPct: number | null;
  status: "OPEN" | "CLOSED" | "STOPPED";
  strategy: string;
  adx: number;
  zScore: number;
  sentiment: number;
  verdict: "ENTRY" | "EXIT" | "WAIT";
  duration: number | null; // seconds
};

export type BotThought = {
  id: string;
  time: number;
  phase: "SCAN" | "FILTER" | "SIGNAL" | "RISK" | "EXECUTE" | "MONITOR" | "EXIT";
  message: string;
  confidence: number; // 0-100
  tags: string[];
  verdict?: "ENTRY" | "EXIT" | "WAIT";
  indicators?: {
    adx?: number;
    zScore?: number;
    sentiment?: number;
    skewness?: number;
    volume?: number;
    rsi?: number;
  };
};

export type PerformanceSnapshot = {
  time: number;
  equity: number;
  drawdown: number;
  winRate: number;
  totalTrades: number;
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function gaussRandom(mean: number, std: number) {
  const u = 1 - Math.random();
  const v = Math.random();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return mean + std * z;
}

// ── Candle Generator ─────────────────────────────────────────────────────────

export function generateCandles(
  count = 200,
  startPrice = 68_000,
  intervalSecs = 60
): Candle[] {
  const candles: Candle[] = [];
  let price = startPrice;
  const now = Math.floor(Date.now() / 1000);
  const startTime = now - count * intervalSecs;

  for (let i = 0; i < count; i++) {
    const drift = gaussRandom(0, price * 0.003);
    const open = price;
    price = Math.max(open + drift, 1);
    const range = Math.abs(gaussRandom(0, price * 0.002)) + price * 0.001;
    const high = Math.max(open, price) + range * 0.5;
    const low = Math.min(open, price) - range * 0.5;
    const volume = Math.abs(gaussRandom(500, 200)) + 100;

    candles.push({
      time: startTime + i * intervalSecs,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(price.toFixed(2)),
      volume: parseFloat(volume.toFixed(2)),
    });
  }
  return candles;
}

// ── ADX (Wilder's Smoothing O(N)) ────────────────────────────────────────────

export function computeADX(candles: Candle[], period = 14): number[] {
  const adxArr: number[] = new Array(candles.length).fill(0);
  if (candles.length < period * 2) return adxArr;

  let smoothedPlusDM = 0;
  let smoothedMinusDM = 0;
  let smoothedTR = 0;

  for (let i = 1; i < period; i++) {
    const { plusDM, minusDM, tr } = dmTR(candles[i], candles[i - 1]);
    smoothedPlusDM += plusDM;
    smoothedMinusDM += minusDM;
    smoothedTR += tr;
  }

  const dx: number[] = new Array(candles.length).fill(0);

  for (let i = period; i < candles.length; i++) {
    const { plusDM, minusDM, tr } = dmTR(candles[i], candles[i - 1]);
    smoothedPlusDM = smoothedPlusDM - smoothedPlusDM / period + plusDM;
    smoothedMinusDM = smoothedMinusDM - smoothedMinusDM / period + minusDM;
    smoothedTR = smoothedTR - smoothedTR / period + tr;

    const plusDI = smoothedTR === 0 ? 0 : (smoothedPlusDM / smoothedTR) * 100;
    const minusDI = smoothedTR === 0 ? 0 : (smoothedMinusDM / smoothedTR) * 100;
    const diSum = plusDI + minusDI;
    dx[i] = diSum === 0 ? 0 : (Math.abs(plusDI - minusDI) / diSum) * 100;
  }

  let adxSum = 0;
  for (let i = period; i < period * 2; i++) adxSum += dx[i];
  adxArr[period * 2 - 1] = adxSum / period;

  for (let i = period * 2; i < candles.length; i++) {
    adxArr[i] = (adxArr[i - 1] * (period - 1) + dx[i]) / period;
  }
  return adxArr;
}

function dmTR(cur: Candle, prev: Candle) {
  const upMove = cur.high - prev.high;
  const downMove = prev.low - cur.low;
  const plusDM = upMove > downMove && upMove > 0 ? upMove : 0;
  const minusDM = downMove > upMove && downMove > 0 ? downMove : 0;
  const tr = Math.max(
    cur.high - cur.low,
    Math.abs(cur.high - prev.close),
    Math.abs(cur.low - prev.close)
  );
  return { plusDM, minusDM, tr };
}

// ── Z-Score Bands ─────────────────────────────────────────────────────────────

export function computeZScore(candles: Candle[], period = 50): number[] {
  const scores: number[] = new Array(candles.length).fill(0);
  for (let i = period; i < candles.length; i++) {
    const slice = candles.slice(i - period, i).map((c) => c.close);
    const mean = slice.reduce((a, b) => a + b, 0) / period;
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
    const std = Math.sqrt(variance);
    scores[i] = std === 0 ? 0 : (candles[i].close - mean) / std;
  }
  return scores;
}

// ── Synthetic Trades ──────────────────────────────────────────────────────────

const STRATEGIES = [
  "Z-Score Mean Reversion",
  "ADX Momentum Breakout",
  "Sentiment + Flow Confluence",
  "Order Block Rejection",
  "VWAP Reclaim",
];

const PAIRS = ["BTC/USD", "ETH/USD", "SOL/USD", "BTC/USD", "BTC/USD"];

export function generateTrades(candles: Candle[]): Trade[] {
  const adx = computeADX(candles);
  const zScores = computeZScore(candles);
  const trades: Trade[] = [];

  let i = 50;
  while (i < candles.length - 5) {
    const c = candles[i];
    const z = zScores[i];
    const adxVal = adx[i];
    const sentiment = parseFloat(gaussRandom(0.5, 0.25).toFixed(2));

    // Entry condition: ADX > 20 + abs(z) > 1
    if (adxVal > 20 && Math.abs(z) > 1) {
      const side: "LONG" | "SHORT" = z < -1 ? "LONG" : "SHORT";
      const entry = c.close;
      const holdBars = Math.floor(Math.random() * 8) + 2;
      const exitCandle = candles[Math.min(i + holdBars, candles.length - 1)];
      const exit = exitCandle.close;
      const rawPnl = side === "LONG" ? exit - entry : entry - exit;
      const size = parseFloat((Math.random() * 0.5 + 0.05).toFixed(4));
      const pnl = parseFloat((rawPnl * size).toFixed(2));
      const pnlPct = parseFloat(((rawPnl / entry) * 100).toFixed(3));
      const strat = STRATEGIES[Math.floor(Math.random() * STRATEGIES.length)];
      const pair = PAIRS[Math.floor(Math.random() * PAIRS.length)];
      const duration = holdBars * 60;
      const verdict: "ENTRY" | "EXIT" | "WAIT" =
        adxVal > 25 && Math.abs(z) > 1.5 ? "ENTRY" : "WAIT";

      trades.push({
        id: uid(),
        time: c.time,
        pair,
        side,
        entry: parseFloat(entry.toFixed(2)),
        exit: parseFloat(exit.toFixed(2)),
        size,
        pnl,
        pnlPct,
        status: "CLOSED",
        strategy: strat,
        adx: parseFloat(adxVal.toFixed(1)),
        zScore: parseFloat(z.toFixed(3)),
        sentiment: parseFloat(Math.max(0, Math.min(1, sentiment)).toFixed(2)),
        verdict,
        duration,
      });
      i += holdBars + 1;
    } else {
      i++;
    }
  }

  // Add 1-2 open trades
  if (trades.length > 0) {
    const last = candles[candles.length - 1];
    trades.push({
      id: uid(),
      time: last.time - 120,
      pair: "BTC/USD",
      side: "LONG",
      entry: parseFloat((last.close * 0.998).toFixed(2)),
      exit: null,
      size: 0.15,
      pnl: null,
      pnlPct: null,
      status: "OPEN",
      strategy: "Z-Score Mean Reversion",
      adx: 28.4,
      zScore: -1.82,
      sentiment: 0.64,
      verdict: "ENTRY",
      duration: null,
    });
  }

  return trades;
}

// ── Bot Thoughts ──────────────────────────────────────────────────────────────

const THOUGHT_TEMPLATES: Omit<BotThought, "id" | "time">[] = [
  {
    phase: "SCAN",
    message: "Ingesting BTC/USD 1m candles via Kraken WebSocket. Last 200 bars loaded. No gaps detected.",
    confidence: 95,
    tags: ["data-feed", "kraken", "ws"],
    indicators: { volume: 1247 },
  },
  {
    phase: "FILTER",
    message: "ADX reading at 28.4 — trend strength is above threshold (25). Market is directional. Filtering for momentum setups.",
    confidence: 82,
    tags: ["ADX", "momentum", "filter"],
    indicators: { adx: 28.4 },
  },
  {
    phase: "SIGNAL",
    message: "Z-Score touched -1.82σ. Price is statistically undervalued vs 50-period rolling mean. Mean reversion signal confirmed.",
    confidence: 78,
    tags: ["z-score", "mean-reversion", "signal"],
    indicators: { zScore: -1.82 },
    verdict: "ENTRY",
  },
  {
    phase: "RISK",
    message: "Sentiment score 0.64 — bullish bias confirmed. Skewness positive (0.31). Sentinel checklist: ADX ✓ Z-Score ✓ Sentiment ✓. All gates green.",
    confidence: 88,
    tags: ["sentinel", "risk", "checklist"],
    indicators: { sentiment: 0.64, skewness: 0.31, adx: 28.4 },
    verdict: "ENTRY",
  },
  {
    phase: "EXECUTE",
    message: "Placing LONG BTC/USD @ $68,241.50. Size: 0.15 BTC. Stop-loss at -1.2%. Target: +2.4% (2:1 R/R).",
    confidence: 91,
    tags: ["order", "execution", "long"],
    verdict: "ENTRY",
  },
  {
    phase: "MONITOR",
    message: "Position +0.42% unrealised. ADX holding at 27.1. Z-Score drifting toward 0 (mean). Momentum intact — hold.",
    confidence: 74,
    tags: ["monitor", "pnl", "hold"],
    indicators: { adx: 27.1, zScore: -1.21 },
    verdict: "WAIT",
  },
  {
    phase: "MONITOR",
    message: "Order flow showing bid absorption at $68,100. Large limit orders stacking. Institutional accumulation pattern detected.",
    confidence: 67,
    tags: ["order-flow", "accumulation", "bid"],
    indicators: { volume: 2341 },
  },
  {
    phase: "FILTER",
    message: "ADX dropped to 18.3. Trend weakening. Skipping new entries. Market entering consolidation phase.",
    confidence: 85,
    tags: ["ADX", "consolidation", "skip"],
    indicators: { adx: 18.3 },
    verdict: "WAIT",
  },
  {
    phase: "SIGNAL",
    message: "RSI divergence on 5m: price made lower low but RSI made higher low. Hidden bullish divergence. Aligns with mean-reversion bias.",
    confidence: 71,
    tags: ["RSI", "divergence", "bullish"],
    indicators: { rsi: 38.2, zScore: -1.45 },
  },
  {
    phase: "EXIT",
    message: "Z-Score reverted to +0.3. Position at +1.9% profit. Exiting 100% — target hit. Booking $+287.40.",
    confidence: 93,
    tags: ["exit", "profit", "target-hit"],
    verdict: "EXIT",
    indicators: { zScore: 0.3 },
  },
  {
    phase: "SCAN",
    message: "Market intelligence fetched. Main narrative: 'BTC consolidating post-halving. Institutional demand elevated. Bullish mid-term bias.' AI sentiment score: 0.71.",
    confidence: 79,
    tags: ["gemini", "intelligence", "sentiment"],
    indicators: { sentiment: 0.71 },
  },
  {
    phase: "RISK",
    message: "Volatility spike detected. Upper Z-Score band breached (+2.1σ). Risk gate CLOSED. Pausing new entries for 3 bars.",
    confidence: 95,
    tags: ["volatility", "risk-gate", "pause"],
    indicators: { zScore: 2.1 },
    verdict: "WAIT",
  },
  {
    phase: "SIGNAL",
    message: "ETH/USD showing correlated weakness. BTC dominance rising. Pair selection adjusted — favouring BTC for current cycle.",
    confidence: 68,
    tags: ["correlation", "pair-selection", "ETH"],
  },
  {
    phase: "EXECUTE",
    message: "SHORT ETH/USD @ $3,412.80. Z-Score +2.15σ. Size: 1.2 ETH. ADX 31.7 confirms directional bias. Tight stop above prior high.",
    confidence: 86,
    tags: ["short", "execution", "ETH"],
    verdict: "ENTRY",
    indicators: { zScore: 2.15, adx: 31.7 },
  },
  {
    phase: "MONITOR",
    message: "Drawdown protection active. Max intraday drawdown limit at -2%. Current session: -0.34%. Headroom sufficient.",
    confidence: 99,
    tags: ["drawdown", "risk-management", "protection"],
  },
];

export function generateBotThoughts(count = 50): BotThought[] {
  const thoughts: BotThought[] = [];
  const now = Math.floor(Date.now() / 1000);

  for (let i = 0; i < count; i++) {
    const tmpl = THOUGHT_TEMPLATES[Math.floor(Math.random() * THOUGHT_TEMPLATES.length)];
    thoughts.push({
      ...tmpl,
      id: uid(),
      time: now - (count - i) * 45 - Math.floor(Math.random() * 30),
      confidence: Math.max(
        40,
        Math.min(99, tmpl.confidence + Math.floor(gaussRandom(0, 8)))
      ),
    });
  }
  return thoughts.sort((a, b) => b.time - a.time);
}

// ── Performance Curve ─────────────────────────────────────────────────────────

export function computePerformanceCurve(
  trades: Trade[],
  startEquity = 10_000
): PerformanceSnapshot[] {
  const closed = trades.filter((t) => t.status === "CLOSED" && t.pnl !== null);
  const curve: PerformanceSnapshot[] = [];
  let equity = startEquity;
  let peak = startEquity;
  let wins = 0;

  closed.forEach((t, idx) => {
    equity += t.pnl!;
    peak = Math.max(peak, equity);
    const dd = ((peak - equity) / peak) * 100;
    if (t.pnl! > 0) wins++;
    curve.push({
      time: t.time,
      equity: parseFloat(equity.toFixed(2)),
      drawdown: parseFloat(dd.toFixed(2)),
      winRate: parseFloat(((wins / (idx + 1)) * 100).toFixed(1)),
      totalTrades: idx + 1,
    });
  });

  return curve;
}

// ── Summary Stats ─────────────────────────────────────────────────────────────

export type Stats = {
  totalTrades: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
  maxWin: number;
  maxLoss: number;
  profitFactor: number;
  avgDuration: number;
  sharpe: number;
  currentEquity: number;
  maxDrawdown: number;
  openTrades: number;
};

export function computeStats(
  trades: Trade[],
  curve: PerformanceSnapshot[],
  startEquity = 10_000
): Stats {
  const closed = trades.filter((t) => t.status === "CLOSED" && t.pnl !== null);
  const wins = closed.filter((t) => t.pnl! > 0);
  const losses = closed.filter((t) => t.pnl! <= 0);

  const totalPnl = closed.reduce((a, t) => a + t.pnl!, 0);
  const grossWin = wins.reduce((a, t) => a + t.pnl!, 0);
  const grossLoss = Math.abs(losses.reduce((a, t) => a + t.pnl!, 0));

  const pnls = closed.map((t) => t.pnl!);
  const mean = pnls.length ? totalPnl / pnls.length : 0;
  const std = pnls.length
    ? Math.sqrt(pnls.reduce((a, p) => a + (p - mean) ** 2, 0) / pnls.length)
    : 1;

  const maxDD = curve.length ? Math.max(...curve.map((s) => s.drawdown)) : 0;

  return {
    totalTrades: closed.length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : 0,
    totalPnl: parseFloat(totalPnl.toFixed(2)),
    avgPnl: parseFloat(mean.toFixed(2)),
    maxWin: wins.length ? Math.max(...wins.map((t) => t.pnl!)) : 0,
    maxLoss: losses.length ? Math.min(...losses.map((t) => t.pnl!)) : 0,
    profitFactor: grossLoss === 0 ? 999 : parseFloat((grossWin / grossLoss).toFixed(2)),
    avgDuration: closed.length
      ? closed.reduce((a, t) => a + (t.duration ?? 0), 0) / closed.length
      : 0,
    sharpe: std === 0 ? 0 : parseFloat((mean / std).toFixed(3)),
    currentEquity: parseFloat((startEquity + totalPnl).toFixed(2)),
    maxDrawdown: parseFloat(maxDD.toFixed(2)),
    openTrades: trades.filter((t) => t.status === "OPEN").length,
  };
}
