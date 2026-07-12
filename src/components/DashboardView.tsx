import React, { useState } from 'react';
import { Holding } from '../types';
import { TrendingUp, ArrowUpRight, ArrowDownRight, AlertTriangle, ShieldCheck, PieChart, BarChart3, Info } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart as RePieChart, Pie, Cell, Legend } from 'recharts';
import TreemapWidget from './TreemapWidget';
import DividendCalendar from './DividendCalendar';

interface DashboardViewProps {
  holdings: Holding[];
  onSelectTicker: (ticker: string) => void;
}

const BENCHMARK_DATA = [
  { name: 'Mon', Portfolio: 100, SP500: 100, Nasdaq: 100 },
  { name: 'Tue', Portfolio: 102.5, SP500: 100.8, Nasdaq: 101.2 },
  { name: 'Wed', Portfolio: 101.2, SP500: 99.4, Nasdaq: 99.1 },
  { name: 'Thu', Portfolio: 103.8, SP500: 101.1, Nasdaq: 102.3 },
  { name: 'Fri', Portfolio: 105.4, SP500: 101.9, Nasdaq: 103.1 },
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6'];

export default function DashboardView({ holdings, onSelectTicker }: DashboardViewProps) {
  const [benchmarkFilter, setBenchmarkFilter] = useState<'1W' | '1M' | 'YTD'>('1W');

  // Math totals
  const totalValue = holdings.reduce((sum, h) => sum + h.marketValue, 0);
  const totalCost = holdings.reduce((sum, h) => sum + (h.shares * h.avgCost), 0);
  const totalGainLoss = totalValue - totalCost;
  const gainLossPercent = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;
  const cashBalance = 15200.00; // Simulated cash

  // Allocation groupings
  const sectorMap: Record<string, number> = {};
  const stockMap: Record<string, number> = {};
  const riskMap: Record<string, number> = {};

  holdings.forEach(h => {
    sectorMap[h.sector] = (sectorMap[h.sector] || 0) + h.marketValue;
    stockMap[h.ticker] = (stockMap[h.ticker] || 0) + h.marketValue;
    riskMap[h.riskLevel] = (riskMap[h.riskLevel] || 0) + h.marketValue;
  });

  const sectorData = Object.entries(sectorMap).map(([name, value]) => ({ name, value }));
  const stockData = Object.entries(stockMap).map(([name, value]) => ({ name, value }));
  const riskData = Object.entries(riskMap).map(([name, value]) => ({ name, value }));

  // Check concentrations & warning triggers
  const warnings: string[] = [];
  Object.entries(stockMap).forEach(([ticker, value]) => {
    const pct = (value / totalValue) * 100;
    if (pct > 20) {
      warnings.push(`Stock Overconcentration: ${ticker} represents ${pct.toFixed(1)}% of your portfolio holdings. Ideal limit is 15%.`);
    }
  });

  Object.entries(sectorMap).forEach(([sector, value]) => {
    const pct = (value / totalValue) * 100;
    if (pct > 30) {
      warnings.push(`Sector Overconcentration: ${sector} holds ${pct.toFixed(1)}% of total equity. Diversify into alternative asset classes.`);
    }
  });

  if (warnings.length === 0) {
    warnings.push("Diversification Score: Solid. Asset weighting falls within professional hedge-fund risk models.");
  }

  return (
    <div id="dashboard-view-container" className="space-y-6 text-slate-200">
      {/* Portfolio overview statistics row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Net Asset Value */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <span className="text-slate-400 text-xs font-mono tracking-wider uppercase font-medium">Portfolio Net Value</span>
          <div className="text-2xl font-bold font-mono text-white mt-1">
            ${(totalValue + cashBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1 mt-2 text-xs text-emerald-500 font-semibold">
            <ArrowUpRight size={14} />
            <span>+$2,482.10 (Daily change)</span>
          </div>
        </div>

        {/* Invested Capital */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <span className="text-slate-400 text-xs font-mono tracking-wider uppercase font-medium">Invested Equity</span>
          <div className="text-2xl font-bold font-mono text-white mt-1">
            ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-slate-500 text-xs mt-2">Active brokerage capital</p>
        </div>

        {/* Unrealized Gain */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <span className="text-slate-400 text-xs font-mono tracking-wider uppercase font-medium">Unrealized Performance</span>
          <div className={`text-2xl font-bold font-mono mt-1 ${totalGainLoss >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            ${totalGainLoss.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className={`flex items-center gap-0.5 mt-2 text-xs font-bold ${totalGainLoss >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {totalGainLoss >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            <span>{gainLossPercent.toFixed(2)}% (All time)</span>
          </div>
        </div>

        {/* Cash Balance */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <span className="text-slate-400 text-xs font-mono tracking-wider uppercase font-medium">Cash Reserves</span>
          <div className="text-2xl font-bold font-mono text-white mt-1">
            ${cashBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-slate-500 text-xs mt-2">Plaid consolidated FDIC accounts</p>
        </div>
      </div>

      {/* Main dashboard: Chart and Warnings split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance vs S&P Area chart */}
        <div className="lg:col-span-2 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 flex flex-col justify-between hover:border-slate-700/60 transition-all">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-white font-bold text-sm">Portfolio Alpha vs. Major Benchmarks</h3>
              <p className="text-xs text-slate-400">Performance indexed from weekly start (Base 100)</p>
            </div>
            <div className="flex bg-slate-950/80 border border-slate-800/60 rounded-md p-0.5 text-xs">
              <button
                onClick={() => setBenchmarkFilter('1W')}
                className={`px-3 py-1 rounded font-mono cursor-pointer transition ${benchmarkFilter === '1W' ? 'bg-blue-600 text-white font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                1W
              </button>
              <button
                onClick={() => setBenchmarkFilter('1M')}
                className={`px-3 py-1 rounded font-mono cursor-pointer transition ${benchmarkFilter === '1M' ? 'bg-blue-600 text-white font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                1M
              </button>
              <button
                onClick={() => setBenchmarkFilter('YTD')}
                className={`px-3 py-1 rounded font-mono cursor-pointer transition ${benchmarkFilter === 'YTD' ? 'bg-blue-600 text-white font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                YTD
              </button>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={BENCHMARK_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPortfolio" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#475569" fontSize={11} tickLine={false} />
                <YAxis stroke="#475569" fontSize={11} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f1f5f9' }}
                  labelStyle={{ color: '#94a3b8', fontFamily: 'monospace' }}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px', color: '#94a3b8' }} />
                <Area type="monotone" dataKey="Portfolio" name="My Portfolio" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPortfolio)" />
                <Area type="monotone" dataKey="SP500" name="S&P 500 ETF" stroke="#10b981" strokeWidth={1} fillOpacity={0} />
                <Area type="monotone" dataKey="Nasdaq" name="Nasdaq 100" stroke="#8b5cf6" strokeWidth={1} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Portfolio Risk & Diversification Warnings */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 flex flex-col justify-between hover:border-slate-700/60 transition-all">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="text-amber-500" size={18} />
              <h3 className="text-white font-bold text-sm">Portfolio Diversification Audits</h3>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Real-time portfolio concentration scanners evaluating sector weights and equity density models.
            </p>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[220px] pr-1 terminal-scrollbar">
            {warnings.map((warning, index) => {
              const isInfo = warning.startsWith("Diversification Score:");
              return (
                <div
                  key={index}
                  className={`p-3 rounded-lg border text-xs flex gap-2.5 items-start ${
                    isInfo
                      ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-300'
                      : 'bg-amber-950/20 border-amber-900/50 text-amber-300'
                  }`}
                >
                  {isInfo ? (
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-500" />
                  ) : (
                    <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
                  )}
                  <span>{warning}</span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-800 pt-4 mt-4 text-[10px] text-slate-500 flex items-center gap-1.5 font-medium">
            <Info size={12} />
            <span>Allocations are calculated against current ticker equity weightings.</span>
          </div>
        </div>
      </div>

      {/* Equity Heatmap & Treemap */}
      <TreemapWidget holdings={holdings} onSelectTicker={onSelectTicker} />

      {/* Dividend Calendar & Income Projection */}
      <DividendCalendar holdings={holdings} onSelectTicker={onSelectTicker} />

      {/* Allocation breakdown visualizer row (Sector & Stock splits) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-slate-200">
        {/* Allocation by Sector */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white font-bold text-xs font-mono uppercase tracking-wider">Sector Allocation</h4>
            <PieChart size={14} className="text-slate-500" />
          </div>
          <div className="h-[180px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={sectorData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {sectorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] mt-2">
            {sectorData.map((item, index) => {
              const pct = (item.value / totalValue) * 100;
              return (
                <div key={item.name} className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  <span className="text-slate-400 truncate font-medium">{item.name}</span>
                  <span className="text-white font-mono font-bold ml-auto">{pct.toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Allocation by Stock */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white font-bold text-xs font-mono uppercase tracking-wider">Holding Densities</h4>
            <BarChart3 size={14} className="text-slate-500" />
          </div>
          <div className="h-[180px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={stockData}
                  cx="50%"
                  cy="50%"
                  innerRadius={0}
                  outerRadius={65}
                  dataKey="value"
                >
                  {stockData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-[10px] mt-2 text-center">
            {stockData.map((item, index) => {
              const pct = (item.value / totalValue) * 100;
              return (
                <button
                  key={item.name}
                  onClick={() => onSelectTicker(item.name)}
                  className="bg-slate-950/60 hover:bg-slate-800/80 p-1.5 rounded flex flex-col items-center border border-slate-800 transition-all cursor-pointer shadow-md"
                >
                  <span className="font-bold text-slate-200 font-mono">{item.name}</span>
                  <span className="text-slate-400 font-mono text-[9px] font-semibold">{pct.toFixed(0)}%</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Allocation by Risk Profile */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white font-bold text-xs font-mono uppercase tracking-wider">Risk Distribution</h4>
            <ShieldCheck size={14} className="text-slate-500" />
          </div>
          <div className="h-[180px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 4) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] mt-2">
            {riskData.map((item, index) => {
              const pct = (item.value / totalValue) * 100;
              return (
                <div key={item.name} className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[(index + 4) % COLORS.length] }}></span>
                  <span className="text-slate-400 truncate font-medium">{item.name}</span>
                  <span className="text-white font-mono font-bold ml-auto">{pct.toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
