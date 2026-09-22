import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Cpu, Wifi, WifiOff, RefreshCw, AlertCircle, Plus, Edit, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';
import AddDeviceModal from './AddDeviceModal';
import PunchStreamViewer from './PunchStreamViewer';
import DeviceHelpModal from './DeviceHelpModal';
import { HelpCircle } from 'lucide-react';

export default function DeviceSettings() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [showStream, setShowStream] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const { data: devices = [], refetch } = useQuery({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await api.get('/devices');
      return res.data.data;
    }
  });

  const activeCount = devices.filter((d: any) => d.status === 'ONLINE').length;
  const offlineCount = devices.filter((d: any) => d.status === 'OFFLINE' || d.status === 'ERROR').length;
  const lastSync = devices.reduce((latest: Date | null, d: any) => {
    if (!d.lastSyncAt) return latest;
    const date = new Date(d.lastSyncAt);
    return !latest || date > latest ? date : latest;
  }, null);

  const handleTestConnection = async (id: string) => {
    setTestingId(id);
    try {
      const res = await api.post(`/devices/${id}/test-connection`);
      alert(res.data.message);
      refetch();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Connection failed');
    } finally {
      setTestingId(null);
    }
  };

  const handleSyncLogs = async (id: string) => {
    setSyncingId(id);
    try {
      const res = await api.post(`/devices/${id}/sync-now`);
      alert(res.data.message);
      refetch();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Sync failed');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this device?')) {
      await api.delete(`/devices/${id}`);
      refetch();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center">
            Biometric Devices
            <button 
              onClick={() => setShowHelpModal(true)}
              className="ml-3 p-1.5 text-muted-foreground hover:text-primary bg-muted rounded-full transition-colors"
              title="How to connect devices"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
          </h1>
          <p className="text-muted-foreground mt-1">Manage attendance devices and ADMS endpoints</p>
        </div>
        <button
          onClick={() => { setEditingDevice(null); setShowAddModal(true); }}
          className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="w-4 h-4 mr-2" /> Add New Device
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card rounded-xl border border-border p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Active Devices</p>
            <div className="text-3xl font-bold mt-2 flex items-center">
              {activeCount}
              <div className="h-3 w-3 rounded-full bg-green-500 ml-3 animate-pulse"></div>
            </div>
          </div>
          <Cpu className="w-10 h-10 text-primary/20" />
        </div>
        
        <div className="bg-card rounded-xl border border-border p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Offline / Error</p>
            <div className="text-3xl font-bold mt-2 text-destructive">{offlineCount}</div>
          </div>
          <WifiOff className="w-10 h-10 text-destructive/20" />
        </div>
        
        <div className="bg-card rounded-xl border border-border p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Last Global Sync</p>
            <div className="text-xl font-semibold mt-2">
              {lastSync ? format(lastSync, 'dd MMM, HH:mm') : 'Never'}
            </div>
          </div>
          <RefreshCw className="w-10 h-10 text-blue-500/20" />
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Device</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Network / Mode</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Last Sync</th>
              <th className="text-right px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {devices.map((device: any) => (
              <tr key={device.id} className="hover:bg-muted/30">
                <td className="px-6 py-4">
                  <div className="font-medium">{device.name}</div>
                  <div className="text-xs text-muted-foreground">{device.brand} • {device.location}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center text-sm">
                    {device.connectionType === 'DIRECT_TCP_IP' ? (
                      <Wifi className="w-4 h-4 mr-2 text-blue-500" />
                    ) : (
                      <Cpu className="w-4 h-4 mr-2 text-purple-500" />
                    )}
                    {device.connectionType === 'DIRECT_TCP_IP' ? 'TCP/IP' : 'ADMS Push'}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {device.connectionType === 'DIRECT_TCP_IP' ? `${device.ipAddress}:${device.port}` : `SN: ${device.serialNumber}`}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    device.status === 'ONLINE' ? 'bg-green-100 text-green-800' :
                    device.status === 'OFFLINE' ? 'bg-gray-100 text-gray-800' :
                    device.status === 'SYNCING' ? 'bg-blue-100 text-blue-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {device.status === 'ERROR' && <AlertCircle className="w-3 h-3 mr-1" />}
                    {device.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-muted-foreground">
                  {device.lastSyncAt ? format(new Date(device.lastSyncAt), 'dd MMM yyyy HH:mm') : 'Never'}
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button 
                    onClick={() => setShowStream(device.id)}
                    className="text-xs font-medium text-blue-600 hover:text-blue-800 px-2 py-1 bg-blue-50 rounded"
                  >
                    View Stream
                  </button>
                  {device.connectionType === 'DIRECT_TCP_IP' && (
                    <>
                      <button 
                        onClick={() => handleTestConnection(device.id)}
                        disabled={testingId === device.id}
                        className="text-xs font-medium text-amber-600 hover:text-amber-800 px-2 py-1 bg-amber-50 rounded disabled:opacity-50"
                      >
                        {testingId === device.id ? 'Testing...' : 'Test'}
                      </button>
                      <button 
                        onClick={() => handleSyncLogs(device.id)}
                        disabled={syncingId === device.id}
                        className="text-xs font-medium text-primary hover:text-primary/80 px-2 py-1 bg-primary/10 rounded disabled:opacity-50"
                      >
                        {syncingId === device.id ? 'Syncing...' : 'Sync'}
                      </button>
                    </>
                  )}
                  <button onClick={() => { setEditingDevice(device); setShowAddModal(true); }} className="p-1.5 text-muted-foreground hover:text-foreground">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(device.id)} className="p-1.5 text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {devices.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                  No devices configured. Click "Add New Device" to set up your first biometric machine.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AddDeviceModal 
        isOpen={showAddModal} 
        onClose={() => { setShowAddModal(false); setEditingDevice(null); }} 
        onSuccess={() => refetch()} 
        device={editingDevice}
      />

      <PunchStreamViewer 
        deviceId={showStream} 
        onClose={() => setShowStream(null)} 
      />

      <DeviceHelpModal 
        isOpen={showHelpModal} 
        onClose={() => setShowHelpModal(false)} 
      />
    </div>
  );
}
