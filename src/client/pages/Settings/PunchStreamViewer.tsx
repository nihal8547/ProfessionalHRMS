import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';
import { Chip, EmptyState, IconAction, LoadingState, plain } from '@/components/ui';

interface Props {
  deviceId: string | null;
  onClose: () => void;
}

export default function PunchStreamViewer({ deviceId, onClose }: Props) {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['device-logs', deviceId],
    queryFn: async () => {
      if (!deviceId) return [];
      const res = await api.get(`/devices/${deviceId}/raw-logs`);
      return res.data.data;
    },
    enabled: !!deviceId,
    refetchInterval: 5000 // Poll every 5s for live view
  });

  if (!deviceId) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 !m-0 flex w-full max-w-md flex-col bg-card shadow-2xl" role="dialog" aria-label="Live punches">
      <div className="flex items-start justify-between gap-3 px-6 pb-4 pt-5">
        <div>
          <h2 className="text-xl font-medium">Live punches</h2>
          <p className="text-sm text-muted-foreground">New ones show up every 5 seconds.</p>
        </div>
        <IconAction label="Close" onClick={onClose}><X /></IconAction>
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {isLoading ? <LoadingState /> : logs.length === 0 ? (
          <EmptyState title="No punches yet">Ask someone to punch on the device, then look here.</EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((log: any) => (
              <li key={log.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{log.employee ? `${log.employee.firstName} ${log.employee.lastName}` : `Unknown person, device ID ${log.deviceUserId}`}</p>
                  <p className="text-muted-foreground">{plain(log.punchType)}, {format(new Date(log.timestamp), 'd MMM, HH:mm:ss')}</p>
                </div>
                <Chip tone={log.isProcessed ? 'ok' : 'wait'}>{log.isProcessed ? 'Counted' : 'Waiting'}</Chip>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
