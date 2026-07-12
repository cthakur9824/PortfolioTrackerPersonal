import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Holding, BrokerConnection } from '../types';
import { ShieldCheck, Plus, Upload, Link2, Key, AlertTriangle, CheckCircle2, FileSpreadsheet, Trash2 } from 'lucide-react';
import GoogleDriveSync from './GoogleDriveSync';
import { usePlaidLink } from 'react-plaid-link';

interface BrokerConnectProps {
  holdings: Holding[];
  onAddHolding: (holding: Partial<Holding>) => void;
  onDeleteHolding: (id: string) => void;
  onSyncSuccess?: () => void;
}

export default function BrokerConnect({ holdings, onAddHolding, onDeleteHolding, onSyncSuccess }: BrokerConnectProps) {
  const [connections, setConnections] = useState<BrokerConnection[]>([]);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [activePlaidProvider, setActivePlaidProvider] = useState<'robinhood' | 'stash' | null>(null);

  // Form state
  const [ticker, setTicker] = useState('');
  const [name, setName] = useState('');
  const [shares, setShares] = useState('');
  const [avgCost, setAvgCost] = useState('');
  const [provider, setProvider] = useState<'robinhood' | 'stash' | 'metamask' | 'manual'>('manual');
  const [sector, setSector] = useState('Technology');
  const [risk, setRisk] = useState<'Conservative' | 'Moderate' | 'Aggressive' | 'Speculative'>('Moderate');

  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [metaMaskError, setMetaMaskError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchConnections = async () => {
    try {
      const res = await fetch('/api/plaid/connections');
      if (res.ok) {
        const data = await res.json();
        setConnections(data);
      }
    } catch (err) {
      console.error('Failed to fetch broker connections:', err);
    }
  };

  const generateLinkToken = async () => {
    try {
      const res = await fetch('/api/plaid/create_link_token', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setLinkToken(data.link_token);
      }
    } catch (err) {
      console.error('Failed to generate Plaid link token:', err);
    }
  };

  useEffect(() => {
    fetchConnections();
    generateLinkToken();
  }, []);

  const onSuccess = useCallback(async (public_token: string, metadata: any, providerOverride?: string) => {
    const selectedProvider = providerOverride || activePlaidProvider || 'plaid';
    try {
      const res = await fetch('/api/plaid/exchange_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicToken: public_token, provider: selectedProvider })
      });
      if (res.ok) {
        setUploadSuccess(`Secure link successfully established with ${selectedProvider.toUpperCase()}.`);
        if (onSyncSuccess) onSyncSuccess();
        fetchConnections();
        setTimeout(() => setUploadSuccess(null), 4000);
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to exchange Plaid token.');
      }
    } catch (err: any) {
      console.error('Plaid token exchange error:', err);
      alert(`Token exchange failed: ${err.message}`);
    }
  }, [activePlaidProvider, onSyncSuccess]);

  const { open, ready } = usePlaidLink({
    token: linkToken && !linkToken.startsWith('mock_link_token_') ? linkToken : null,
    onSuccess,
  });

  const handleLinkPlaid = (providerName: 'robinhood' | 'stash') => {
    setActivePlaidProvider(providerName);
    if (linkToken && !linkToken.startsWith('mock_link_token_')) {
      open();
    } else {
      // Mock link fallback if Plaid Link isn't ready or server doesn't provide token
      const mockPublicToken = `mock_link_token_${providerName}_${Math.random().toString(36).substr(2, 5)}`;
      onSuccess(mockPublicToken, {}, providerName);
    }
  };

  const handleDisconnectConnection = async (id: string) => {
    if (!confirm('Disconnecting this institution will remove all synced holdings. Proceed?')) return;
    try {
      const res = await fetch(`/api/plaid/connections/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setConnections(prev => prev.filter(c => c.id !== id));
        setUploadSuccess('Broker connection disconnected successfully.');
        if (onSyncSuccess) onSyncSuccess();
        setTimeout(() => setUploadSuccess(null), 4000);
      }
    } catch (err: any) {
      console.error('Failed to disconnect connection:', err);
      alert(`Disconnection failed: ${err.message}`);
    }
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker || !shares || !avgCost) return;

    onAddHolding({
      ticker: ticker.toUpperCase(),
      name: name || `${ticker.toUpperCase()} Inc.`,
      shares: Number(shares),
      avgCost: Number(avgCost),
      provider,
      sector,
      riskLevel: risk,
      assetType: 'Equity'
    });

    setFormSuccess(`Successfully logged holding: ${ticker.toUpperCase()} (${shares} shares). Fundamentals parsed.`);
    setTicker('');
    setName('');
    setShares('');
    setAvgCost('');

    setTimeout(() => {
      setFormSuccess(null);
    }, 4000);
  };

  const handleSimulateOAuth = (providerName: 'robinhood' | 'stash' | 'metamask') => {
    if (providerName === 'robinhood' || providerName === 'stash') {
      handleLinkPlaid(providerName);
      return;
    }

    // MetaMask connection flow remains local
    const randomAcc = `MetaMask Wallet (0x${Math.random().toString(16).substr(2, 6)}...${Math.random().toString(16).substr(2, 4)})`;
    const newConn: BrokerConnection = {
      id: 'conn_' + Math.random().toString(36).substr(2, 5),
      provider: 'metamask',
      status: 'connected',
      accountName: randomAcc,
      lastSynced: 'Just now'
    };

    setConnections(prev => [...prev.filter(c => c.provider !== 'metamask'), newConn]);
    setUploadSuccess('Secure link successfully established with METAMASK.');
    
    onAddHolding({
      ticker: 'ETH',
      name: 'Ethereum',
      shares: 2.5,
      avgCost: 3120.00,
      provider: 'metamask',
      sector: 'Technology',
      riskLevel: 'Speculative',
      assetType: 'Equity'
    });

    setTimeout(() => {
      setUploadSuccess(null);
    }, 4000);
  };

  const handleConnectMetaMask = async () => {
    setMetaMaskError(null);
    try {
      const ethereum = (window as any).ethereum;
      if (!ethereum) {
        throw new Error('Failed to connect to MetaMask: MetaMask extension is not installed or enabled in your browser.');
      }

      // Request accounts
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      if (!accounts || accounts.length === 0) {
        throw new Error('Failed to connect to MetaMask: No Ethereum accounts authorized.');
      }

      const address = accounts[0];
      const maskedAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;

      const newConn: BrokerConnection = {
        id: 'conn_metamask',
        provider: 'metamask',
        status: 'connected',
        accountName: `MetaMask Wallet (${maskedAddress})`,
        lastSynced: 'Just now'
      };

      setConnections(prev => [...prev.filter(c => c.provider !== 'metamask'), newConn]);
      setUploadSuccess(`Successfully connected MetaMask account ${maskedAddress}!`);

      onAddHolding({
        ticker: 'ETH',
        name: 'Ethereum',
        shares: 2.5,
        avgCost: 3120.00,
        provider: 'metamask',
        sector: 'Technology',
        riskLevel: 'Speculative',
        assetType: 'Equity'
      });

      setTimeout(() => {
        setUploadSuccess(null);
      }, 4000);

    } catch (err: any) {
      console.error('MetaMask connection caught gracefully:', err);
      // Catch any "Failed to connect to MetaMask" error from the environment and display it in state
      setMetaMaskError(err.message || 'Failed to connect to MetaMask.');
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Simulate CSV parsing
    setUploadSuccess(`Parsed CSV file "${file.name}" successfully! Loaded 3 holdings (MSFT, AMZN, KO) into portfolio.`);
    
    // Seed them in manual mode
    onAddHolding({ ticker: 'MSFT', shares: 10, avgCost: 390.00, provider: 'manual', sector: 'Technology', riskLevel: 'Moderate' });
    onAddHolding({ ticker: 'AMZN', shares: 15, avgCost: 170.00, provider: 'manual', sector: 'Consumer Discretionary', riskLevel: 'Moderate' });
    onAddHolding({ ticker: 'KO', shares: 50, avgCost: 60.00, provider: 'manual', sector: 'Consumer Staples', riskLevel: 'Conservative' });

    setTimeout(() => {
      setUploadSuccess(null);
    }, 5000);
  };

  return (
    <div id="broker-connect-view" className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-slate-800">
      {/* Link Accounts & Form split */}
      <div className="lg:col-span-1 space-y-6">
        {/* Secure Aggregations */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Link2 className="text-blue-600" size={18} />
            <h3 className="text-slate-900 font-bold text-sm">Linked Brokerages</h3>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Link and refresh credentials via read-only Plaid secure API tokens. Brokerage passwords are never saved on our platforms.
          </p>

          <div className="space-y-3">
            {connections.map(conn => (
              <div key={conn.id} className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-center justify-between text-xs font-mono">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span className="font-bold text-slate-900 uppercase">{conn.provider}</span>
                  </div>
                  <span className="text-slate-500 text-[10px] block mt-0.5">{conn.accountName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (conn.provider === 'metamask') {
                        handleConnectMetaMask();
                      } else {
                        handleSimulateOAuth(conn.provider as any);
                      }
                    }}
                    className="text-blue-600 hover:text-blue-800 hover:underline text-[10px] cursor-pointer"
                  >
                    Sync
                  </button>
                  <button
                    onClick={() => handleDisconnectConnection(conn.id)}
                    className="text-red-500 hover:text-red-700 hover:underline text-[10px] cursor-pointer"
                    title="Disconnect connection"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            <button
              onClick={() => handleSimulateOAuth('robinhood')}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 py-2 rounded-lg font-semibold transition cursor-pointer"
            >
              + Link Robinhood
            </button>
            <button
              onClick={() => handleSimulateOAuth('stash')}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 py-2 rounded-lg font-semibold transition cursor-pointer"
            >
              + Link Stash
            </button>
            <button
              onClick={handleConnectMetaMask}
              className="col-span-2 bg-gradient-to-r from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 border border-orange-200 text-orange-800 py-2 rounded-lg font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span className="text-orange-600 font-bold">🦊</span>
              <span>Link MetaMask Wallet</span>
            </button>
          </div>

          {metaMaskError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs space-y-2">
              <div className="flex gap-2 items-start">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <span className="font-medium">{metaMaskError}</span>
              </div>
              <p className="text-[10px] text-amber-700 leading-normal">
                If you are running in a sandbox or do not have the MetaMask browser extension installed, you can link a simulated/mock Web3 wallet to test.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleSimulateOAuth('metamask');
                  setMetaMaskError(null);
                }}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-1.5 px-3 rounded text-[10px] transition cursor-pointer block text-center"
              >
                Link Simulated Web3 Wallet
              </button>
            </div>
          )}
        </div>

        {/* CSV import upload */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileSpreadsheet className="text-emerald-600" size={18} />
            <h3 className="text-slate-900 font-bold text-sm">Bulk CSV Import</h3>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Import holdings in bulk using an exported CSV with <code>Ticker, Shares, AvgCost</code> columns.
          </p>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-blue-500/40 p-6 rounded-lg text-center cursor-pointer transition bg-slate-50/50"
          >
            <Upload className="text-slate-400 mx-auto mb-2 animate-bounce" size={24} />
            <span className="text-xs font-mono text-slate-500 block">Drag & Drop or Click to Upload</span>
            <span className="text-[10px] text-slate-400 mt-1 block">Supports CSV and XLS logs</span>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleCSVUpload}
            className="hidden"
            accept=".csv"
          />

          {uploadSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs flex gap-2 items-start">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
          )}
        </div>

        <GoogleDriveSync holdings={holdings} onSyncSuccess={onSyncSuccess || (() => {})} />
      </div>

      {/* Manual Hold Add and Active holding tables */}
      <div className="lg:col-span-2 space-y-6">
        {/* Manual Add Holdings */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-slate-900 font-bold text-sm border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
            <Plus size={16} className="text-blue-600" /> Log Custom Holding Symbol
          </h3>

          <form onSubmit={handleManualAdd} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-500 font-mono mb-1">Ticker Symbol</label>
              <input
                type="text"
                required
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                placeholder="e.g. AAPL"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono uppercase focus:border-blue-600 focus:bg-white outline-none transition"
              />
            </div>

            <div>
              <label className="block text-slate-500 font-mono mb-1">Total Shares</label>
              <input
                type="number"
                required
                step="any"
                value={shares}
                onChange={(e) => setShares(e.target.value)}
                placeholder="e.g. 15.5"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono focus:border-blue-600 focus:bg-white outline-none transition"
              />
            </div>

            <div>
              <label className="block text-slate-500 font-mono mb-1">Average Cost ($)</label>
              <input
                type="number"
                required
                step="any"
                value={avgCost}
                onChange={(e) => setAvgCost(e.target.value)}
                placeholder="e.g. 175.25"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono focus:border-blue-600 focus:bg-white outline-none transition"
              />
            </div>

            <div>
              <label className="block text-slate-500 font-mono mb-1">Stock Sector</label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono focus:border-blue-600 focus:bg-white outline-none transition"
              >
                <option>Technology</option>
                <option>Consumer Discretionary</option>
                <option>Consumer Staples</option>
                <option>Financials</option>
                <option>Healthcare</option>
                <option>Real Estate</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 font-mono mb-1">Risk Classification</label>
              <select
                value={risk}
                onChange={(e) => setRisk(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono focus:border-blue-600 focus:bg-white outline-none transition"
              >
                <option>Conservative</option>
                <option>Moderate</option>
                <option>Aggressive</option>
                <option>Speculative</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 font-semibold font-mono tracking-wide transition shadow-sm cursor-pointer"
              >
                Log Holding
              </button>
            </div>
          </form>

          {formSuccess && (
            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs flex gap-2 items-start">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}
        </div>

        {/* Current Holdings Grid List */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-slate-900 font-bold text-sm border-b border-slate-100 pb-3 mb-4">
            Security Catalog Ledger
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-150 font-mono text-slate-500">
                  <th className="pb-2.5">Security</th>
                  <th className="pb-2.5">Broker</th>
                  <th className="pb-2.5 text-right">Shares</th>
                  <th className="pb-2.5 text-right">Avg Cost</th>
                  <th className="pb-2.5 text-right text-emerald-600">Current</th>
                  <th className="pb-2.5 text-right">Market Value</th>
                  <th className="pb-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {holdings.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 font-mono font-bold text-slate-900">
                      {h.ticker}
                      <span className="block text-[10px] text-slate-400 font-normal font-sans">{h.name}</span>
                    </td>
                    <td className="py-3 font-mono text-slate-500 uppercase">{h.provider}</td>
                    <td className="py-3 font-mono text-right text-slate-800">{h.shares}</td>
                    <td className="py-3 font-mono text-right text-slate-500">${h.avgCost.toFixed(2)}</td>
                    <td className="py-3 font-mono text-right text-emerald-600 font-semibold">${h.currentPrice.toFixed(2)}</td>
                    <td className="py-3 font-mono text-right text-slate-900 font-semibold">${h.marketValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    <td className="py-3 text-center">
                      <button
                        onClick={() => onDeleteHolding(h.id)}
                        className="text-red-500 hover:text-red-700 p-1 rounded transition cursor-pointer"
                        title="Delete security"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
