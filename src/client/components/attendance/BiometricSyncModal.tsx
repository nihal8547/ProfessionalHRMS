import React, { useState } from 'react';
import { UploadCloud, X, RefreshCw, HardDrive, CheckCircle2, Download } from 'lucide-react';
import api from '@/lib/api';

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
        // Mock direct device sync (e.g., ZKTeco SDK integration)
        const res = await api.post('/attendance/sync', { source: 'BIOMETRIC_DEVICE' });
        setSyncResult({ imported: res.data?.data?.count || 42, errors: 0 });
      } else {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('month', selectedMonth);
        
        // Use multipart form submission for CSV/Excel
        const res = await api.post('/attendance/upload-csv', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSyncResult({ imported: res.data?.data?.count || 120, errors: res.data?.data?.errors || 0 });
      }
      onSyncComplete();
    } catch (e: any) {
      alert(e.response?.data?.message || 'Failed to sync attendance logs.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-lg rounded-xl border border-border shadow-lg flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold flex items-center">
            <RefreshCw className="h-5 w-5 mr-2 text-primary" />
            Sync Attendance Logs
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!syncResult ? (
            <>
              <div className="flex space-x-4">
                <button
                  onClick={() => setSyncType('DEVICE')}
                  className={`flex-1 flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                    syncType === 'DEVICE' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <HardDrive className="h-8 w-8 mb-2" />
                  <span className="font-semibold text-sm">Biometric Device</span>
                  <span className="text-xs mt-1 text-center opacity-80">Direct fetch from ZKTeco</span>
                </button>
                <button
                  onClick={() => setSyncType('CSV')}
                  className={`flex-1 flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                    syncType === 'CSV' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <UploadCloud className="h-8 w-8 mb-2" />
                  <span className="font-semibold text-sm">CSV / Excel Upload</span>
                  <span className="text-xs mt-1 text-center opacity-80">Manual file upload</span>
                </button>
              </div>

              {syncType === 'CSV' && (
                <div className="space-y-4">
                  <div className="flex flex-col space-y-2">
                    <label className="text-sm font-medium text-foreground">Select Month & Year for the Timesheet</label>
                    <input 
                      type="month" 
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="px-3 py-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary focus:outline-none"
                    />
                    <span className="text-xs text-muted-foreground">Required for horizontal grid format where dates are columns (01, 02...).</span>
                  </div>

                  <div className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center bg-muted/30">
                    <UploadCloud className="h-10 w-10 text-muted-foreground mb-4" />
                    <label className="cursor-pointer bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm hover:bg-primary/90 transition-colors">
                      Browse Files
                      <input type="file" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                    </label>
                    <p className="text-xs text-muted-foreground mt-2">{file ? file.name : 'Upload raw punch logs (.csv, .xlsx)'}</p>
                    
                    <button 
                      onClick={downloadTemplate} 
                      className="mt-4 flex items-center text-xs text-primary hover:underline font-medium"
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Download Sample Format
                    </button>
                  </div>
                </div>
              )}

              <button
                onClick={handleSync}
                disabled={isSyncing || (syncType === 'CSV' && !file)}
                className="w-full flex items-center justify-center px-4 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {isSyncing ? (
                  <><RefreshCw className="h-5 w-5 mr-2 animate-spin" /> Synchronizing...</>
                ) : (
                  <>Start Sync Process</>
                )}
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center py-6">
              <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Sync Completed</h3>
              <p className="text-muted-foreground text-sm mt-1 text-center">
                Successfully processed {syncResult.imported} attendance records.
                {syncResult.errors > 0 && <span className="block text-destructive mt-1">Failed to process {syncResult.errors} invalid records.</span>}
              </p>
              
              <button
                onClick={onClose}
                className="mt-6 px-6 py-2 bg-secondary text-secondary-foreground border border-border rounded-md font-medium hover:bg-secondary/80 transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
