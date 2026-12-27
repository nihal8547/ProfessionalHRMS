import { useState } from 'react';
import { AlertCircle, Check, Download } from 'lucide-react';
import api from '@/lib/api';
import { Button, Dialog, Note } from '@/components/ui';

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
      setError(e.response?.data?.message || 'Please try again.');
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
    <Dialog
      wide={!!sifContent}
      onClose={onClose}
      title="Make the WPS file"
      description={`Salary file for ${new Date(`${month}-01T00:00:00`).toLocaleString('en-US', { month: 'long', year: 'numeric' })}, in the format Qatar banks accept.`}
      footer={
        sifContent ? (
          <>
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button onClick={handleDownload}><Download className="mr-2 h-4 w-4" />Download .SIF file</Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={generateSIF} isLoading={isLoading}>{error ? 'Try again' : 'Make the file'}</Button>
          </>
        )
      }
    >
      <div className="space-y-5">
        {error && <Note tone="bad" icon={<AlertCircle className="h-5 w-5 shrink-0" />}><b className="font-medium">The file was not made.</b> {error}</Note>}
        {sifContent ? (
          <>
            <Note tone="ok" icon={<Check className="h-5 w-5" />}>The file is ready. Upload it to your company bank portal.</Note>
            <pre className="max-h-72 overflow-auto rounded-xl bg-muted p-4 font-mono text-xs text-foreground">{sifContent}</pre>
          </>
        ) : (
          <div>
            <p className="mb-2 text-sm font-medium">What gets checked</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {['Every Qatar ID has 11 digits', 'Every IBAN has 29 characters', 'Basic salary and allowances are split', 'The total in the header matches the lines'].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary" />{t}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Dialog>
  );
}
