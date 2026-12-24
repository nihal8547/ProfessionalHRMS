import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Save, Cpu, Wifi } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';

const deviceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  brand: z.enum(['ZKTECO', 'HIKVISION', 'DAHUA', 'ANVIZ', 'GENERIC_TCP']),
  connectionType: z.enum(['DIRECT_TCP_IP', 'CLOUD_PUSH_ADMS', 'REST_WEBHOOK']),
  location: z.string().optional().nullable().or(z.literal('')),
  ipAddress: z.string().optional().nullable().or(z.literal('')),
  port: z.preprocess((val) => (val === '' || val === undefined || val === null ? 4370 : Number(val)), z.number().optional()),
  commKey: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().optional()),
  serialNumber: z.string().optional().nullable().or(z.literal('')),
  apiToken: z.string().optional().nullable().or(z.literal('')),
  autoSyncEnabled: z.boolean(),
  syncIntervalMin: z.coerce.number().min(1)
});

type DeviceFormValues = z.infer<typeof deviceSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  device?: any;
}

export default function AddDeviceModal({ isOpen, onClose, onSuccess, device }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<DeviceFormValues>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      brand: 'ZKTECO',
      connectionType: 'DIRECT_TCP_IP',
      port: 4370,
      commKey: 0,
      autoSyncEnabled: true,
      syncIntervalMin: 15
    }
  });

  const connType = watch('connectionType');

  useEffect(() => {
    if (device) {
      reset({
        name: device.name || '',
        brand: device.brand || 'ZKTECO',
        connectionType: device.connectionType || 'DIRECT_TCP_IP',
        location: device.location || '',
        ipAddress: device.ipAddress || '',
        port: device.port !== undefined && device.port !== null ? Number(device.port) : 4370,
        commKey: device.commKey !== undefined && device.commKey !== null ? Number(device.commKey) : 0,
        serialNumber: device.serialNumber || '',
        apiToken: device.apiToken || '',
        autoSyncEnabled: device.autoSyncEnabled ?? true,
        syncIntervalMin: device.syncIntervalMin !== undefined && device.syncIntervalMin !== null ? Number(device.syncIntervalMin) : 15
      });
    } else {
      reset({
        name: '',
        brand: 'ZKTECO',
        connectionType: 'DIRECT_TCP_IP',
        location: '',
        ipAddress: '',
        port: 4370,
        commKey: 0,
        serialNumber: '',
        apiToken: '',
        autoSyncEnabled: true,
        syncIntervalMin: 15
      });
    }
  }, [device, isOpen, reset]);

  const onSubmit = async (data: DeviceFormValues) => {
    setIsSubmitting(true);
    try {
      if (device?.id) {
        await api.put(`/devices/${device.id}`, data);
        toast({ title: 'Success', description: 'Device updated successfully', type: 'success' });
      } else {
        await api.post('/devices', data);
        toast({ title: 'Success', description: 'Device registered successfully', type: 'success' });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save device configuration.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-background/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="bg-card w-full max-w-2xl rounded-t-2xl sm:rounded-xl border border-border shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border">
          <h2 className="text-lg sm:text-xl font-semibold">{device ? 'Edit Device' : 'Add New Device'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          <form id="device-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5 sm:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Device Label</label>
                <input {...register('name')} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. Main Entrance" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Location</label>
                <input {...register('location')} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. Doha Branch" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Brand</label>
              <select {...register('brand')} className="w-full px-3 py-2 border rounded-md bg-transparent">
                <option value="ZKTECO">ZKTeco</option>
                <option value="HIKVISION">Hikvision</option>
                <option value="DAHUA">Dahua</option>
                <option value="ANVIZ">Anviz</option>
                <option value="GENERIC_TCP">Generic TCP</option>
              </select>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Connection Type</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <label className={`flex flex-col p-4 border rounded-lg cursor-pointer ${connType === 'DIRECT_TCP_IP' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
                  <div className="flex items-center">
                    <input type="radio" value="DIRECT_TCP_IP" {...register('connectionType')} className="sr-only" />
                    <Wifi className={`w-5 h-5 mr-3 ${connType === 'DIRECT_TCP_IP' ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="font-medium text-sm">Local TCP/IP</div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 ml-8">Direct pull from local IP</p>
                </label>

                <label className={`flex flex-col p-4 border rounded-lg cursor-pointer ${connType === 'CLOUD_PUSH_ADMS' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
                  <div className="flex items-center">
                    <input type="radio" value="CLOUD_PUSH_ADMS" {...register('connectionType')} className="sr-only" />
                    <Cpu className={`w-5 h-5 mr-3 ${connType === 'CLOUD_PUSH_ADMS' ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="font-medium text-sm">Cloud Push (ADMS)</div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 ml-8">Device pushes to Server URL</p>
                </label>
              </div>
            </div>

            {/* TCP/IP Settings */}
            {connType === 'DIRECT_TCP_IP' && (
              <div className="bg-muted/30 p-4 rounded-lg space-y-4 border border-border">
                <h3 className="text-sm font-medium">TCP/IP Network Settings</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-muted-foreground">IP Address</label>
                    <input {...register('ipAddress')} className="w-full px-3 py-2 border rounded-md text-sm" placeholder="192.168.1.201" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Port</label>
                    <input type="number" {...register('port')} className="w-full px-3 py-2 border rounded-md text-sm" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Comm Key (Password)</label>
                  <input type="number" {...register('commKey')} className="w-full px-3 py-2 border rounded-md text-sm" />
                </div>
              </div>
            )}

            {/* ADMS Settings */}
            {connType === 'CLOUD_PUSH_ADMS' && (
              <div className="bg-muted/30 p-4 rounded-lg space-y-4 border border-border">
                <h3 className="text-sm font-medium">ADMS Push Settings</h3>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Device Serial Number (Required)</label>
                  <input {...register('serialNumber')} className="w-full px-3 py-2 border rounded-md text-sm" placeholder="e.g. CJG12345678" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Server Push URL (Enter this in the device)</label>
                  <input readOnly value={`${window.location.origin}/api/v1/devices/adms/cdata`} className="w-full px-3 py-2 border rounded-md text-sm bg-muted text-muted-foreground cursor-not-allowed" />
                </div>
              </div>
            )}

            <div className="flex items-center space-x-6">
              <label className="flex items-center">
                <input type="checkbox" {...register('autoSyncEnabled')} className="mr-2" />
                <span className="text-sm font-medium">Enable Auto Sync</span>
              </label>

              <div className="flex items-center space-x-2 flex-1">
                <span className="text-sm text-muted-foreground">Sync every:</span>
                <select {...register('syncIntervalMin')} className="flex-1 px-3 py-2 border rounded-md bg-transparent text-sm">
                  <option value={5}>5 Minutes</option>
                  <option value={15}>15 Minutes</option>
                  <option value={60}>1 Hour</option>
                </select>
              </div>
            </div>

          </form>
        </div>

        <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-md mr-3 text-sm font-medium hover:bg-muted">
            Cancel
          </button>
          <button form="device-form" type="submit" disabled={isSubmitting} className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium disabled:opacity-50">
            <Save className="w-4 h-4 mr-2" /> {isSubmitting ? 'Saving...' : 'Save Device'}
          </button>
        </div>
      </div>
    </div>
  );
}
