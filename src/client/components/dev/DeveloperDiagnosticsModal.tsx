import React, { useState, useEffect } from 'react';
import { 
  X, AlertTriangle, Activity, Terminal, RefreshCw, Server, 
  Database, Users, Building2, CheckCircle2, Copy, Check 
} from 'lucide-react';
import api from '@/lib/api';

interface DeveloperDiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeveloperDiagnosticsModal: React.FC<DeveloperDiagnosticsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'errors' | 'status' | 'appLogs'>('errors');
  const [isLoading, setIsLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const fetchLogs = async (type: 'error' | 'application') => {
    try {
      setIsLoading(true);
      const res = await api.get(`/dev/logs?type=${type}&limit=100`);
      setLogs(res.data.data?.entries || []);
    } catch (err) {
      console.error('Failed to load logs', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStatus = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/dev/status');
      setStatus(res.data.data);
    } catch (err) {
      console.error('Failed to load system status', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'errors') fetchLogs('error');
    else if (activeTab === 'appLogs') fetchLogs('application');
    else if (activeTab === 'status') fetchStatus();
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    const text = typeof log === 'string' ? log : JSON.stringify(log);
    return text.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleCopy = (content: string, index: number) => {
    navigator.clipboard.writeText(content);
    setCopiedId(index);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border shadow-2xl rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden text-card-foreground">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">Developer Diagnostics & Error Inspector</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-mono font-medium border border-emerald-500/20">
                  admin@webbea.qa
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Inspect live server logs, unhandled errors, and database health metrics
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Controls & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-border bg-background/50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('errors')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'errors'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Error Logs</span>
            </button>
            <button
              onClick={() => setActiveTab('status')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'status'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>System & DB Health</span>
            </button>
            <button
              onClick={() => setActiveTab('appLogs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'appLogs'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>Application Logs</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== 'status' && (
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-xs bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-primary w-48"
              />
            )}
            <button
              onClick={() => {
                if (activeTab === 'errors') fetchLogs('error');
                else if (activeTab === 'appLogs') fetchLogs('application');
                else if (activeTab === 'status') fetchStatus();
              }}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
              title="Refresh"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-muted/10 font-mono text-xs">
          {isLoading ? (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span>Loading telemetry...</span>
            </div>
          ) : activeTab === 'status' ? (
            <div className="space-y-6 font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
                    <Server className="h-4 w-4 text-emerald-500" />
                    <span>Server Status</span>
                  </div>
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>{status?.server?.status || 'HEALTHY'}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">Uptime: {Math.floor((status?.server?.uptimeSeconds || 0) / 60)} mins</p>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
                    <Database className="h-4 w-4 text-primary" />
                    <span>PostgreSQL Database</span>
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {status?.server?.dbPingMs !== undefined ? `${status.server.dbPingMs} ms` : 'Connected'}
                  </div>
                  <p className="text-[11px] text-muted-foreground">Ping latency verified</p>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
                    <Building2 className="h-4 w-4 text-blue-500" />
                    <span>Tenants / Companies</span>
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {status?.platformStats?.totalCompanies ?? 0}
                  </div>
                  <p className="text-[11px] text-muted-foreground">Active corporate workspaces</p>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
                    <Users className="h-4 w-4 text-indigo-500" />
                    <span>Employees Across DB</span>
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {status?.platformStats?.totalEmployees ?? 0}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{status?.platformStats?.totalUsers ?? 0} user logins registered</p>
                </div>
              </div>

              {/* Memory & Engine Specs */}
              <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-mono">
                  <Activity className="h-4 w-4 text-primary" />
                  <span>Node.js Engine & Memory Footprint</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                    <div className="text-muted-foreground text-[11px]">RSS Memory</div>
                    <div className="font-bold text-foreground text-sm">{status?.server?.memory?.rssMb} MB</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                    <div className="text-muted-foreground text-[11px]">Heap Used</div>
                    <div className="font-bold text-foreground text-sm">{status?.server?.memory?.heapUsedMb} MB</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                    <div className="text-muted-foreground text-[11px]">Heap Total</div>
                    <div className="font-bold text-foreground text-sm">{status?.server?.memory?.heapTotalMb} MB</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                    <div className="text-muted-foreground text-[11px]">Node Version</div>
                    <div className="font-bold text-foreground text-sm">{status?.server?.nodeVersion}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2 opacity-80" />
              <p className="text-sm font-medium">No {activeTab === 'errors' ? 'error' : 'matching'} log entries found!</p>
              <p className="text-xs text-muted-foreground/70">The system is operating smoothly without recorded exceptions.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLogs.map((entry, idx) => {
                const isObj = typeof entry === 'object' && entry !== null;
                const timestamp = isObj ? (entry.timestamp || entry['@timestamp']) : null;
                const message = isObj ? (entry.message || JSON.stringify(entry)) : entry;
                const stack = isObj ? entry.stack : null;
                const jsonText = JSON.stringify(entry, null, 2);

                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-border bg-card/80 hover:bg-card transition-colors group relative"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            activeTab === 'errors'
                              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              : 'bg-primary/10 text-primary border border-primary/20'
                          }`}
                        >
                          {entry.level || (activeTab === 'errors' ? 'ERROR' : 'INFO')}
                        </span>
                        {timestamp && (
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(timestamp).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleCopy(jsonText, idx)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-opacity cursor-pointer"
                        title="Copy JSON"
                      >
                        {copiedId === idx ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    <div className="text-foreground break-words leading-relaxed whitespace-pre-wrap">
                      {message}
                    </div>

                    {stack && (
                      <pre className="mt-2 p-2.5 rounded-lg bg-black/40 text-rose-300 dark:text-rose-400 text-[11px] overflow-x-auto whitespace-pre font-mono border border-rose-500/10">
                        {stack}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

