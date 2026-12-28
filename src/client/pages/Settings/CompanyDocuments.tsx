import React, { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Download, Eye, FileText, Trash2, Upload } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { Button, Chip, Field, IconAction, LoadingState, PageHeader, Panel, Split, inputClass, textAction } from '@/components/ui';

interface CompanyDocument {
  id: string;
  type: string;
  documentUrl: string;
  expiryDate: string;
  createdAt: string;
}

const documentTypes = [
  { value: 'CR', label: 'Commercial registration (CR)' },
  { value: 'MUNICIPALITY_LICENSE', label: 'Baladiya licence' },
  { value: 'TAX_CARD', label: 'Tax card' },
  { value: 'COMPUTER_CARD', label: 'Establishment card' },
  { value: 'CIVIL_DEFENSE', label: 'Civil defence certificate' }
];

export default function CompanyDocuments() {
  const queryClient = useQueryClient();
  const typeRef = useRef<HTMLSelectElement>(null);
  const [newDoc, setNewDoc] = useState({ type: 'CR', expiryDate: '', file: null as File | null });

  const { data: documents = [], isLoading } = useQuery<CompanyDocument[]>({
    queryKey: ['company-documents'],
    queryFn: async () => {
      const res = await api.get('/company/documents');
      return res.data.data;
    }
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await api.post('/company/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-documents'] });
      setNewDoc({ type: 'CR', expiryDate: '', file: null });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/company/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-documents'] });
    }
  });

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDoc.file || !newDoc.expiryDate) return;
    
    const formData = new FormData();
    formData.append('type', newDoc.type);
    formData.append('expiryDate', newDoc.expiryDate);
    formData.append('file', newDoc.file);

    uploadMutation.mutate(formData);
  };


  // One card for each paper on file, plus a card for every required paper that is missing.
  const labelOf = (type: string) => documentTypes.find((t) => t.value === type)?.label || type;
  const missingTypes = documentTypes.filter((t) => !documents.some((d) => d.type === t.value));
  const missing = missingTypes.length;
  const cards: { key: string; label: string; doc?: CompanyDocument }[] = [
    ...documents.map((doc) => ({ key: doc.id, label: labelOf(doc.type), doc })),
    ...missingTypes.map((t) => ({ key: t.value, label: t.label })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company papers"
        description={missing === 0 ? 'All five papers a company in Qatar must keep are here.' : `Five papers every company in Qatar must keep. ${missing === 1 ? 'One is' : `${missing} are`} missing.`}
      />

      <Split
        aside={
          <Panel title="Upload a paper">
            <form onSubmit={handleUpload} className="space-y-5">
              <Field label="Which paper?">
                <select ref={typeRef} className={inputClass} value={newDoc.type} onChange={(e) => setNewDoc({ ...newDoc, type: e.target.value })} required>
                  {documentTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Runs out on">
                <input type="date" className={inputClass} value={newDoc.expiryDate} onChange={(e) => setNewDoc({ ...newDoc, expiryDate: e.target.value })} required />
              </Field>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files?.[0]; if (file) setNewDoc({ ...newDoc, file }); }}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-input px-4 py-7 text-center text-sm hover:bg-muted focus-within:ring-2 focus-within:ring-primary"
              >
                <Upload className="h-5 w-5 text-primary" />
                {newDoc.file ? (
                  <><span className="max-w-full break-words font-medium">{newDoc.file.name}</span><span className="text-xs text-muted-foreground">{(newDoc.file.size / 1024 / 1024).toFixed(2)} MB. Choose another</span></>
                ) : (
                  <><span className="text-muted-foreground">Drop the file here</span><span className="font-medium text-primary">Choose a file</span><span className="text-xs text-muted-foreground">PDF, PNG or JPG, up to 10 MB</span></>
                )}
                <input type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setNewDoc({ ...newDoc, file: e.target.files?.[0] || null })} />
              </label>
              {uploadMutation.isError && <p role="alert" className="text-sm text-bad-foreground">{(uploadMutation.error as any)?.response?.data?.message || 'The file was not saved. Please try again.'}</p>}
              <Button type="submit" className="w-full" disabled={!newDoc.file} isLoading={uploadMutation.isPending}>Save paper</Button>
            </form>
          </Panel>
        }
      >
        {isLoading ? <LoadingState /> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {cards.map(({ key, label, doc }) => (
              <Panel key={key}>
                <div className="mb-4 flex h-24 items-center justify-center rounded-xl bg-muted text-primary"><FileText className="h-7 w-7" /></div>
                <p className="font-medium">{label}</p>
                <p className="text-sm text-muted-foreground">{doc ? `Until ${format(new Date(doc.expiryDate), 'd MMMM yyyy')}` : 'Not uploaded yet'}</p>
                <div className="mt-3 flex min-h-[2.75rem] items-center justify-between gap-2">
                  {doc ? <Expiry date={doc.expiryDate} /> : <Chip tone="bad">Missing</Chip>}
                  {doc ? (
                    <span className="flex">
                      <a href={doc.documentUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${label}`} title="Open" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-primary hover:bg-muted"><Eye className="h-[1.125rem] w-[1.125rem]" /></a>
                      <a href={doc.documentUrl} download aria-label={`Download ${label}`} title="Download" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-primary hover:bg-muted"><Download className="h-[1.125rem] w-[1.125rem]" /></a>
                      <IconAction danger label={`Delete ${label}`} disabled={deleteMutation.isPending} onClick={() => window.confirm('Delete this paper? This cannot be undone.') && deleteMutation.mutate(doc.id)}><Trash2 /></IconAction>
                    </span>
                  ) : (
                    <button type="button" className={textAction} onClick={() => { setNewDoc({ ...newDoc, type: key }); typeRef.current?.focus(); }}><Upload className="h-4 w-4" />Upload</button>
                  )}
                </div>
              </Panel>
            ))}
          </div>
        )}
      </Split>
    </div>
  );
}

function Expiry({ date }: { date: string }) {
  const days = differenceInDays(new Date(date), new Date());
  if (days < 0) return <Chip tone="bad">Expired</Chip>;
  if (days <= 30) return <Chip tone="wait">{days} days left</Chip>;
  return <Chip tone="ok">Valid</Chip>;
}
