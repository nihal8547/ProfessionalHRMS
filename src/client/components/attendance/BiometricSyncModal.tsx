import { useState } from 'react';
import { UploadCloud, Download } from 'lucide-react';
import api from '@/lib/api';
import { Button, Choices, Dialog, Field, inputClass } from '@/components/ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSyncComplete: () => void;
}

export default function BiometricSyncModal({ isOpen, onClose, onSyncComplete }: Props) {
  const [syncType, setSyncType] = useState<'DEVICE' | 'CSV'>('DEVICE');
  const [isSyncing, setIsSyncing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().toISOString().slice(0, 7) // YYYY-MM
  );
  const [syncResult, setSyncResult] = useState<{ imported: number; errors: number } | null>(null);

  if (!isOpen) return null;

  const downloadTemplate = () => {
    let csvContent = "Employee ID,First Name,Department";
    for (let i = 1; i <= 31; i++) {
      csvContent += `,${i.toString().padStart(2, '0')}`;
    }
    csvContent += "\n";
    
    // Sample Data
    csvContent += "EMP-001,John,Doctors";
    for (let i = 1; i <= 31; i++) {
      // Add random-looking times
      csvContent += ",08:00-17:00";
    }
    csvContent += "\n";

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'attendance_template_monthly.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncResult(null);

    try {
      if (syncType === 'DEVICE') {
        const res = await api.post('/attendance/sync', { source: 'BIOMETRIC_DEVICE' });
        setSyncResult({ imported: res.data?.data?.count ?? 0, errors: 0 });
      } else {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('month', selectedMonth);
        
        // Use multipart form submission for CSV/Excel
        const res = await api.post('/attendance/upload-csv', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSyncResult({ imported: res.data?.data?.count ?? 0, errors: res.data?.data?.errors || 0 });
      }
      onSyncComplete();
    } catch (e: any) {
      alert(e.response?.data?.message || 'The punches did not come in. Please try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <Dialog
      onClose={onClose}
      title={syncResult ? 'Punches are in' : 'Bring in punches'}
      description={syncResult ? undefined : 'Take them from your device, or upload a file.'}
      footer={syncResult ? <Button onClick={onClose}>Done</Button> : (
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSync} isLoading={isSyncing} disabled={syncType === 'CSV' && !file}>Bring in punches</Button>
        </>
      )}
    >
      {syncResult ? (
        <p>
          {syncResult.imported === 0 ? 'There were no new punches.' : `${syncResult.imported} records were added.`}
          {syncResult.errors > 0 && <span className="mt-2 block text-bad-foreground">{syncResult.errors} rows could not be read. Check them in the file and upload it again.</span>}
        </p>
      ) : (
        <div className="space-y-5">
          <Choices label="Where from" value={syncType} onChange={setSyncType} options={[{ value: 'DEVICE', label: 'From the device' }, { value: 'CSV', label: 'From a file' }]} />
          {syncType === 'DEVICE' && <p className="text-sm text-muted-foreground">We read the punches that your ZKTeco devices already sent and turn them into hours.</p>}
          {syncType === 'CSV' && (
            <>
              <Field label="Month in the file"><input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={inputClass} /></Field>
              <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-input p-7 text-center hover:bg-muted focus-within:border-primary">
                <UploadCloud className="h-6 w-6 text-primary" />
                <span className="font-medium">{file ? file.name : 'Choose a file'}</span>
                <span className="text-sm text-muted-foreground">CSV or Excel, one column for each day</span>
                <input type="file" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>
              <Button variant="ghost" onClick={downloadTemplate}><Download className="h-[1.125rem] w-[1.125rem]" />Download an example file</Button>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}
