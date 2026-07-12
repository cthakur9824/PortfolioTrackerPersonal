import React, { useState, useEffect } from 'react';
import { StockFundamental, StockRecommendation } from '../types';
import { Sparkles, Calendar, TrendingUp, AlertTriangle, ShieldCheck, ArrowRight, Ban, RefreshCw, BookOpen } from 'lucide-react';

interface HoldingDetailProps {
  ticker: string;
  onAnalysisGenerated: (ticker: string, rec: StockRecommendation) => void;
}

export default function HoldingDetail({ ticker, onAnalysisGenerated }: HoldingDetailProps) {
  const [fundamental, setFundamental] = useState<StockFundamental | null>(null);
  const [recommendation, setRecommendation] = useState<StockRecommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch fundamental data and check cached recommendation
    async function loadStockData() {
      setLoading(true);
      setError(null);
      try {
        const fundRes = await fetch(`/api/fundamentals/${ticker}`);
        if (!fundRes.ok) {
          throw new Error(`Failed to load fundamental indicators for ticker: ${ticker}`);
        }
        const fundData = await fundRes.json();
        setFundamental(fundData);

        // Fetch cached recommendations
        const recsRes = await fetch('/api/recommendations');
        if (recsRes.ok) {
          const recsData = await recsRes.json();
          if (recsData[ticker]) {
            setRecommendation(recsData[ticker]);
          } else {
            setRecommendation(null);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadStockData();
  }, [ticker]);

  const handleGenerateAIRecommendation = async () => {
    setLoading(true);
    setError(null);
    try {
      const analyzeRes = await fetch(`/api/analyze/${ticker}`, {
        method: 'POST',
      });
      if (!analyzeRes.ok) {
        const errObj = await analyzeRes.json();
        throw new Error(errObj.error || 'Failed to initialize server-side Gemini AI analyst.');
      }
      const recResult: StockRecommendation = await analyzeRes.json();
      setRecommendation(recResult);
      onAnalysisGenerated(ticker, recResult);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !fundamental) {
    return (
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-8 flex flex-col items-center justify-center h-[400px] shadow-sm">
        <RefreshCw className="text-blue-500 animate-spin mb-4" size={32} />
        <span className="text-slate-400 font-mono text-xs">Querying securities database for {ticker}...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-950/30 border border-red-900/50 rounded-xl p-6 text-center text-red-400 shadow-sm">
        <AlertTriangle className="mx-auto mb-3" size={32} />
        <h4 className="font-semibold text-sm">Security Query Denied</h4>
        <p className="text-xs text-slate-500 mt-1">{error}</p>
      </div>
    );
  }

  if (!fundamental) {
    return (
      <div className="bg-slate-900/30 border border-slate-850/80 rounded-xl p-8 text-center text-slate-450 text-xs font-mono h-[300px] flex items-center justify-center shadow-sm">
        Select an active stock holding from the left grid to open deep Bloomberg-style metrics.
      </div>
    );
  }

  // Set colors based on recommendation rating
  const getRatingBadgeStyle = (rating: string) => {
    switch (rating) {
      case 'Strong Add': return 'bg-emerald-950/30 border-emerald-900/50 text-emerald-400';
      case 'Add': return 'bg-teal-950/30 border-teal-900/50 text-teal-400';
      case 'Hold': return 'bg-blue-950/30 border-blue-900/50 text-blue-400';
      case 'Trim': return 'bg-amber-950/30 border-amber-900/50 text-amber-400';
      case 'Sell': return 'bg-red-950/30 border-red-900/50 text-red-400';
      default: return 'bg-purple-950/30 border-purple-900/50 text-purple-400';
    }
  };

  return (
    <div id={`holding-detail-${ticker}`} className="space-y-6">
      {/* Stock header panel */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all text-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="bg-slate-950 text-white text-xs font-mono px-2 py-1 rounded font-bold border border-slate-800">{fundamental.ticker}</span>
              <span className="text-slate-400 text-xs font-mono font-medium">{fundamental.sector}</span>
            </div>
            <h2 className="text-white text-xl font-bold mt-1.5">{fundamental.name}</h2>
          </div>

          <button
            onClick={handleGenerateAIRecommendation}
            disabled={loading}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono tracking-wider font-semibold transition-all shadow-sm shrink-0 cursor-pointer ${
              loading
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-transparent'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 shadow-md shadow-blue-500/10'
            }`}
          >
            {loading ? <RefreshCw className="animate-spin" size={14} /> : <Sparkles size={14} />}
            {recommendation ? 'REFRESH AI RECOMMENDATION' : 'GENERATE AI ANALYST RESEARCH'}
          </button>
        </div>
      </div>

      {/* Ratios and Fundamental Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Core Financial Ratios */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all text-slate-200">
          <h3 className="text-white text-xs font-mono uppercase tracking-wider mb-4 border-b border-slate-800/60 pb-2 font-semibold">Institutional Fundamentals</h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 font-mono text-xs text-slate-400">
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Revenue (TTM):</span>
              <span className="text-slate-200 font-semibold">{fundamental.revenue}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Revenue Growth:</span>
              <span className="text-emerald-500 font-semibold">+{fundamental.revenueGrowth}%</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>EPS:</span>
              <span className="text-slate-200 font-semibold">${fundamental.eps}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>EPS Growth:</span>
              <span className={`font-semibold ${fundamental.epsGrowth >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                {fundamental.epsGrowth >= 0 ? '+' : ''}{fundamental.epsGrowth}%
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Free Cash Flow:</span>
              <span className="text-slate-200 font-semibold">{fundamental.fcf}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Net Profit Margin:</span>
              <span className="text-slate-200 font-semibold">{fundamental.netMargin}%</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Debt-to-Equity:</span>
              <span className="text-slate-200 font-semibold">{fundamental.debtToEquity}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Cash Position:</span>
              <span className="text-slate-200 font-semibold">{fundamental.cashPosition}</span>
            </div>
          </div>
        </div>

        {/* Valuation and Technical Summary */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all text-slate-200">
          <h3 className="text-white text-xs font-mono uppercase tracking-wider mb-4 border-b border-slate-800/60 pb-2 font-semibold">Valuation & Technical indicators</h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 font-mono text-xs text-slate-400">
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>P/E Ratio:</span>
              <span className="text-slate-200 font-semibold">{fundamental.peRatio}x</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Forward P/E:</span>
              <span className="text-slate-200 font-semibold">{fundamental.forwardPe}x</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>PEG Ratio:</span>
              <span className="text-slate-200 font-semibold">{fundamental.pegRatio}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Dividend Yield:</span>
              <span className="text-slate-200 font-semibold">{fundamental.dividendYield}%</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Technical Trend:</span>
              <span className="text-blue-400 font-semibold">{fundamental.technicalTrend}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>RSI (14):</span>
              <span className={`font-semibold ${fundamental.rsi > 70 ? 'text-red-500' : fundamental.rsi < 35 ? 'text-emerald-500' : 'text-slate-200'}`}>
                {fundamental.rsi}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5 col-span-2">
              <span>Latest News Catalyst:</span>
              <span className="text-slate-400 text-[11px] leading-relaxed block pl-2 font-sans">{fundamental.newsCatalyst}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gemini AI Recommendation Box */}
      {recommendation ? (
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 shadow-lg shadow-black/10 space-y-4 text-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
            <div className="flex items-center gap-3">
              <Sparkles className="text-blue-400" size={18} />
              <div>
                <h3 className="text-white font-bold text-sm">Gemini AI Advisor Verdict</h3>
                <p className="text-[10px] text-slate-500 font-mono">Report drafted on {new Date(recommendation.analyzedAt).toLocaleTimeString()}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="font-mono text-xs text-slate-450">
                <span>Confidence Rating: </span>
                <span className="text-white font-bold">{recommendation.confidenceScore}%</span>
              </div>
              <span className={`border text-xs font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider shrink-0 ${getRatingBadgeStyle(recommendation.rating)}`}>
                {recommendation.rating}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
            <div className="space-y-3">
              <div className="bg-emerald-950/20 border border-emerald-900/50 p-3 rounded-lg text-emerald-300">
                <span className="font-mono text-emerald-450 font-bold block mb-1 uppercase text-[10px] tracking-wider">Bull Case (Catalysts)</span>
                <p className="text-slate-300 text-xs font-sans">{recommendation.bullCase}</p>
              </div>
              <div className="bg-red-950/20 border border-red-900/50 p-3 rounded-lg text-red-300">
                <span className="font-mono text-red-450 font-bold block mb-1 uppercase text-[10px] tracking-wider">Bear Case (Headwinds)</span>
                <p className="text-slate-300 text-xs font-sans">{recommendation.bearCase}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="bg-amber-950/20 border border-amber-900/50 p-3 rounded-lg text-amber-300">
                <span className="font-mono text-amber-450 font-bold block mb-1 uppercase text-[10px] tracking-wider">Known Systemic Risks</span>
                <p className="text-slate-300 text-xs font-sans">{recommendation.keyRisks}</p>
              </div>
              <div className="bg-blue-950/20 border border-blue-900/50 p-3 rounded-lg text-blue-300">
                <span className="font-mono text-blue-450 font-bold block mb-1 uppercase text-[10px] tracking-wider">Suggested Portfolio Action Plan</span>
                <p className="text-slate-300 text-xs font-sans">{recommendation.suggestedAction}</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-850/80 p-4 rounded-lg">
            <span className="font-mono text-white text-[11px] uppercase tracking-wider block mb-2 font-bold flex items-center gap-1.5">
              <BookOpen size={14} className="text-blue-400" /> Financial Analyst Reasoning
            </span>
            <p className="text-slate-300 text-xs font-sans leading-relaxed whitespace-pre-wrap">{recommendation.reasoning}</p>
          </div>

          <div className="border-t border-red-900 pt-4 text-[10px] text-red-400 font-mono leading-relaxed bg-red-950/30 p-3 rounded-lg border border-red-900/50">
            <strong>INVESTMENT ADVISORY DISCLAIMER:</strong> This AI-generated report is drafted solely for educational financial analysis purposes. It does not constitute authorized personal investment advice, tax counseling, or legal recommendations. Past pricing cycles do not guarantee tomorrow's results. Always perform independent due diligence before committing equity.
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-8 text-center text-xs font-mono space-y-4 shadow-sm text-slate-400">
          <Sparkles className="text-blue-400 mx-auto animate-pulse" size={24} />
          <p className="text-slate-400 max-w-md mx-auto">
            Review the structural ratios above. Ready to draft institutional analyst reports? Connect our Express backend to Gemini's 3.5-flash reasoning engine.
          </p>
          <button
            onClick={handleGenerateAIRecommendation}
            disabled={loading}
            className="bg-slate-800 text-blue-400 border border-slate-700 hover:border-blue-500 hover:bg-slate-750 px-4 py-2 rounded-lg font-semibold uppercase tracking-wider transition-all cursor-pointer shadow-md"
          >
            Draft Institutional Brief Now
          </button>
        </div>
      )}
    </div>
  );
}
