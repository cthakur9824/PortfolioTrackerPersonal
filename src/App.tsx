import React, { useState, useEffect, useRef } from 'react';
import { 
  Briefcase, 
  Search, 
  Sparkles, 
  Slack, 
  Link2, 
  BookOpen, 
  RefreshCw, 
  ArrowUpRight, 
  TrendingUp, 
  Settings, 
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';
import { Holding, StockRecommendation } from './types';
import DashboardView from './components/DashboardView';
import HoldingDetail from './components/HoldingDetail';
import Recommendations from './components/Recommendations';
import AgentControl from './components/AgentControl';
import BrokerConnect from './components/BrokerConnect';
import PRDViewer from './components/PRDViewer';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, googleSignIn, logout } from './lib/googleDrive';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analyzer' | 'recommendations' | 'agent' | 'broker' | 'specs'>('dashboard');
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [recommendations, setRecommendations] = useState<Record<string, StockRecommendation>>({});
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Load holdings and recommendations on mounting
  const fetchPortfolioData = async () => {
    if (!auth.currentUser && !user) return;
    setLoading(true);
    try {
      const holdingsRes = await fetch('/api/holdings');
      if (holdingsRes.ok) {
        const hData = await holdingsRes.json();
        setHoldings(hData);
      }

      const recsRes = await fetch('/api/recommendations');
      if (recsRes.ok) {
        const rData = await recsRes.json();
        setRecommendations(rData);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Set up auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (!currentUser) {
        setHoldings([]);
        setRecommendations({});
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch portfolio data when user state changes
  useEffect(() => {
    if (user) {
      fetchPortfolioData();
    }
  }, [user]);

  // Set up global fetch interceptor to append authorization token
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      
      // Only intercept local API requests
      if (url.startsWith('/api/')) {
        const currentUser = auth.currentUser || userRef.current;
        if (currentUser) {
          try {
            const idToken = await currentUser.getIdToken();
            const headers = new Headers(init?.headers || {});
            headers.set('Authorization', `Bearer ${idToken}`);
            return originalFetch(input, {
              ...init,
              headers
            });
          } catch (tokenErr) {
            console.error('Failed to append Firebase token to request:', tokenErr);
          }
        }
      }
      return originalFetch(input, init);
    };
    
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  // Handler to add a manual/broker holding
  const handleAddHolding = async (newHolding: Partial<Holding>) => {
    try {
      const res = await fetch('/api/holdings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newHolding)
      });
      if (res.ok) {
        await fetchPortfolioData();
      } else {
        const errObj = await res.json();
        alert(errObj.error || 'Failed to inject custom security.');
      }
    } catch (err: any) {
      alert(`Network error: ${err.message}`);
    }
  };

  // Handler to delete a holding
  const handleDeleteHolding = async (id: string) => {
    try {
      const res = await fetch(`/api/holdings/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchPortfolioData();
      }
    } catch (err: any) {
      alert(`Network error: ${err.message}`);
    }
  };

  // Handler when a stock-detail AI recommendations runs
  const handleAnalysisGenerated = (ticker: string, rec: StockRecommendation) => {
    setRecommendations(prev => ({
      ...prev,
      [ticker]: rec
    }));
  };

  // Handler to trigger automated Slack Brief
  const handleTriggerAgentNow = async (webhookUrl: string) => {
    const res = await fetch('/api/agent/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ webhookUrl, forceSlack: true })
    });
    if (!res.ok) {
      const errObj = await res.json();
      throw new Error(errObj.error || 'Failed to trigger automated analyst agent pipeline.');
    }
    const result = await res.json();
    
    // Refresh recommendations state since agent run updates all of them
    const recsRes = await fetch('/api/recommendations');
    if (recsRes.ok) {
      const rData = await recsRes.json();
      setRecommendations(rData);
    }

    return result;
  };

  const handleSelectTicker = (ticker: string) => {
    setSelectedTicker(ticker);
    setActiveTab('analyzer');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center font-mono">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="text-slate-400 text-sm">Initializing Secure Session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12 relative overflow-hidden font-sans">
        {/* Decorative background grid and glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(59,130,246,0.12),rgba(255,255,255,0))]"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        
        <div className="relative max-w-md w-full bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-8">
          <div className="flex flex-col items-center">
            <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-4 rounded-2xl text-white shadow-lg shadow-blue-500/20 mb-4 scale-95 hover:scale-100 transition-transform duration-300">
              <Briefcase size={32} />
            </div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-white text-2xl font-bold tracking-tight">Personal Portfolio</h2>
              <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">PRO</span>
            </div>
            <p className="text-slate-400 text-xs font-mono">Bloomberg-v1.4 Institutional Edition</p>
          </div>
          
          <div className="space-y-3">
            <p className="text-slate-300 text-sm font-medium">Connect to your workspace</p>
            <p className="text-slate-500 text-xs leading-relaxed">
              Unlock live Plaid bank syncing, automated Gemini AI analysis reports, and real-time market data tracking.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={async () => {
                try {
                  await googleSignIn();
                } catch (err: any) {
                  alert(`Authentication error: ${err.message}`);
                }
              }}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-900 font-bold px-6 py-3.5 rounded-xl transition duration-200 cursor-pointer shadow-md hover:shadow-lg transform active:scale-[0.98]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.77c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Sign in with Google
            </button>

            <button
              onClick={() => {
                setUser({
                  uid: 'mock_developer_user',
                  email: 'developer@example.com',
                  getIdToken: async () => 'mock_developer_id_token'
                } as any);
              }}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold px-6 py-3 rounded-xl transition duration-200 cursor-pointer text-xs uppercase tracking-wider font-mono shadow-sm transform active:scale-[0.98]"
            >
              Sign in with Developer Mock Account
            </button>
          </div>

          <div className="text-[10px] text-slate-600 font-mono">
            Secured via Firebase Identity Access Tokens
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b13] text-slate-100 flex flex-col antialiased relative overflow-hidden">
      {/* Decorative background grid and glowing circles */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35"></div>
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-3xl animate-pulse-glow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '3s' }}></div>

      {/* Upper Terminal Banner */}
      <header className="bg-slate-900/60 backdrop-blur-lg border-b border-slate-800/80 sticky top-0 z-50 shadow-lg shadow-black/10 text-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2.5 rounded-lg text-white shadow-md shadow-blue-500/20">
              <Briefcase size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-white font-bold text-base tracking-tight leading-none">Personal Portfolio Intelligence</h1>
                <span className="bg-slate-800 border border-slate-700 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded text-slate-350 uppercase tracking-wider">
                  Bloomberg-v1.4
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-1">Read-Only Brokerage Aggregator & Automated AI Analyst</p>
            </div>
          </div>

          {/* Quick Stats indicators */}
          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="hidden md:block bg-slate-950/80 border border-slate-800/80 rounded px-3 py-1.5">
              <span className="text-slate-500 text-[9px] uppercase tracking-wider block">Portfolio Weight</span>
              <span className="text-white font-bold font-mono">
                ${holdings.reduce((sum, h) => sum + h.marketValue, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
            <button 
              onClick={fetchPortfolioData} 
              disabled={loading}
              className="bg-slate-800/80 hover:bg-slate-700/80 border border-slate-750 p-2 rounded transition flex items-center justify-center text-slate-400 hover:text-white"
              title="Refresh holdings"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            {user && (
              <div className="flex items-center gap-2 border-l border-slate-800 pl-4 ml-1">
                <span className="text-slate-400 text-xs hidden lg:inline-block font-mono max-w-[150px] truncate" title={user.email || ''}>
                  {user.email}
                </span>
                <button
                  onClick={async () => {
                    if (confirm('Are you sure you want to sign out?')) {
                      await logout();
                    }
                  }}
                  className="bg-red-950/30 hover:bg-red-900/40 text-red-400 hover:text-red-300 border border-red-900/50 text-[10px] font-mono px-2.5 py-1.5 rounded transition cursor-pointer font-bold uppercase tracking-wider"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Structural Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8 relative z-10">
        {/* Navigation Sidebar Drawer */}
        <aside className="w-full lg:w-64 shrink-0 space-y-4">
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-4 shadow-sm space-y-1 text-slate-200">
            <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest pl-2 block mb-2 font-semibold">Control Terminal</span>
            
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono tracking-wider font-bold uppercase text-left transition cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border border-transparent shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Briefcase size={14} />
              Portfolio Dashboard
            </button>

            <button
              onClick={() => setActiveTab('analyzer')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono tracking-wider font-bold uppercase text-left transition cursor-pointer ${
                activeTab === 'analyzer'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border border-transparent shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Search size={14} />
              Securities Analyzer
            </button>

            <button
              onClick={() => setActiveTab('recommendations')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono tracking-wider font-bold uppercase text-left transition cursor-pointer ${
                activeTab === 'recommendations'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border border-transparent shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Sparkles size={14} />
              AI Recommendations
            </button>

            <button
              onClick={() => setActiveTab('agent')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono tracking-wider font-bold uppercase text-left transition cursor-pointer ${
                activeTab === 'agent'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border border-transparent shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Slack size={14} />
              Analyst Scheduled Job
            </button>

            <button
              onClick={() => setActiveTab('broker')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono tracking-wider font-bold uppercase text-left transition cursor-pointer ${
                activeTab === 'broker'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border border-transparent shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Link2 size={14} />
              Link Broker Accounts
            </button>

            <button
              onClick={() => setActiveTab('specs')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono tracking-wider font-bold uppercase text-left transition cursor-pointer ${
                activeTab === 'specs'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border border-transparent shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <BookOpen size={14} />
              Specifications Blueprint
            </button>
          </div>

          {/* Mini active list sidebar for Securities Tab shortcut */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-4 shadow-sm hidden lg:block text-slate-200">
            <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest pl-2 block mb-2 font-semibold">Shortcuts</span>
            <div className="space-y-1 max-h-[220px] overflow-y-auto scroller-none">
              {holdings.map((h) => (
                <button
                  key={h.id}
                  onClick={() => handleSelectTicker(h.ticker)}
                  className={`w-full flex items-center justify-between p-2 rounded text-left font-mono text-xs transition cursor-pointer ${
                    selectedTicker === h.ticker && activeTab === 'analyzer'
                      ? 'bg-slate-800/80 text-white font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-850/60'
                  }`}
                >
                  <span className="font-bold">{h.ticker}</span>
                  <span className={`text-[10px] font-semibold ${h.unrealizedGain >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                    {h.unrealizedGainPercent >= 0 ? '+' : ''}{h.unrealizedGainPercent.toFixed(1)}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Dynamic Center Workstation */}
        <section className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardView 
              holdings={holdings} 
              onSelectTicker={handleSelectTicker}
            />
          )}

          {activeTab === 'analyzer' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Left Column: Securities Selector Table */}
              <div className="xl:col-span-1 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-4 h-fit shadow-sm text-slate-205">
                <span className="text-slate-550 text-[10px] font-mono uppercase tracking-wider block mb-3 pb-1 border-b border-slate-800">Active Portfolio Holdings</span>
                <div className="space-y-2">
                  {holdings.map((h) => (
                    <button
                      key={h.id}
                      onClick={() => setSelectedTicker(h.ticker)}
                      className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition ${
                        selectedTicker === h.ticker
                          ? 'bg-slate-800/60 border-slate-700/80 shadow-md'
                          : 'bg-slate-950/40 border-transparent hover:border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`font-bold font-mono text-xs px-1.5 py-0.5 rounded ${selectedTicker === h.ticker ? 'bg-slate-950 text-white border border-slate-800' : 'bg-slate-800 text-slate-400'}`}>{h.ticker}</span>
                          <span className={`text-[10px] font-mono truncate max-w-[100px] ${selectedTicker === h.ticker ? 'text-slate-200 font-medium' : 'text-slate-450'}`}>{h.name}</span>
                        </div>
                        <span className={`text-[9px] font-mono block mt-1 ${selectedTicker === h.ticker ? 'text-slate-400' : 'text-slate-500'}`}>{h.shares} Shares @ ${h.avgCost.toFixed(2)}</span>
                      </div>
                      <div className="text-right font-mono text-xs">
                        <span className="text-white font-bold block">${h.marketValue.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                        <span className={`text-[10px] font-semibold ${h.unrealizedGain >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                          {h.unrealizedGainPercent >= 0 ? '+' : ''}{h.unrealizedGainPercent.toFixed(1)}%
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Column: Deep securities fundamentals analyzer */}
              <div className="xl:col-span-2">
                <HoldingDetail 
                  ticker={selectedTicker} 
                  onAnalysisGenerated={handleAnalysisGenerated}
                />
              </div>
            </div>
          )}

          {activeTab === 'recommendations' && (
            <Recommendations 
              holdings={holdings} 
              recommendations={recommendations} 
              onSelectTicker={handleSelectTicker}
            />
          )}

          {activeTab === 'agent' && (
            <AgentControl 
              onTriggerAgent={handleTriggerAgentNow}
            />
          )}

          {activeTab === 'broker' && (
            <BrokerConnect 
              holdings={holdings} 
              onAddHolding={handleAddHolding} 
              onDeleteHolding={handleDeleteHolding}
              onSyncSuccess={fetchPortfolioData}
            />
          )}

          {activeTab === 'specs' && (
            <PRDViewer />
          )}
        </section>
      </main>

      {/* Footer bar */}
      <footer className="bg-slate-950 border-t border-slate-900 py-6 text-center text-xs font-mono text-slate-550">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Bloomberg Personal Portfolio Intelligence Agent. Built with Google Cloud and Gemini AI.</p>
          <p className="mt-1 text-[10px] text-slate-600">Disclaimer: Educational resources tracking only. Past cycles are not predictive of future performance returns.</p>
        </div>
      </footer>
    </div>
  );
}
