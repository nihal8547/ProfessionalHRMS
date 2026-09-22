import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { FileText, UploadCloud, Calendar, AlertTriangle, Plus, Trash2, ShieldCheck, Download, Loader2, FileWarning, ExternalLink } from 'lucide-react';
import { format, isBefore, addDays, differenceInDays } from 'date-fns';

interface CompanyDocument {
  id: string;
  type: string;
  documentUrl: string;
  expiryDate: string;
  createdAt: string;
}

const documentTypes = [
  { value: 'CR', label: 'Commercial Registration (CR)' },
  { value: 'MUNICIPALITY_LICENSE', label: 'Baladiya (Municipality)' },
  { value: 'TAX_CARD', label: 'Tax Card' },
  { value: 'COMPUTER_CARD', label: 'Computer/Establishment Card' },
  { value: 'CIVIL_DEFENSE', label: 'Civil Defense Certificate' }
];

export default function CompanyDocuments() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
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
      setShowAddModal(false);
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

  const getStatusInfo = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = differenceInDays(expiry, today);

    if (daysLeft < 0) {
      return { 
        text: 'Expired', 
        color: 'text-red-600 bg-red-100 border-red-200 shadow-red-500/20', 
        icon: <FileWarning className="w-4 h-4 mr-1.5" />,
        gradient: 'from-red-500/5 via-red-500/10 to-transparent'
      };
    }
    if (daysLeft <= 30) {
      return { 
        text: `Expires in ${daysLeft} days`, 
        color: 'text-amber-700 bg-amber-100 border-amber-200 shadow-amber-500/20',
        icon: <AlertTriangle className="w-4 h-4 mr-1.5" />,
        gradient: 'from-amber-500/5 via-amber-500/10 to-transparent'
      };
    }
    return { 
      text: 'Valid & Active', 
      color: 'text-emerald-700 bg-emerald-100 border-emerald-200 shadow-emerald-500/20',
      icon: <ShieldCheck className="w-4 h-4 mr-1.5" />,
      gradient: 'from-emerald-500/5 via-emerald-500/10 to-transparent'
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Section */}
      <div className="relative rounded-3xl overflow-hidden bg-card border border-border shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-blue-500/5 to-purple-500/10 pointer-events-none" />
        <div className="relative p-8 md:p-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
              Corporate Compliance
            </h1>
            <p className="text-muted-foreground text-lg max-w-xl">
              Securely manage your company's critical licenses, registrations, and legal documents in one unified vault.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="group relative inline-flex items-center justify-center px-8 py-3.5 text-sm font-semibold text-white transition-all duration-300 ease-in-out bg-primary rounded-xl shadow-lg shadow-primary/30 hover:bg-primary/90 hover:shadow-primary/50 hover:-translate-y-0.5 overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
            <Plus className="w-5 h-5 mr-2" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* Grid Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.map((doc) => {
          const typeLabel = documentTypes.find(t => t.value === doc.type)?.label || doc.type;
          const status = getStatusInfo(doc.expiryDate);
          
          return (
            <div 
              key={doc.id} 
              className="group relative bg-card rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:border-primary/30 transition-all duration-300 hover:-translate-y-1"
            >
              {/* Background Glow */}
              <div className={`absolute inset-0 bg-gradient-to-br ${status.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`} />
              
              <div className="p-6 relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div className="p-4 bg-primary/10 rounded-2xl text-primary ring-1 ring-primary/20 shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold border shadow-sm ${status.color}`}>
                    {status.icon}
                    {status.text}
                  </div>
                </div>
                
                <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                  {typeLabel}
                </h3>
                
                <div className="flex items-center p-3 mt-4 bg-muted/50 rounded-xl border border-border/50 backdrop-blur-sm">
                  <Calendar className="w-5 h-5 mr-3 text-muted-foreground" />
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Valid Until</p>
                    <p className="text-sm font-medium text-foreground">
                      {format(new Date(doc.expiryDate), 'MMMM dd, yyyy')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="px-6 py-4 border-t border-border bg-muted/20 flex gap-3 relative z-10">
                <a
                  href={doc.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center px-4 py-2.5 bg-background border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary rounded-xl text-sm font-semibold transition-all duration-200 shadow-sm"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View File
                </a>
                <button
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this document?')) {
                      deleteMutation.mutate(doc.id);
                    }
                  }}
                  className="px-4 py-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/20 rounded-xl transition-all duration-200"
                  title="Delete Document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {documents.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 px-4 bg-card rounded-3xl border-2 border-dashed border-border/60 hover:border-primary/50 transition-colors duration-300 group">
          <div className="w-24 h-24 mb-6 rounded-full bg-primary/5 flex items-center justify-center group-hover:bg-primary/10 transition-colors duration-300">
            <UploadCloud className="w-12 h-12 text-primary/40 group-hover:text-primary transition-colors duration-300" />
          </div>
          <h3 className="text-2xl font-bold text-foreground mb-2">No Corporate Documents</h3>
          <p className="text-muted-foreground max-w-md text-center mb-8">
            Keep your company compliant by uploading your CR, Baladiya, and Tax Cards. We'll automatically track their expiration dates.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
          >
            <Plus className="w-5 h-5 mr-2" />
            Upload First Document
          </button>
        </div>
      )}

      {/* Modern Upload Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => !uploadMutation.isPending && setShowAddModal(false)} />
          <div className="relative bg-card rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 border border-border">
            
            <div className="px-8 py-6 border-b border-border bg-muted/30">
              <h2 className="text-2xl font-bold text-foreground">Upload Document</h2>
              <p className="text-sm text-muted-foreground mt-1">Add a new corporate record to the vault</p>
            </div>
            
            <form onSubmit={handleUpload} className="p-8 space-y-6">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Document Type</label>
                <div className="relative">
                  <select
                    value={newDoc.type}
                    onChange={(e) => setNewDoc({ ...newDoc, type: e.target.value })}
                    className="w-full appearance-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-shadow"
                    required
                  >
                    {documentTypes.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Expiry Date</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <input
                    type="date"
                    value={newDoc.expiryDate}
                    onChange={(e) => setNewDoc({ ...newDoc, expiryDate: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-shadow"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Document File</label>
                <div className="mt-2 flex justify-center rounded-xl border-2 border-dashed border-border px-6 py-8 hover:border-primary hover:bg-primary/5 transition-colors group relative cursor-pointer overflow-hidden">
                  <div className="text-center">
                    <Download className="mx-auto h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
                    <div className="mt-4 flex text-sm leading-6 text-muted-foreground justify-center">
                      <label className="relative cursor-pointer rounded-md font-semibold text-primary focus-within:outline-none hover:text-primary/80">
                        <span>Upload a file</span>
                        <input 
                          type="file" 
                          className="sr-only" 
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setNewDoc({ ...newDoc, file: e.target.files?.[0] || null })}
                          required
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs leading-5 text-muted-foreground">PDF, PNG, JPG up to 10MB</p>
                  </div>
                  
                  {newDoc.file && (
                    <div className="absolute inset-0 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center border border-primary/20">
                      <FileText className="h-10 w-10 text-primary mb-2" />
                      <span className="text-sm font-medium text-foreground max-w-[80%] truncate">
                        {newDoc.file.name}
                      </span>
                      <span className="text-xs text-muted-foreground mt-1">
                        {(newDoc.file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-4 pt-4 mt-8 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 rounded-xl px-4 py-3 text-sm font-semibold text-foreground bg-muted hover:bg-muted/80 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadMutation.isPending || !newDoc.file}
                  className="flex-1 inline-flex justify-center items-center rounded-xl px-4 py-3 text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 disabled:opacity-50 disabled:shadow-none"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Upload to Vault'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
