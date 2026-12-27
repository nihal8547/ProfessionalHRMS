import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Cpu, Wifi } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Button, Dialog, Field, inputClass } from '@/components/ui';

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
        toast({ title: 'Device saved', type: 'success' });
      } else {
        await api.post('/devices', data);
        toast({ title: 'Device added', type: 'success' });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      toast({
        title: 'Not saved',
        description: error.response?.data?.message || 'Failed to save device configuration.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog wide
      onClose={onClose}
      title={device ? 'Change this device' : 'Add a device'}
      footer={
            <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" form="device-form" isLoading={isSubmitting}>{device ? 'Save changes' : 'Add device'}</Button>
            </>
          }
    >
        

        <form id="device-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5 sm:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Name" error={errors.name?.message}><input {...register('name')} className={inputClass} placeholder="e.g. Main Entrance" /></Field>
              <Field label="Where is it?"><input {...register('location')} className={inputClass} placeholder="e.g. Doha Branch" /></Field>
            </div>

            <Field label="Make"><select {...register('brand')} className={inputClass}>
                <option value="ZKTECO">ZKTeco</option>
                <option value="HIKVISION">Hikvision</option>
                <option value="DAHUA">Dahua</option>
                <option value="ANVIZ">Anviz</option>
                <option value="GENERIC_TCP">Generic TCP</option>
              </select></Field>

            <div className="space-y-3">
              <label className="text-sm font-medium">How does it connect?</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <label className={`flex flex-col p-4 border rounded-lg cursor-pointer ${connType === 'DIRECT_TCP_IP' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
                  <div className="flex items-center">
                    <input type="radio" value="DIRECT_TCP_IP" {...register('connectionType')} className="sr-only" />
                    <Wifi className={`w-5 h-5 mr-3 ${connType === 'DIRECT_TCP_IP' ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="font-medium text-sm">Local network (TCP/IP)</div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 ml-8">The app reads the device on your own network</p>
                </label>

                <label className={`flex flex-col p-4 border rounded-lg cursor-pointer ${connType === 'CLOUD_PUSH_ADMS' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
                  <div className="flex items-center">
                    <input type="radio" value="CLOUD_PUSH_ADMS" {...register('connectionType')} className="sr-only" />
                    <Cpu className={`w-5 h-5 mr-3 ${connType === 'CLOUD_PUSH_ADMS' ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="font-medium text-sm">Cloud Push (ADMS)</div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 ml-8">The device sends punches over the internet</p>
                </label>
              </div>
            </div>

            {/* TCP/IP Settings */}
            {connType === 'DIRECT_TCP_IP' && (
              <div className="bg-muted/30 p-4 rounded-lg space-y-4 border border-border">
                <h3 className="text-sm font-medium">Network</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <Field label="Address on the network" className="sm:col-span-2"><input {...register('ipAddress')} className={inputClass} placeholder="192.168.1.201" /></Field>
                  <Field label="Port"><input type="number" {...register('port')} className={inputClass} /></Field>
                </div>
                <Field label="Device password (Comm Key)"><input type="number" {...register('commKey')} className={inputClass} /></Field>
              </div>
            )}

            {/* ADMS Settings */}
            {connType === 'CLOUD_PUSH_ADMS' && (
              <div className="bg-muted/30 p-4 rounded-lg space-y-4 border border-border">
                <h3 className="text-sm font-medium">Cloud push</h3>
                <Field label="Device Serial Number (Required)"><input {...register('serialNumber')} className={inputClass} placeholder="e.g. CJG12345678" /></Field>
                <Field label="Server Push URL (Enter this in the device)"><input readOnly value={`${window.location.origin}/api/v1/devices/adms/cdata`} className={inputClass} /></Field>
              </div>
            )}

            <div className="flex items-center space-x-6">
              <label className="flex items-center">
                <input type="checkbox" {...register('autoSyncEnabled')} className="mr-2" />
                <span className="text-sm font-medium">Enable Auto Sync</span>
              </label>

              <div className="flex items-center space-x-2 flex-1">
                <span className="text-sm text-muted-foreground">Sync every:</span>
                <select {...register('syncIntervalMin')} className="flex-1 px-3 py-2 border rounded-md bg-card text-sm">
                  <option value={5}>5 Minutes</option>
                  <option value={15}>15 Minutes</option>
                  <option value={60}>1 Hour</option>
                </select>
              </div>
            </div>

          </form>
    </Dialog>
  );
}
