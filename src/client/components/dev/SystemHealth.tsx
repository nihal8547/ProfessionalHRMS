import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import { Button, Chip, Choices, EmptyState, Figures, IconAction, KeyValues, LoadingState, Note, Panel, SearchBox } from '@/components/ui';

const upFor = (seconds = 0) => {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} days`;
};

/** Server state and the latest server logs. Only the platform team can load it. */
export function SystemHealth() {
  const [type, setType] = useState<'error' | 'application'>('error');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<number | null>(null);

  const status = useQuery({
    queryKey: ['dev-status'],
    queryFn: async () => (await api.get('/dev/status')).data.data
  });
  const logs = useQuery({
    queryKey: ['dev-logs', type],
    queryFn: async () => ((await api.get(`/dev/logs?type=${type}&limit=100`)).data.data?.entries || []) as any[]
  });

  const refresh = () => {
    status.refetch();
    logs.refetch();
  };

  const entries = (logs.data || []).filter((log) =>
    (typeof log === 'string' ? log : JSON.stringify(log)).toLowerCase().includes(search.toLowerCase())
  );

  const copy = (entry: any, index: number) => {
    navigator.clipboard.writeText(JSON.stringify(entry, null, 2));
    setCopied(index);
    setTimeout(() => setCopied(null), 2000);
  };

  const server = status.data?.server;
  const totals = status.data?.platformStats;

  return (
    <div className="space-y-6">
      {status.isLoading ? (
        <LoadingState />
      ) : status.isError ? (
        <Note tone="bad" action={<Button variant="outline" onClick={refresh}>Try again</Button>}>The server did not answer.</Note>
      ) : (
        <Figures
          items={[
            { value: upFor(server?.uptimeSeconds), label: 'Server running for' },
            { value: server?.dbPingMs !== undefined ? `${server.dbPingMs} ms` : 'Connected', label: 'Database answers in' },
            { value: totals?.totalCompanies ?? 0, label: 'Companies' },
            { value: totals?.totalEmployees ?? 0, label: `People, ${totals?.totalUsers ?? 0} with a login` }
          ]}
        />
      )}

      <Panel
        title="Problems and logs"
        actions={<Button variant="outline" onClick={refresh} isLoading={logs.isFetching || status.isFetching}><RefreshCw className="h-4 w-4" />Refresh</Button>}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Choices label="Which logs" value={type} onChange={setType} options={[{ value: 'error', label: 'Errors' }, { value: 'application', label: 'All logs' }]} />
          <SearchBox className="min-w-[220px] flex-1" value={search} onChange={setSearch} placeholder="Search in the logs" />
        </div>
        {logs.isLoading ? (
          <LoadingState />
        ) : logs.isError ? (
          <Note tone="bad">The logs did not load.</Note>
        ) : entries.length === 0 ? (
          <EmptyState title={search ? 'Nothing matches your search' : type === 'error' ? 'No errors' : 'No logs yet'} />
        ) : (
          <ul className="divide-y divide-border">
            {entries.map((entry, index) => {
              const isObject = typeof entry === 'object' && entry !== null;
              const time = isObject ? entry.timestamp || entry['@timestamp'] : null;
              const message = isObject ? entry.message || JSON.stringify(entry) : String(entry);
              const level = String((isObject && entry.level) || (type === 'error' ? 'error' : 'info')).toLowerCase();
              return (
                <li key={index} className="flex items-start gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2.5 text-sm text-muted-foreground">
                      <Chip tone={level === 'error' ? 'bad' : level.startsWith('warn') ? 'wait' : 'neutral'}>{level}</Chip>
                      {time && new Date(time).toLocaleString('en-GB')}
                    </div>
                    <p className="whitespace-pre-wrap break-words text-sm">{message}</p>
                    {isObject && entry.stack && <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs">{entry.stack}</pre>}
                  </div>
                  <IconAction label="Copy details" onClick={() => copy(entry, index)}>
                    {copied === index ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                  </IconAction>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {server && (
        <Panel title="Memory">
          <KeyValues
            items={[
              ['Used by the server', `${server.memory?.rssMb} MB`],
              ['Working memory', `${server.memory?.heapUsedMb} of ${server.memory?.heapTotalMb} MB`],
              ['Node version', server.nodeVersion]
            ]}
          />
        </Panel>
      )}
    </div>
  );
}
