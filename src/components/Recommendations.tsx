import React from 'react';
import { Holding, StockRecommendation } from '../types';
import { ShieldCheck, TrendingUp, AlertCircle, ArrowUpRight, CheckCircle2, ListFilter, Sparkles } from 'lucide-react';

interface RecommendationsProps {
  holdings: Holding[];
  recommendations: Record<string, StockRecommendation>;
  onSelectTicker: (ticker: string) => void;
}

export default function Recommendations({ holdings, recommendations, onSelectTicker }: RecommendationsProps) {
  const ratingCounts = {
    'Strong Add': 0,
    'Add': 0,
    'Hold': 0,
    'Trim': 0,
    'Sell': 0,
    'Watchlist': 0,
  };

  Object.values(recommendations).forEach(r => {
    if (ratingCounts[r.rating] !== undefined) {
      ratingCounts[r.rating]++;
    }
  });

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'Strong Add': return 'text-emerald-700 border-emerald-300 bg-emerald-50';
      case 'Add': return 'text-teal-700 border-teal-300 bg-teal-50';
      case 'Hold': return 'text-blue-700 border-blue-300 bg-blue-50';
      case 'Trim': return 'text-amber-700 border-amber-300 bg-amber-50';
      case 'Sell': return 'text-red-700 border-red-300 bg-red-50';
      default: return 'text-purple-700 border-purple-300 bg-purple-50';
    }
  };

  const analyzedTickers = Object.keys(recommendations);

  return (
    <div id="recommendations-view" className="space-y-6 text-slate-800">
      {/* Overview Statistics counters */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {Object.entries(ratingCounts).map(([rating, count]) => (
          <div key={rating} className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
            <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider block">{rating}</span>
            <span className="text-xl font-bold font-mono text-slate-900 mt-1 block">{count}</span>
          </div>
        ))}
      </div>

      {/* Main recommendation database */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-slate-900 font-bold text-sm flex items-center gap-2">
              <Sparkles className="text-blue-600" size={16} /> Active AI Analyst Recommendations Ledger
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Tactical ratings generated using Gemini multi-perspective valuation reasoning.</p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Analyzed: <span className="text-slate-900 font-bold">{analyzedTickers.length}</span> / {holdings.length}
          </span>
        </div>

        {analyzedTickers.length === 0 ? (
          <div className="text-center py-12 text-slate-500 space-y-4">
            <ListFilter className="mx-auto text-blue-600/40 animate-pulse" size={40} />
            <h4 className="text-slate-900 font-bold text-sm">No Recommendations Drafted</h4>
            <p className="text-xs max-w-sm mx-auto text-slate-500">
              Open the <strong>Holdings Analyzer</strong> tab, select any ticker symbol (e.g. MSFT or NVDA), and click "Generate AI Recommendation" to run Gemini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {Object.values(recommendations).map(rec => {
              const holding = holdings.find(h => h.ticker === rec.ticker);
              return (
                <div
                  key={rec.ticker}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between hover:border-slate-300 transition shadow-sm"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-slate-900 text-sm">{rec.ticker}</span>
                          <span className="text-slate-500 font-mono text-[10px]">{holding?.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">Confidence Level: {rec.confidenceScore}%</div>
                      </div>

                      <span className={`border text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider ${getRatingColor(rec.rating)}`}>
                        {rec.rating}
                      </span>
                    </div>

                    {/* Progress slider representing confidence */}
                    <div className="w-full bg-slate-200 rounded-full h-1 mt-2 overflow-hidden">
                      <div className="bg-blue-600 h-1" style={{ width: `${rec.confidenceScore}%` }}></div>
                    </div>

                    <div className="mt-4 space-y-2 text-xs leading-relaxed">
                      <div className="bg-white p-2.5 rounded border border-slate-150 shadow-xs">
                        <span className="font-mono text-emerald-700 font-bold block text-[9px] uppercase tracking-wider mb-0.5">Bull Case</span>
                        <p className="text-slate-700 text-xs font-sans">{rec.bullCase}</p>
                      </div>
                      <div className="bg-white p-2.5 rounded border border-slate-150 shadow-xs">
                        <span className="font-mono text-red-700 font-bold block text-[9px] uppercase tracking-wider mb-0.5">Bear Case</span>
                        <p className="text-slate-700 text-xs font-sans">{rec.bearCase}</p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-3 mt-4 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-600 text-[10px]">Action: {rec.suggestedAction}</span>
                    <button
                      onClick={() => onSelectTicker(rec.ticker)}
                      className="text-blue-600 hover:text-blue-800 flex items-center gap-1 transition font-semibold"
                    >
                      Open Full Detail <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Advisory notes */}
      <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3 text-xs leading-relaxed text-blue-800">
        <ShieldCheck className="text-blue-600 shrink-0 mt-0.5" size={16} />
        <div>
          <strong>Automated Risk Adjuster:</strong> These ratings are computed using a multi-variable agent framework evaluating absolute valuations, FCF safety margins, and MACD indicators against user cost basis variables. Recommended reallocations should be matched with secondary tax-loss harvesting models.
        </div>
      </div>
    </div>
  );
}
