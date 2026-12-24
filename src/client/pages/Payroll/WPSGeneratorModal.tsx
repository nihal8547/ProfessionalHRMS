import React, { useState } from 'react';
import { Download, X, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';

interface WPSModalProps {
  isOpen: boolean;
  onClose: () => void;
  month: string;
}

export default function WPSGeneratorModal({ isOpen, onClose, month }: WPSModalProps) {
  const [sifContent, setSifContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const generateSIF = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.post('/payroll/generate-sif', { month });
      if (res.data.success) {
        setSifContent(res.data.data.sifContent);
      }
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to generate SIF file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!sifContent) return;
    
    // Extract creation date from HDR to use in filename
    const lines = sifContent.split('\n');
    let dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    if (lines.length > 0 && lines[0].startsWith('HDR')) {
      const parts = lines[0].split(',');
      if (parts.length > 3) dateStr = parts[3];
    }
    
    const blob = new Blob([sifContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WPS_${dateStr}.sif`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-4xl rounded-t-2xl sm:rounded-xl border border-border shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border">
          <div className="flex items-center text-lg sm:text-xl font-semibold">
            <FileText className="h-5 w-5 mr-2 text-primary" />
            WPS SIF Generator - {month}
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 flex flex-col space-y-6">
          <div className="bg-muted/50 p-4 rounded-lg border border-border">
            <h3 className="font-semibold mb-2">Qatar Central Bank Compliance Checks</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center"><CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> 11-Digit QID verification for all employees</li>
              <li className="flex items-center"><CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> 29-Character Qatar IBAN verification</li>
              <li className="flex items-center"><CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> Base salary + allowances breakdown</li>
              <li className="flex items-center"><CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> File checksum and header total validation</li>
            </ul>
          </div>

          {!sifContent && !error && (
            <div className="flex justify-center py-8">
              <button 
                onClick={generateSIF} 
                disabled={isLoading}
                className="px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center"
              >
                {isLoading ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div> Generating SIF Format...</>
                ) : (
                  <>Compile SIF File</>
                )}
              </button>
            </div>
          )}

          {error && (
            <div className="bg-destructive/10 text-destructive p-4 rounded-lg border border-destructive/20 flex items-start">
              <AlertCircle className="h-5 w-5 mr-3 mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold">Validation Error</h4>
                <p className="text-sm mt-1">{error}</p>
                <button onClick={() => setError(null)} className="mt-3 text-xs font-medium underline">Try Again</button>
              </div>
            </div>
          )}

          {sifContent && (
            <div className="flex flex-col space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 sm:gap-0">
                <div>
                  <h4 className="font-semibold text-green-600 dark:text-green-400 flex items-center">
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Validation Passed
                  </h4>
                  <p className="text-sm text-muted-foreground mt-1">Ready for corporate banking portal upload.</p>
                </div>
                <button 
                  onClick={handleDownload}
                  className="w-full sm:w-auto justify-center px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center shadow-sm font-medium"
                >
                  <Download className="h-4 w-4 mr-2" /> Download .SIF
                </button>
              </div>

              <div className="bg-black text-green-400 font-mono text-xs p-4 rounded-lg overflow-x-auto border border-gray-800 h-64 whitespace-pre">
                {sifContent}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
