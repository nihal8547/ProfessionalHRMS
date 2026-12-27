import React, { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Chip, Field, FileDrop, LoadingState, Note, inputClass } from '@/components/ui';
import api from '@/lib/api';
import { useQuery } from '@tanstack/react-query';

const ANY_JOB = 'General Application';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export default function PublicApplicationPage() {
  const { companyId } = useParams();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const formRef = useRef<HTMLElement>(null);
  
  const { data: vacancies = [], isLoading } = useQuery({
    queryKey: ['public-vacancies', companyId],
    queryFn: async () => {
      const res = await api.get(`/public/vacancies/${companyId}`);
      return res.data.data;
    }
  });
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    appliedPosition: '',
  });
  
  const [cvFile, setCvFile] = useState<File | null>(null);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const choosePosition = (position: string) => {
    setFormData(prev => ({ ...prev, appliedPosition: position }));
    setErrorMsg('');
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cvFile) {
      setErrorMsg('Add your CV first.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);
    
    try {
      let cvBase64 = null;
      if (cvFile) {
        cvBase64 = await fileToBase64(cvFile);
      }
      
      await api.post(`/public/apply/${companyId}`, {
        ...formData,
        cvUrl: cvBase64
      });
      
      setIsSuccess(true);
    } catch (error: any) {
      console.error('Submission error:', error);
      setErrorMsg(error.response?.data?.message || 'Your application was not sent. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const open = formData.appliedPosition;

  if (isSuccess) {
    return (
      <AuthLayout headline="Thank you" text="The company reads every application." title={`We have your application, ${formData.firstName}`} description={`HR will look at your CV and contact you at ${formData.email}.`}>
        <Button size="lg" className="w-full" onClick={() => window.location.reload()}>Back to the jobs</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide
      headline="Come and work with us"
      text="Choose a job, leave your name and add your CV. It takes two minutes."
      title={isLoading ? 'Open jobs' : vacancies.length === 0 ? 'No open jobs right now' : `${vacancies.length} open ${vacancies.length === 1 ? 'job' : 'jobs'}`}
      description={!isLoading && vacancies.length === 0 ? 'Send your CV anyway. We contact you when a job fits.' : undefined}
    >
      {isLoading ? (
        <LoadingState />
      ) : (
        <ul className="space-y-3">
          {vacancies.map((vacancy: any) => {
            const chosen = open === vacancy.title;
            const details = [vacancy.department, vacancy.location, vacancy.employmentType].filter(Boolean).join(', ');
            const skills = vacancy.skills ? vacancy.skills.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
            return (
              <li key={vacancy.id} className={`rounded-2xl p-5 ${chosen ? 'bg-soft text-soft-foreground' : 'bg-card'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-medium">{vacancy.title}</h2>
                    {details && <p className="text-sm">{details}</p>}
                  </div>
                  <Button variant={chosen ? 'secondary' : 'outline'} aria-pressed={chosen} onClick={() => choosePosition(vacancy.title)}>
                    {chosen ? 'Chosen' : 'Apply'}
                  </Button>
                </div>
                {vacancy.description && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{vacancy.description}</p>}
                {skills.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{skills.map((skill: string) => <Chip key={skill}>{skill}</Chip>)}</div>}
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && open !== ANY_JOB && (
        <Button variant={vacancies.length ? 'ghost' : 'primary'} className="mt-3" onClick={() => choosePosition(ANY_JOB)}>
          {vacancies.length ? 'Nothing fits? Send your CV anyway' : 'Send my CV'}
        </Button>
      )}

      {open && (
        <section ref={formRef} className="mt-8 scroll-mt-6 border-t border-border pt-7">
          <h2 className="mb-5 text-xl font-medium">{open === ANY_JOB ? 'Send your CV' : `Apply for ${open}`}</h2>
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && <div role="alert"><Note tone="bad">{errorMsg}</Note></div>}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="First name"><input required name="firstName" autoComplete="given-name" className={inputClass} value={formData.firstName} onChange={handleChange} /></Field>
              <Field label="Last name"><input required name="lastName" autoComplete="family-name" className={inputClass} value={formData.lastName} onChange={handleChange} /></Field>
              <Field label="Email"><input required type="email" name="email" autoComplete="email" className={inputClass} value={formData.email} onChange={handleChange} placeholder="name@example.com" /></Field>
              <Field label="Phone" hint="Optional"><input type="tel" name="phone" autoComplete="tel" className={inputClass} value={formData.phone} onChange={handleChange} placeholder="+974" /></Field>
            </div>
            <FileDrop
              label="Your CV"
              hint="PDF, DOC, DOCX or a photo, up to 10 MB"
              accept=".pdf,.doc,.docx,image/*"
              fileName={cvFile?.name}
              onFile={setCvFile}
              onClear={() => setCvFile(null)}
            />
            <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>Send application</Button>
          </form>
        </section>
      )}
    </AuthLayout>
  );
}
