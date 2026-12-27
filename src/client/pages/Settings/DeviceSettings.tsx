import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Fingerprint, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';
import { toast } from '@/hooks/useToast';
import AddDeviceModal from './AddDeviceModal';
import PunchStreamViewer from './PunchStreamViewer';
import DeviceHelpModal from './DeviceHelpModal';
import { Button, Chip, EmptyState, IconAction, KeyValues, LoadingState, Note, PageHeader, Panel, textAction, type Tone } from '@/components/ui';

const STATE: Record<string, [Tone, string]> = {
  ONLINE: ['ok', 'Working'],
  SYNCING: ['wait', 'Bringing in punches'],
  OFFLINE: ['bad', 'Not answering'],
  ERROR: ['bad', 'Not answering'],
};
const BRAND: Record<string, string> = { ZKTECO: 'ZKTeco', HIKVISION: 'Hikvision', DAHUA: 'Dahua', ANVIZ: 'Anviz', GENERIC_TCP: 'Other (TCP)' };

export default function DeviceSettings() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [showStream, setShowStream] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const { data: devices = [], isLoading, refetch } = useQuery({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await api.get('/devices');
      return res.data.data;
    }
  });

  const activeCount = devices.filter((d: any) => d.status === 'ONLINE').length;
  const offlineCount = devices.filter((d: any) => d.status === 'OFFLINE' || d.status === 'ERROR').length;
  const broken = devices.find((d: any) => d.status === 'OFFLINE' || d.status === 'ERROR');
  const lastSync = devices.reduce((latest: Date | null, d: any) => {
    if (!d.lastSyncAt) return latest;
    const date = new Date(d.lastSyncAt);
    return !latest || date > latest ? date : latest;
  }, null);

  const handleTestConnection = async (id: string) => {
    setTestingId(id);
    try {
      const res = await api.post(`/devices/${id}/test-connection`);
      toast({ title: res.data.message, type: 'success' });
      refetch();
    } catch (error: any) {
      toast({ title: 'The device did not answer', description: error.response?.data?.message, type: 'error' });
    } finally {
      setTestingId(null);
    }
  };

  const handleSyncLogs = async (id: string) => {
    setSyncingId(id);
    try {
      const res = await api.post(`/devices/${id}/sync-now`);
      toast({ title: res.data.message, type: 'success' });
      refetch();
    } catch (error: any) {
      toast({ title: 'No punches came in', description: error.response?.data?.message, type: 'error' });
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this device? Punches already saved stay.')) {
      await api.delete(`/devices/${id}`);
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={devices.length ? `${activeCount} of ${devices.length} devices are working` : 'Punch devices'}
        description={`People punch in on these. Hours reach attendance by themselves.${lastSync ? ` Last punches came in ${format(lastSync, 'd MMMM, HH:mm')}.` : ''}`}
        actions={
          <>
            <Button variant="outline" onClick={() => setShowHelpModal(true)}>How to connect</Button>
            <Button onClick={() => { setEditingDevice(null); setShowAddModal(true); }}><Plus className="mr-2 h-4 w-4" />Add a device</Button>
          </>
        }
      />

      {broken && (
        <Note
          tone="bad"
          icon={<AlertTriangle className="h-5 w-5" />}
          action={broken.connectionType === 'DIRECT_TCP_IP' ? <Button size="sm" variant="outline" isLoading={testingId === broken.id} onClick={() => handleTestConnection(broken.id)}>Test again</Button> : undefined}
        >
          <b className="font-medium text-foreground">{broken.name}</b> is not answering{offlineCount > 1 ? `, and ${offlineCount - 1} more` : ''}. Check its power and network first.
        </Note>
      )}

      {isLoading ? <LoadingState /> : devices.length === 0 ? (
        <Panel><EmptyState title="No devices yet" action={<Button onClick={() => { setEditingDevice(null); setShowAddModal(true); }}>Add a device</Button>}>Connect a fingerprint or face machine and punches come in by themselves.</EmptyState></Panel>
      ) : (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))]">
          {devices.map((device: any) => {
            const direct = device.connectionType === 'DIRECT_TCP_IP';
            const [tone, text] = STATE[device.status] || ['neutral', device.status];
            return (
              <Panel key={device.id}>
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-soft-foreground"><Fingerprint className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{device.name}</p>
                    <p className="text-sm text-muted-foreground">{device.location || BRAND[device.brand] || device.brand}</p>
                  </div>
                  <span className="-mr-2 -mt-1 flex">
                    <IconAction label={`Edit ${device.name}`} onClick={() => { setEditingDevice(device); setShowAddModal(true); }}><Pencil /></IconAction>
                    <IconAction danger label={`Delete ${device.name}`} onClick={() => handleDelete(device.id)}><Trash2 /></IconAction>
                  </span>
                </div>
                <Chip tone={tone} className="my-3">{text}</Chip>
                <KeyValues items={[
                  ['Make', BRAND[device.brand] || device.brand],
                  ['Connection', direct ? 'Local network (TCP/IP)' : 'Cloud push (ADMS)'],
                  direct ? ['Address', `${device.ipAddress}:${device.port}`] : ['Serial number', device.serialNumber],
                  ['Last punches', device.lastSyncAt ? format(new Date(device.lastSyncAt), 'd MMM, HH:mm') : 'None yet'],
                ]} />
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {direct && (
                    <>
                      <Button size="sm" variant="outline" isLoading={syncingId === device.id} onClick={() => handleSyncLogs(device.id)}><RefreshCw className="mr-1.5 h-4 w-4" />Bring in punches</Button>
                      <Button size="sm" variant="ghost" isLoading={testingId === device.id} onClick={() => handleTestConnection(device.id)}>Test</Button>
                    </>
                  )}
                  <button type="button" className={textAction} onClick={() => setShowStream(device.id)}>Watch live</button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <AddDeviceModal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingDevice(null); }}
        onSuccess={() => refetch()}
        device={editingDevice}
      />
      <PunchStreamViewer deviceId={showStream} onClose={() => setShowStream(null)} />
      <DeviceHelpModal isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} />
    </div>
  );
}
