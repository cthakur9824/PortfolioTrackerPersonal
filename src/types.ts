export interface BrokerConnection {
  id: string;
  provider: 'robinhood' | 'stash' | 'metamask' | 'manual';
  status: 'connected' | 'error' | 'disconnected';
  accountName: string;
  lastSynced: string;
}

export interface Holding {
  id: string;
  ticker: string;
  name: string;
  provider: 'robinhood' | 'stash' | 'metamask' | 'manual';
  shares: number;
  avgCost: number;
  currentPrice: number;
  marketValue: number;
  unrealizedGain: number;
  unrealizedGainPercent: number;
  dailyChangePercent: number;
  sector: string;
  marketCapCategory: 'Mega' | 'Large' | 'Mid' | 'Small';
  riskLevel: 'Conservative' | 'Moderate' | 'Aggressive' | 'Speculative';
  assetType: 'Equity' | 'ETF' | 'REIT';
}

export interface StockFundamental {
  ticker: string;
  name: string;
  sector: string;
  revenue: string; // e.g. "$542.1B"
  revenueGrowth: number; // e.g. 12.5 (representing %)
  eps: number;
  epsGrowth: number;
  fcf: string; // e.g. "$114.2B"
  netMargin: number; // e.g. 21.3 (%)
  debtToEquity: number;
  cashPosition: string; // e.g. "$150B"
  peRatio: number;
  forwardPe: number;
  psRatio: number;
  evEbitda: number;
  pegRatio: number;
  dividendYield: number;
  dividendSafety: 'Safe' | 'Moderate' | 'Borderline' | 'At Risk' | 'N/A';
  earningsDate: string;
  technicalTrend: 'Strong Bullish' | 'Bullish' | 'Neutral' | 'Bearish' | 'Strong Bearish';
  rsi: number;
  movingAverage50D: number;
  movingAverage200D: number;
  sentiment: 'Bullish' | 'Neutral' | 'Bearish';
  newsCatalyst: string;
  riskFactors: string[];
}

export interface StockRecommendation {
  ticker: string;
  rating: 'Strong Add' | 'Add' | 'Hold' | 'Trim' | 'Sell' | 'Watchlist';
  confidenceScore: number; // 0 - 100
  bullCase: string;
  bearCase: string;
  keyRisks: string;
  suggestedAction: string;
  reasoning: string;
  analyzedAt: string;
}

export interface AgentRunLog {
  id: string;
  timestamp: string;
  event: string;
  status: 'success' | 'info' | 'error' | 'running';
  details: string;
}

export interface SlackReportConfig {
  webhookUrl: string;
  channel: string;
  enabled: boolean;
}

export interface SlackReportPayload {
  portfolioValue: number;
  dailyChangeAmount: number;
  dailyChangePercent: number;
  benchmarkComparison: {
    portfolio: number;
    sp500: number;
    nasdaq100: number;
  };
  winners: Array<{ ticker: string; change: number }>;
  losers: Array<{ ticker: string; change: number }>;
  recommendations: Array<{ ticker: string; rating: string; reason: string }>;
  alerts: string[];
  summary: string;
}
