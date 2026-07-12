import React, { useState } from 'react';
import { BookOpen, Database, Cpu, Terminal, ArrowRight, ShieldCheck, Layers } from 'lucide-react';

export default function PRDViewer() {
  const [activeTab, setActiveTab] = useState<'prd' | 'architecture' | 'schema' | 'prompts'>('prd');

  return (
    <div id="prd-viewer-container" className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      {/* Tab bar */}
      <div className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto scroller-none">
        <button
          onClick={() => setActiveTab('prd')}
          className={`flex items-center gap-2 px-5 py-4 text-xs font-mono tracking-wider uppercase border-r border-slate-200 transition-all duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'prd'
              ? 'bg-white text-blue-600 border-t-2 border-t-blue-600 font-bold'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
        >
          <BookOpen size={14} />
          1. System Specs (PRD)
        </button>
        <button
          onClick={() => setActiveTab('architecture')}
          className={`flex items-center gap-2 px-5 py-4 text-xs font-mono tracking-wider uppercase border-r border-slate-200 transition-all duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'architecture'
              ? 'bg-white text-blue-600 border-t-2 border-t-blue-600 font-bold'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
        >
          <Layers size={14} />
          2. Data Flow & Arch
        </button>
        <button
          onClick={() => setActiveTab('schema')}
          className={`flex items-center gap-2 px-5 py-4 text-xs font-mono tracking-wider uppercase border-r border-slate-200 transition-all duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'schema'
              ? 'bg-white text-blue-600 border-t-2 border-t-blue-600 font-bold'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
        >
          <Database size={14} />
          3. DB Schema (SQL)
        </button>
        <button
          onClick={() => setActiveTab('prompts')}
          className={`flex items-center gap-2 px-5 py-4 text-xs font-mono tracking-wider uppercase border-r border-slate-200 transition-all duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'prompts'
              ? 'bg-white text-blue-600 border-t-2 border-t-blue-600 font-bold'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
        >
          <Terminal size={14} />
          4. AI Prompt Design
        </button>
      </div>

      {/* Content panel */}
      <div className="p-6 text-sm text-slate-700 leading-relaxed max-h-[750px] overflow-y-auto">
        {activeTab === 'prd' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 text-slate-900 font-bold font-mono text-lg mb-2">
                <span className="text-blue-600">&gt;</span> Product Requirements Document (PRD)
              </div>
              <p className="text-slate-500 text-xs">
                Bloomberg-style personal portfolio intelligence dashboard with daily analyst reporting.
              </p>
            </div>

            <div className="border-l-2 border-blue-600 pl-4 space-y-4">
              <div>
                <h4 className="text-slate-900 font-bold text-xs font-mono uppercase tracking-wider">1. Executive Summary</h4>
                <p className="text-slate-500 mt-1 text-xs">
                  This system is designed as a secure personal wealth-tracking daemon. It aggregates holdings,
                  tracks absolute and relative historical pricing beta, runs deep financial fundamental analysis
                  via server-side Generative AI models, and triggers daily Slack briefings at 11:00 AM.
                </p>
              </div>

              <div>
                <h4 className="text-slate-900 font-bold text-xs font-mono uppercase tracking-wider">2. Core User Personas</h4>
                <ul className="list-disc list-inside text-xs text-slate-500 mt-1 space-y-1">
                  <li><strong>Active Retail Investors</strong> looking for institutional-grade financial ratio breakdowns.</li>
                  <li><strong>Busy Professionals</strong> desiring synthesized briefings delivered directly to their collaboration channels.</li>
                </ul>
              </div>

              <div>
                <h4 className="text-slate-900 font-bold text-xs font-mono uppercase tracking-wider">3. Scope Limits & Disclaimers</h4>
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 mt-1">
                  <strong>CRITICAL SECURITY BOUNDARY:</strong>
                  <ul className="list-disc list-inside mt-1 space-y-1 text-xs text-red-650">
                    <li>Read-only data connections ONLY. Absolutely no active trading or routing execution is permitted.</li>
                    <li>No investment recommendations are guaranteed. Full disclaimers must be printed.</li>
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="text-slate-900 font-bold text-xs font-mono uppercase tracking-wider mb-2">4. Key Technical Ratios Under Tracking</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-center text-xs shadow-xs">
                    <span className="block text-slate-500 font-medium">Growth</span>
                    <span className="font-bold text-slate-900">Revenue & EPS %</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-center text-xs shadow-xs">
                    <span className="block text-slate-500 font-medium">Valuation</span>
                    <span className="font-bold text-slate-900">P/E, Forward PEG</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-center text-xs shadow-xs">
                    <span className="block text-slate-500 font-medium">Liquidity</span>
                    <span className="font-bold text-slate-900">Net Margins & FCF</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-center text-xs shadow-xs">
                    <span className="block text-slate-500 font-medium">Solvency</span>
                    <span className="font-bold text-slate-900">Debt-to-Equity</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'architecture' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 text-slate-900 font-bold font-mono text-lg mb-2">
                <span className="text-blue-600">&gt;</span> System Architecture & Data Flow
              </div>
              <p className="text-slate-500 text-xs">
                Modular ingestion pipelines, cloud triggers, and AI-proxy integration endpoints.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg shadow-xs">
                <h4 className="text-slate-900 font-bold text-xs font-mono mb-2">HIGH-LEVEL RECIPIENT DATA FLOW</h4>
                <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
                  <div className="bg-white border border-slate-200 p-3 rounded text-center w-full md:w-1/4 shadow-xs">
                    <span className="block font-bold text-slate-900">1. Ingestion Broker</span>
                    <span className="text-slate-500 text-[10px]">Robinhood / Stash APIs</span>
                  </div>
                  <ArrowRight className="hidden md:block text-slate-400" size={16} />
                  <div className="bg-white border border-slate-200 p-3 rounded text-center w-full md:w-1/4 shadow-xs">
                    <span className="block font-bold text-slate-900">2. Storage Layer</span>
                    <span className="text-slate-500 text-[10px]">PostgreSQL RDS Instance</span>
                  </div>
                  <ArrowRight className="hidden md:block text-slate-400" size={16} />
                  <div className="bg-white border border-slate-200 p-3 rounded text-center w-full md:w-1/4 shadow-xs">
                    <span className="block font-bold text-slate-900">3. Analysis Proxy</span>
                    <span className="text-slate-500 text-[10px]">Gemini 3.5 AI Engine</span>
                  </div>
                  <ArrowRight className="hidden md:block text-slate-400" size={16} />
                  <div className="bg-white border border-slate-200 p-3 rounded text-center w-full md:w-1/4 shadow-xs">
                    <span className="block font-bold text-slate-900">4. Dispatch Slack</span>
                    <span className="text-slate-500 text-[10px]">Outgoing Slack Hook</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-slate-900 font-bold text-xs font-mono uppercase tracking-wider mb-2">Production Deployment Stack</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg shadow-xs">
                    <span className="text-blue-600 font-mono font-bold block mb-1">FRONTEND & INTERACTIVITY</span>
                    <ul className="list-disc list-inside space-y-1 text-slate-600">
                      <li>React 19 framework styled with Tailwind CSS utility classes.</li>
                      <li>Recharts high-performance interactive SVG charting framework.</li>
                      <li>Lucide-React unified typography iconography.</li>
                    </ul>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg shadow-xs">
                    <span className="text-blue-600 font-mono font-bold block mb-1">BACKEND & SCHEDULING</span>
                    <ul className="list-disc list-inside space-y-1 text-slate-600">
                      <li>Express.js server with TypeScript compilation.</li>
                      <li>Google Cloud Scheduler triggering serverless endpoints.</li>
                      <li>Server-side lazy client-initialization of @google/genai SDK.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schema' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 text-slate-900 font-bold font-mono text-lg mb-2">
                <span className="text-blue-600">&gt;</span> PostgreSQL DDL Schema Structure
              </div>
              <p className="text-slate-500 text-xs">
                Structured database schema design supporting robust portfolio analytics and historical snapshotting.
              </p>
            </div>

            <pre className="bg-slate-950 border border-slate-800 p-4 rounded-lg font-mono text-[11px] text-emerald-400 overflow-x-auto max-h-[400px]">
{`-- Users Profile Store
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Broker Credentials / OAuth Tokens (Securely Encrypted)
CREATE TABLE broker_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL, -- 'robinhood', 'stash'
  status VARCHAR(50) DEFAULT 'connected',
  account_name VARCHAR(100),
  encrypted_credentials TEXT,
  last_synced_at TIMESTAMP WITH TIME ZONE
);

-- Portfolio Holdings Current Inventory
CREATE TABLE holdings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  broker_connection_id UUID REFERENCES broker_connections(id) ON DELETE SET NULL,
  ticker VARCHAR(10) NOT NULL,
  company_name VARCHAR(150),
  shares NUMERIC(15, 6) NOT NULL,
  avg_cost NUMERIC(15, 4) NOT NULL,
  sector VARCHAR(100),
  risk_level VARCHAR(50),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Financial Fundamentals Cache Table
CREATE TABLE stock_fundamentals (
  ticker VARCHAR(10) PRIMARY KEY,
  revenue_ttm VARCHAR(50),
  revenue_growth_pct NUMERIC(6, 2),
  eps_ttm NUMERIC(10, 4),
  eps_growth_pct NUMERIC(6, 2),
  fcf_ttm VARCHAR(50),
  net_margin_pct NUMERIC(6, 2),
  debt_to_equity NUMERIC(6, 2),
  cash_position VARCHAR(50),
  pe_ratio NUMERIC(6, 2),
  forward_pe NUMERIC(6, 2),
  peg_ratio NUMERIC(6, 2),
  dividend_yield NUMERIC(5, 2),
  dividend_safety VARCHAR(50),
  rsi_14 NUMERIC(5, 2),
  technical_trend VARCHAR(50),
  news_catalyst TEXT,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- AI Analyst Recommendations Ledger
CREATE TABLE analyst_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticker VARCHAR(10) REFERENCES stock_fundamentals(ticker) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  rating VARCHAR(30) NOT NULL, -- 'Strong Add', 'Trim', etc.
  confidence_score INTEGER CHECK (confidence_score BETWEEN 0 AND 100),
  bull_case TEXT,
  bear_case TEXT,
  reasoning TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Daily Snapshot Ledger for Performance Graphs
CREATE TABLE daily_portfolio_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_equity NUMERIC(15, 4) NOT NULL,
  unrealized_gain_loss NUMERIC(15, 4) NOT NULL,
  cash_balance NUMERIC(15, 4) DEFAULT 0.00
);`}
            </pre>
          </div>
        )}

        {activeTab === 'prompts' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 text-slate-900 font-bold font-mono text-lg mb-2">
                <span className="text-blue-600">&gt;</span> Prompt Design & System Instructions
              </div>
              <p className="text-slate-500 text-xs">
                Structured agent prompt configuration for drafting Bloomberg-grade stock research.
              </p>
            </div>

            <div className="space-y-3">
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg shadow-xs">
                <h5 className="text-slate-900 font-bold text-xs font-mono mb-1">1. SYSTEM INSTRUCTION (ROLE)</h5>
                <p className="text-slate-600 font-sans text-xs leading-relaxed">
                  "You are an elite hedge fund strategist and Bloomberg institutional investment writer. Your tone is formal,
                  objective, and focused strictly on the capital structural elements (margins, cash flow efficiency, multiples).
                  Never formulate promises of return; output must contain standard educational finance disclaimers."
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg">
                <h5 className="text-slate-300 font-bold text-xs font-mono mb-1">2. SAMPLE CONTEXT STRING FORMAT</h5>
                <pre className="font-mono text-[11px] text-cyan-300 overflow-x-auto whitespace-pre-wrap">
{`Identify risk trends for MSFT:
- Net Margin: 34.2% (Industry average: 22%)
- Debt-to-Equity: 0.42
- PEG Ratio: 1.9 (Forward PE: 30.2)
- News Catalyst: Azure AI cloud revenues beating expectations.`}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
