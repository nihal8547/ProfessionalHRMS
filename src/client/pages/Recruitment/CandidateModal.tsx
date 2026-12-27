import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UploadCloud, FileText, Loader2, Trash2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button, Choices, Dialog, Field, IconAction, Note, inputClass } from '@/components/ui';

const CANDIDATE_STATUSES = ['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'] as const;
const STEP_NAMES = { APPLIED: 'New', INTERVIEWING: 'Interview', OFFERED: 'Offer', HIRED: 'Hired', REJECTED: 'Not selected' };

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
      setApiError(error.response?.data?.message || 'Not saved. Please try again.');
    }
  });

  if (!isOpen) return null;

  return (
    <Dialog wide
      onClose={onClose}
      title={candidate ? 'Edit candidate' : 'Add a candidate'}
      footer={
            <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" form="candidate-form" isLoading={mutation.isPending || isUploadingCv}>{candidate ? 'Save changes' : 'Add candidate'}</Button>
            </>
          }
    >
        

        <form id="candidate-form" onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
          {apiError && <Note tone="bad">{apiError}</Note>}

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="First name" error={errors.firstName?.message}><input type="text" {...register('firstName')} className={inputClass} /></Field>
            <Field label="Last name" error={errors.lastName?.message}><input type="text" {...register('lastName')} className={inputClass} /></Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Email" error={errors.email?.message}><input type="email" {...register('email')} className={inputClass} /></Field>
            <Field label="Phone"><input type="text" {...register('phone')} className={inputClass} placeholder="+974 ..." /></Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Position" error={errors.appliedPosition?.message}><input type="text" {...register('appliedPosition')} className={inputClass} /></Field>
            <Field label="Asks for, QAR a month"><input type="number" {...register('expectedSalary')} className={inputClass} /></Field>
            <Field label="Step"><select
                {...register('status')} className={inputClass}
              >
                {CANDIDATE_STATUSES.map((s) => (
                  <option key={s} value={s}>{STEP_NAMES[s]}</option>
                ))}
              </select></Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nationality"><input type="text" {...register('nationality')} className={inputClass} /></Field>
            <Field label="Passport number"><input type="text" {...register('passportNumber')} className={inputClass} /></Field>
          </div>

          <div className="space-y-4 rounded-xl bg-muted p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-medium">CV</h3>
              <Choices label="CV" value={cvMode} onChange={setCvMode} options={[{ value: 'upload', label: 'Upload a file' }, { value: 'manual', label: 'Type the details' }]} />
            </div>
            {cvMode === 'upload' ? (
              <div className="space-y-3">
                {cvUrl ? (
                  <div className="flex items-center gap-3 rounded-xl bg-card p-4">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <a href={cvUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-primary hover:underline">{cvFileName || 'CV'}</a>
                    <IconAction label="Remove CV" danger onClick={handleRemoveCv}><Trash2 /></IconAction>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-input bg-card p-6 text-center focus-within:border-primary">
                    {isUploadingCv ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <UploadCloud className="h-6 w-6 text-primary" />}
                    <span className="font-medium">{isUploadingCv ? 'Uploading' : 'Choose a file'}</span>
                    <span className="text-sm text-muted-foreground">PDF, Word or a photo, up to 10 MB</span>
                    <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" onChange={handleCvFileUpload} disabled={isUploadingCv} className="sr-only" />
                  </label>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Years of experience"><input
                      type="text"
                      {...register('experienceYears')}
                      placeholder="4 Years" className={inputClass}
                    /></Field>
                  <Field label="Education"><input
                      type="text"
                      {...register('education')}
                      placeholder="B.Tech / MBA" className={inputClass}
                    /></Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Lives in"><input
                      type="text"
                      {...register('currentLocation')}
                      placeholder="Doha, Qatar" className={inputClass}
                    /></Field>
                  <Field label="Can start"><input
                      type="text"
                      {...register('noticePeriod')}
                      placeholder="Immediate / 30 Days" className={inputClass}
                    /></Field>
                </div>

                <Field label="Skills"><input
                    type="text"
                    {...register('skills')}
                    placeholder="Project Management, AutoCAD, SAP, English & Arabic" className={inputClass}
                  /></Field>

                <Field label="Work history and notes"><textarea
                    rows={3}
                    {...register('cvSummary')}
                    placeholder="Paste or summarize candidate's work experience, previous companies, certifications, or interview notes..." className={inputClass}
                  /></Field>
              </div>
            )}
          </div>

        </form>
    </Dialog>
  );
}
