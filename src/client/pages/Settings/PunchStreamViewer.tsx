import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, CheckCircle2, Clock, Terminal } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';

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
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-background border-l shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-300">
      <div className="flex items-center justify-between p-4 border-b bg-muted/30">
        <div className="flex items-center">
          <Terminal className="w-5 h-5 mr-2 text-primary" />
          <h2 className="font-semibold">Live Punch Stream</h2>
        </div>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-muted">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-black text-green-500 font-mono text-xs">
        {isLoading ? (
          <div className="animate-pulse">Waiting for punch stream...</div>
        ) : logs.length === 0 ? (
          <div className="text-gray-500">No recent logs found on this device.</div>
        ) : (
          <div className="space-y-2">
            {logs.map((log: any) => (
              <div key={log.id} className="flex flex-col border-b border-green-900/50 pb-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-green-300">[{format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}]</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${log.isProcessed ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'}`}>
                    {log.isProcessed ? 'PROCESSED' : 'PENDING'}
                  </span>
                </div>
                <div className="flex justify-between items-center pl-2 border-l border-green-800">
                  <div className="flex space-x-4">
                    <span>
                      <span className="text-green-700">USER:</span> {log.deviceUserId} 
                      {log.employee && <span className="text-gray-400"> ({log.employee.firstName} {log.employee.lastName})</span>}
                    </span>
                    <span>
                      <span className="text-green-700">TYPE:</span> {log.punchType}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <div className="p-3 border-t bg-black text-gray-500 text-[10px] text-center border-t-gray-800">
        Auto-refreshing every 5 seconds
      </div>
    </div>
  );
}
