import React from 'react';
import { Treemap, ResponsiveContainer, Tooltip } from 'recharts';
import { Holding } from '../types';
import { LayoutGrid, Info, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface TreemapWidgetProps {
  holdings: Holding[];
  onSelectTicker: (ticker: string) => void;
}

interface TreemapNode {
  name: string;
  ticker: string;
  value: number;
  marketValue: number;
  dailyChangePercent: number;
  sector: string;
  [key: string]: any;
}

export default function TreemapWidget({ holdings, onSelectTicker }: TreemapWidgetProps) {
  // Map holdings to the format expected by Recharts Treemap
  const treemapData: TreemapNode[] = holdings
    .map(h => ({
      name: h.ticker,
      ticker: h.ticker,
      value: h.marketValue, // Recharts uses 'value' to calculate area
      marketValue: h.marketValue,
      dailyChangePercent: h.dailyChangePercent || 0,
      sector: h.sector
    }))
    .sort((a, b) => b.marketValue - a.marketValue);

  // Custom tooltips
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: TreemapNode = payload[0].payload;
      const isPositive = data.dailyChangePercent >= 0;
      return (
        <div id={`tooltip-${data.ticker}`} className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs max-w-xs">
          <div className="flex justify-between items-center gap-4 mb-1">
            <span className="font-bold text-slate-950 text-sm font-mono">{data.ticker}</span>
            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded uppercase font-medium">{data.sector}</span>
          </div>
          <div className="space-y-1 text-slate-600">
            <div className="flex justify-between gap-6">
              <span>Market Value:</span>
              <span className="font-semibold text-slate-900 font-mono">
                ${data.marketValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between gap-6 items-center">
              <span>Daily Change:</span>
              <span className={`font-bold font-mono flex items-center gap-0.5 ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {isPositive ? '+' : ''}{data.dailyChangePercent.toFixed(2)}%
              </span>
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-slate-100 text-[9px] text-slate-400 font-medium italic text-center">
            Click cell to trigger deep fundamental audit
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom cell renderer inside the SVG canvas
  const CustomTreemapCell = (props: any) => {
    const { x, y, width, height } = props;

    // Safely extract from props or nested payload
    const ticker = props.ticker || props.payload?.ticker || props.name || '';
    const dailyChangePercent = props.dailyChangePercent !== undefined 
      ? props.dailyChangePercent 
      : (props.payload?.dailyChangePercent ?? 0);
    const marketValue = props.marketValue !== undefined 
      ? props.marketValue 
      : (props.payload?.marketValue ?? 0);

    if (width < 20 || height < 15) return null;

    // Define multi-tier color-coding schema
    let fillColor = '#f8fafc'; // Default fallback
    let textColor = '#0f172a';
    let borderColor = '#cbd5e1';

    if (dailyChangePercent >= 2.0) {
      fillColor = '#10b981'; // Deep emerald
      textColor = '#ffffff';
      borderColor = '#047857';
    } else if (dailyChangePercent > 0.5) {
      fillColor = '#a7f3d0'; // Mint / pastel green
      textColor = '#064e3b';
      borderColor = '#34d399';
    } else if (dailyChangePercent >= 0) {
      fillColor = '#e6fcf5'; // Softest green
      textColor = '#083344';
      borderColor = '#a7f3d0';
    } else if (dailyChangePercent > -0.5) {
      fillColor = '#f1f5f9'; // Slate-100 neutral
      textColor = '#334155';
      borderColor = '#e2e8f0';
    } else if (dailyChangePercent >= -2.0) {
      fillColor = '#fee2e2'; // Soft pastel red
      textColor = '#7f1d1d';
      borderColor = '#fca5a5';
    } else {
      fillColor = '#ef4444'; // Deep crimson red
      textColor = '#ffffff';
      borderColor = '#b91c1c';
    }

    return (
      <g 
        onClick={() => onSelectTicker(ticker)}
        className="cursor-pointer group select-none"
      >
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: fillColor,
            stroke: '#ffffff',
            strokeWidth: 1.5,
            transition: 'opacity 0.2s ease',
          }}
          className="hover:opacity-90 active:scale-[0.98]"
          rx={4}
          ry={4}
        />
        {width > 42 && height > 28 ? (
          <text
            x={x + width / 2}
            y={y + height / 2 - (height > 40 ? 4 : 0)}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={textColor}
            style={{ fontSize: width > 60 ? '12px' : '10px', fontWeight: '800', fontFamily: 'monospace' }}
          >
            {ticker}
          </text>
        ) : null}
        {width > 55 && height > 42 ? (
          <text
            x={x + width / 2}
            y={y + height / 2 + 10}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={textColor}
            style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', opacity: 0.9 }}
          >
            {dailyChangePercent >= 0 ? '+' : ''}
            {dailyChangePercent.toFixed(1)}%
          </text>
        ) : null}
      </g>
    );
  };

  return (
    <div id="treemap-widget-container" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center gap-2">
            <LayoutGrid className="text-blue-600" size={18} />
            <h3 className="text-slate-900 font-bold text-sm">Portfolio Heatmap & Market Weighting</h3>
          </div>
          <div className="text-[10px] text-slate-400 font-mono font-medium flex items-center gap-1">
            <Info size={12} />
            <span>Interactive Treemap</span>
          </div>
        </div>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          The relative size of each tile indicates absolute market valuation. Color scaling represents single-session performance metrics.
        </p>
      </div>

      {/* Main Treemap canvas */}
      <div className="h-[280px] w-full bg-slate-50 border border-slate-100 rounded-lg overflow-hidden p-2">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={treemapData}
            dataKey="value"
            aspectRatio={4 / 3}
            stroke="#fff"
            content={<CustomTreemapCell />}
          >
            <Tooltip content={<CustomTooltip />} />
          </Treemap>
        </ResponsiveContainer>
      </div>

      {/* Legenda color metrics scale */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500">
          <span className="font-medium">Performance Key:</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#ef4444] border border-red-700"></span>
              <span className="font-mono font-semibold text-slate-700">&lt; -2.0%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#fee2e2] border border-red-200"></span>
              <span className="font-mono font-semibold text-slate-700">-2.0% to 0%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#f1f5f9] border border-slate-200"></span>
              <span className="font-mono font-semibold text-slate-700">Neutral</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#a7f3d0] border border-emerald-200"></span>
              <span className="font-mono font-semibold text-slate-700">0% to +2.0%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#10b981] border border-emerald-700"></span>
              <span className="font-mono font-semibold text-slate-700">&gt; +2.0%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
