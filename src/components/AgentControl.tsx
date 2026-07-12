import React, { useState, useEffect } from 'react';
import { AgentRunLog } from '../types';
import { Play, Slack, Settings, RefreshCw, Send, CheckCircle2, AlertTriangle, HelpCircle, Terminal } from 'lucide-react';

interface AgentControlProps {
  onTriggerAgent: (webhookUrl: string) => Promise<any>;
}

export default function AgentControl({ onTriggerAgent }: AgentControlProps) {
  const [webhookUrl, setWebhookUrl] = useState('');
  const [channelName, setChannelName] = useState('#portfolio-alerts');
  const [logs, setLogs] = useState<AgentRunLog[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [testSuccess, setTestSuccess] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [lastBriefResult, setLastBriefResult] = useState<any | null>(null);

  // Load logs on mounting and when run completes
  const loadLogs = async () => {
    try {
      const res = await fetch('/api/agent/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Error fetching agent log stream:', err);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleTestSlack = async () => {
    if (!webhookUrl) {
      setTestError('Please configure a valid Slack Webhook URL in the integration field first.');
      return;
    }
    setTestSuccess(null);
    setTestError(null);
    setIsRunning(true);
    try {
      const res = await fetch('/api/slack/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTestSuccess('Slack Communication Channel Verified! Check your Slack workspace for a welcome message.');
        loadLogs();
      } else {
        throw new Error(data.error || 'Slack webhook rejected request payload.');
      }
    } catch (err: any) {
      setTestError(`Slack Dispatch Denied: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleTriggerAgentNow = async () => {
    setTestSuccess(null);
    setTestError(null);
    setIsRunning(true);
    try {
      const result = await onTriggerAgent(webhookUrl);
      setLastBriefResult(result);
      if (webhookUrl && result.slackSent) {
        setTestSuccess(`Automated Bloomberg Morning Brief drafted by Gemini & posted to Slack channel successfully!`);
      } else {
        setTestSuccess('Daily Analyst Agent cycle completed successfully (In-App Output generated below). Specify a Slack Webhook to stream this automatically to Slack.');
      }
      await loadLogs();
    } catch (err: any) {
      setTestError(`Agent Cycle Panicked: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const getLogStatusBadge = (status: string) => {
    switch (status) {
      case 'success': return 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
      case 'error': return 'bg-red-500/20 text-red-300 border border-red-500/30';
      case 'running': return 'bg-blue-500/20 text-blue-300 border border-blue-500/30';
      default: return 'bg-slate-800 text-slate-400 border border-slate-700';
    }
  };

  return (
    <div id="agent-control-view" className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-slate-200">
      {/* Slack Integration Form and Agent trigger */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Slack className="text-[#e01e5a]" size={18} />
            <h3 className="text-white font-bold text-sm">Slack Webhook Setup</h3>
          </div>

          <p className="text-xs text-slate-450 leading-relaxed">
            Link an incoming Slack Webhook to dispatch automated Bloomberg-style portfolio intelligence briefs to your Slack team workspace daily at 11:00 AM.
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-450 font-mono mb-1 font-medium">Slack Webhook URL</label>
              <input
                type="text"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="Enter incoming Slack Webhook URL (https://hooks.slack.com/services/...)"
                className="w-full bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:bg-slate-950 outline-none transition"
              />
            </div>

            <div>
              <label className="block text-slate-450 font-mono mb-1 font-medium">Target Channel Name</label>
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="#portfolio-alerts"
                className="w-full bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:bg-slate-950 outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleTestSlack}
              disabled={isRunning || !webhookUrl}
              className="bg-slate-800/85 hover:bg-slate-700/85 text-xs font-semibold text-slate-300 hover:text-white border border-slate-700/80 rounded-lg py-2.5 flex items-center justify-center gap-1.5 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send size={12} />
              Test Connection
            </button>
            <button
              onClick={handleTriggerAgentNow}
              disabled={isRunning}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg py-2.5 flex items-center justify-center gap-1.5 transition shadow-md shadow-blue-500/10 disabled:opacity-50 cursor-pointer border border-transparent"
            >
              {isRunning ? <RefreshCw className="animate-spin" size={12} /> : <Play size={12} />}
              Run Agent Now
            </button>
          </div>

          {testSuccess && (
            <div className="p-3 bg-emerald-950/20 border border-emerald-900/50 rounded-lg text-emerald-300 text-xs flex gap-2 items-start shadow-xs">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{testSuccess}</span>
            </div>
          )}

          {testError && (
            <div className="p-3 bg-red-950/20 border border-red-900/50 rounded-lg text-red-300 text-xs flex gap-2 items-start shadow-xs">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{testError}</span>
            </div>
          )}
        </div>

        {/* Schedule properties info */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all space-y-3 text-xs leading-relaxed">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <Settings className="text-blue-400" size={16} />
            <span className="font-bold text-white text-xs">Scheduler Properties</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400 space-y-1.5">
            <div className="flex justify-between border-b border-slate-900/60 pb-1">
              <span>Cron Expression:</span>
              <span className="text-slate-200 font-semibold">0 11 * * 1-5</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1">
              <span>Schedule Frequency:</span>
              <span className="text-slate-200 font-semibold">Mon - Fri at 11:00 AM</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1">
              <span>Target Time Zone:</span>
              <span className="text-slate-200 font-semibold">America/New_York (EST)</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1">
              <span>Target API Trigger:</span>
              <span className="text-slate-200 font-semibold">/api/agent/trigger</span>
            </div>
          </div>
        </div>
      </div>

      {/* Logging output and Slack markdown preview */}
      <div className="lg:col-span-2 space-y-6">
        {/* Run logs Terminal block */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 flex flex-col h-[320px] hover:border-slate-700/60 transition-all">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Terminal className="text-blue-400" size={16} />
              <h3 className="text-white font-bold text-sm">Agent Activity Logs</h3>
            </div>
            <button
              onClick={loadLogs}
              className="text-xs text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1 transition cursor-pointer"
            >
              <RefreshCw size={12} /> Refresh Stream
            </button>
          </div>

          <div className="flex-1 bg-slate-950/80 border border-slate-900 text-slate-100 rounded-lg p-4 overflow-y-auto font-mono text-[11px] space-y-2.5 terminal-scrollbar">
            {logs.length === 0 ? (
              <p className="text-slate-500 italic text-center py-16">Waiting for portfolio agent activities to log...</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="border-b border-slate-900 pb-2 last:border-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span className="text-slate-100 font-semibold">{log.event}</span>
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${getLogStatusBadge(log.status)}`}>
                      {log.status}
                    </span>
                  </div>
                  <p className="text-emerald-400/90 font-medium pl-2">{log.details}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live brief preview */}
        {lastBriefResult && (
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg shadow-black/10 hover:border-slate-700/60 transition-all">
            <h4 className="text-white font-bold text-xs font-mono uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <Slack size={14} className="text-[#e01e5a]" /> Interactive Daily Briefing Preview (Slack Payload)
            </h4>
            <div className="bg-slate-950 border border-slate-850 p-4 rounded-lg text-xs leading-relaxed font-sans text-slate-200 overflow-y-auto max-h-[300px] whitespace-pre-line border-l-4 border-l-[#e01e5a]">
              <strong>📊 Bloomberg Personal Portfolio Intelligence Morning Brief</strong> (11:00 AM Run)
              <br />
              💰 <strong>Portfolio Value</strong>: ${lastBriefResult.portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <br />
              📈 <strong>Daily Gain/Loss</strong>: +${lastBriefResult.dailyChange.toFixed(2)} (+1.24%)
              <br />
              ⚔️ <strong>Relative Benchmark Alpha</strong>: Portfolio: +1.24% | S&P 500: +0.65% | Nasdaq 100: +0.92%
              <br />
              <br />
              🔍 <strong>AI Analyst Narrative Summary</strong>:
              <p className="mt-1 text-slate-300 text-xs font-serif leading-relaxed italic border-l border-slate-800 pl-3">{lastBriefResult.summary}</p>
              <br />
              <div className="text-[10px] text-slate-500 font-mono mt-2">
                _Disclaimer: Educational analysis only. Past pricing cycles do not guarantee tomorrow's results._
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
