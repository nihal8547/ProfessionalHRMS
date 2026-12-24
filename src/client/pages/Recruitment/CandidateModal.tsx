import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, AlertTriangle, UploadCloud, FileText, Loader2, ExternalLink, Trash2, ClipboardList } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

const CANDIDATE_STATUSES = ['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'] as const;

const schema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  passportNumber: z.string().optional(),
  nationality: z.string().optional(),
  appliedPosition: z.string().min(2, 'Position is required'),
  expectedSalary: z.string().optional(),
  status: z.enum(CANDIDATE_STATUSES).default('APPLIED'),
  experienceYears: z.string().optional(),
  education: z.string().optional(),
  skills: z.string().optional(),
  currentLocation: z.string().optional(),
  noticePeriod: z.string().optional(),
  cvSummary: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface CandidateModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidate?: any; // If provided, we are in edit mode
}

export default function CandidateModal({ isOpen, onClose, candidate }: CandidateModalProps) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = useState('');
  const [cvMode, setCvMode] = useState<'upload' | 'manual'>('upload');
  const [cvUrl, setCvUrl] = useState<string | null>(null);
  const [cvFileName, setCvFileName] = useState<string | null>(null);
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      status: 'APPLIED',
    }
  });

  // Reset form when candidate changes or modal opens
  React.useEffect(() => {
    setApiError('');
    if (candidate) {
      reset({
        firstName: candidate.firstName || '',
        lastName: candidate.lastName || '',
        email: candidate.email || '',
        phone: candidate.phone || '',
        passportNumber: candidate.passportNumber || '',
        nationality: candidate.nationality || '',
        appliedPosition: candidate.appliedPosition || '',
        expectedSalary: candidate.expectedSalary !== null && candidate.expectedSalary !== undefined ? String(candidate.expectedSalary) : '',
        status: candidate.status || 'APPLIED',
        experienceYears: candidate.experienceYears || '',
        education: candidate.education || '',
        skills: candidate.skills || '',
        currentLocation: candidate.currentLocation || '',
        noticePeriod: candidate.noticePeriod || '',
        cvSummary: candidate.cvSummary || '',
      });
      setCvUrl(candidate.cvUrl || null);
      setCvFileName(candidate.cvFileName || (candidate.cvUrl ? 'Uploaded CV' : null));
      if (!candidate.cvUrl && (candidate.cvSummary || candidate.experienceYears || candidate.skills || candidate.education)) {
        setCvMode('manual');
      } else {
        setCvMode('upload');
      }
    } else {
      reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        passportNumber: '',
        nationality: '',
        appliedPosition: '',
        expectedSalary: '',
        status: 'APPLIED',
        experienceYears: '',
        education: '',
        skills: '',
        currentLocation: '',
        noticePeriod: '',
        cvSummary: '',
      });
      setCvUrl(null);
      setCvFileName(null);
      setCvMode('upload');
    }
  }, [candidate, isOpen, reset]);

  const handleCvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingCv(true);
      setApiError('');
      const formData = new FormData();
      formData.append('cv', file);

      const res = await api.post('/upload/cv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setCvUrl(res.data.data.url);
      setCvFileName(res.data.data.originalName || file.name);
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Failed to upload CV file');
    } finally {
      setIsUploadingCv(false);
    }
  };

  const handleRemoveCv = () => {
    setCvUrl(null);
    setCvFileName(null);
  };

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        expectedSalary: data.expectedSalary && data.expectedSalary.trim() !== '' ? Number(data.expectedSalary) : null,
        cvUrl: cvUrl || null,
        cvFileName: cvFileName || null,
      };
      if (candidate) {
        const res = await api.put(`/onboarding/${candidate.id}`, payload);
        return res.data;
      } else {
        const res = await api.post('/onboarding', payload);
        return res.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      reset();
      onClose();
    },
    onError: (error: any) => {
      setApiError(error.response?.data?.message || 'An error occurred');
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-3xl rounded-xl shadow-lg border border-border flex flex-col max-h-[92vh]">
        <div className="flex justify-between items-center px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-xl font-semibold text-foreground">{candidate ? 'Edit Candidate' : 'Add New Candidate'}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Enter candidate profile, pipeline status, and upload CV or enter CV details.</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="p-6 space-y-5 overflow-y-auto">
          {apiError && (
            <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg text-sm flex items-start">
              <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
              {apiError}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">First Name <span className="text-destructive">*</span></label>
              <input type="text" {...register('firstName')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
              {errors.firstName && <p className="text-xs text-destructive mt-1">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Last Name <span className="text-destructive">*</span></label>
              <input type="text" {...register('lastName')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
              {errors.lastName && <p className="text-xs text-destructive mt-1">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Email <span className="text-destructive">*</span></label>
              <input type="email" {...register('email')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
              {errors.email && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Phone</label>
              <input type="text" {...register('phone')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" placeholder="+974 ..." />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Position Applied For <span className="text-destructive">*</span></label>
              <input type="text" {...register('appliedPosition')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
              {errors.appliedPosition && <p className="text-xs text-destructive mt-1">{errors.appliedPosition.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Expected Salary (QAR)</label>
              <input type="number" {...register('expectedSalary')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Pipeline Status</label>
              <select
                {...register('status')}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground font-medium"
              >
                {CANDIDATE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Nationality</label>
              <input type="text" {...register('nationality')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Passport Number</label>
              <input type="text" {...register('passportNumber')} className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground" />
            </div>
          </div>

          {/* CV Upload or Manual CV Details Section */}
          <div className="border border-border rounded-xl p-4 bg-muted/20 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">CV / Resume & Qualifications</h3>
                <p className="text-xs text-muted-foreground">Upload a CV file, enter CV details manually, or both.</p>
              </div>
              <div className="inline-flex rounded-lg bg-muted p-1 border border-border self-start">
                <button
                  type="button"
                  onClick={() => setCvMode('upload')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    cvMode === 'upload'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Upload CV
                </button>
                <button
                  type="button"
                  onClick={() => setCvMode('manual')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    cvMode === 'manual'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Enter CV Details
                </button>
              </div>
            </div>

            {cvMode === 'upload' ? (
              <div className="space-y-3">
                {cvUrl ? (
                  <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{cvFileName || 'Candidate CV'}</p>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">CV attached and ready</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-md bg-background border border-border text-xs font-medium text-foreground hover:bg-muted flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        View
                      </a>
                      <button
                        type="button"
                        onClick={handleRemoveCv}
                        className="p-1.5 rounded-md text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        title="Remove CV"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-primary/60 rounded-xl p-6 cursor-pointer bg-background/60 hover:bg-muted/30 transition-colors">
                    {isUploadingCv ? (
                      <>
                        <Loader2 className="w-7 h-7 text-primary animate-spin mb-2" />
                        <span className="text-sm font-medium text-foreground">Uploading CV...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-7 h-7 text-primary mb-2" />
                        <span className="text-sm font-medium text-foreground">Click to upload CV / Resume</span>
                        <span className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX, JPG, PNG (max 10MB)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                      onChange={handleCvFileUpload}
                      disabled={isUploadingCv}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Years of Experience</label>
                    <input
                      type="text"
                      {...register('experienceYears')}
                      placeholder="e.g. 4 Years"
                      className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Education / Qualification</label>
                    <input
                      type="text"
                      {...register('education')}
                      placeholder="e.g. B.Tech / MBA"
                      className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Current Location</label>
                    <input
                      type="text"
                      {...register('currentLocation')}
                      placeholder="e.g. Doha, Qatar"
                      className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Notice Period</label>
                    <input
                      type="text"
                      {...register('noticePeriod')}
                      placeholder="e.g. Immediate / 30 Days"
                      className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Key Skills</label>
                  <input
                    type="text"
                    {...register('skills')}
                    placeholder="e.g. Project Management, AutoCAD, SAP, English & Arabic"
                    className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">CV Summary / Work History / Notes</label>
                  <textarea
                    rows={3}
                    {...register('cvSummary')}
                    placeholder="Paste or summarize candidate's work experience, previous companies, certifications, or interview notes..."
                    className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground resize-y"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-border mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-input text-foreground rounded-md hover:bg-muted transition-colors text-sm font-medium">Cancel</button>
            <button
              type="submit"
              disabled={mutation.isPending || isUploadingCv}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50"
            >
              {mutation.isPending ? 'Saving...' : (candidate ? 'Update Candidate' : 'Add Candidate')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
