import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UploadCloud, CheckCircle2, Building, Briefcase, Mail, Phone, User, AlertCircle, X, ArrowRight, FileText } from 'lucide-react';
import { Button } from '@/components/ui';
import api from '@/lib/api';
import { useQuery } from '@tanstack/react-query';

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
  const [isModalOpen, setIsModalOpen] = useState(false);
  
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCvFile(e.target.files[0]);
    }
  };
  
  const openApplyModal = (position: string = 'General Application') => {
    setFormData(prev => ({ ...prev, appliedPosition: position }));
    setCvFile(null);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setIsModalOpen(false);
    } catch (error: any) {
      console.error('Submission error:', error);
      setErrorMsg(error.response?.data?.message || 'Failed to submit application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 rounded-3xl shadow-2xl p-10 text-center border border-emerald-500/30 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
            <CheckCircle2 className="w-12 h-12 text-emerald-400" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Application Received!</h2>
          <p className="text-slate-400 mb-10 text-lg leading-relaxed">
            Thank you for applying, <span className="text-emerald-400 font-semibold">{formData.firstName}</span>. Our HR team will review your CV and get back to you shortly.
          </p>
          <Button onClick={() => window.location.reload()} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl py-6 text-lg shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] transition-all">
            Return to Careers
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-emerald-200">
      {/* Hero Section */}
      <section className="relative bg-slate-900 pt-24 pb-32 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center space-x-2 bg-slate-800/50 rounded-full px-4 py-2 mb-8 border border-slate-700/50 backdrop-blur-md">
            <Briefcase className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-medium text-emerald-100 tracking-wide uppercase">Careers Portal</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6 tracking-tight">
            Build the Future <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">With Us</span>
          </h1>
          <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Discover roles that match your skills. Join a team of passionate individuals dedicated to excellence and innovation.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              onClick={() => {
                document.getElementById('vacancies-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-6 rounded-2xl text-lg font-semibold shadow-lg shadow-emerald-500/25 transition-all w-full sm:w-auto"
            >
              View Open Roles
            </Button>
            <Button 
              variant="outline"
              onClick={() => openApplyModal('General Application')}
              className="bg-slate-800/50 hover:bg-slate-800 text-white border-slate-700 px-8 py-6 rounded-2xl text-lg font-semibold backdrop-blur-md transition-all w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <UploadCloud className="w-5 h-5" /> Drop your CV
            </Button>
          </div>
        </div>
      </section>

      {/* Vacancies Section */}
      <section id="vacancies-section" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Current Openings</h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">Find a role that fits your expertise and step into your next big opportunity.</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          </div>
        ) : vacancies.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-3xl mx-auto">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Briefcase className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">No specific roles open</h3>
            <p className="text-slate-600 mb-8 text-lg">We are always looking for great talent. Drop your CV and we'll reach out when a matching role opens up.</p>
            <Button onClick={() => openApplyModal('General Application')} className="bg-emerald-500 hover:bg-emerald-600 px-8 py-6 rounded-xl text-lg">
              Submit General Application
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {vacancies.map((vacancy: any) => (
              <div key={vacancy.id} className="bg-white rounded-3xl p-8 border border-slate-200 hover:border-emerald-500/50 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col h-full">
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    {vacancy.employmentType && (
                      <span className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                        {vacancy.employmentType}
                      </span>
                    )}
                  </div>
                  
                  <h3 className="text-2xl font-bold text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors">{vacancy.title}</h3>
                  
                  <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-6">
                    {vacancy.department && (
                      <div className="flex items-center gap-1.5"><Building className="w-4 h-4" /> {vacancy.department}</div>
                    )}
                    {vacancy.location && (
                      <div className="flex items-center gap-1.5"><MapPinIcon className="w-4 h-4" /> {vacancy.location}</div>
                    )}
                  </div>
                  
                  {vacancy.description && (
                    <p className="text-slate-600 mb-6 line-clamp-3 leading-relaxed">{vacancy.description}</p>
                  )}
                  
                  {vacancy.skills && (
                    <div className="flex flex-wrap gap-2 mb-8">
                      {vacancy.skills.split(',').slice(0, 4).map((skill: string, idx: number) => (
                        <span key={idx} className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                          {skill.trim()}
                        </span>
                      ))}
                      {vacancy.skills.split(',').length > 4 && (
                        <span className="text-xs font-medium bg-slate-100 text-slate-500 px-2.5 py-1 rounded-lg">
                          +{vacancy.skills.split(',').length - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="pt-6 border-t border-slate-100 mt-auto">
                  <button 
                    onClick={() => openApplyModal(vacancy.title)}
                    className="w-full flex items-center justify-between text-emerald-600 font-semibold group-hover:text-emerald-700 transition-colors p-2 -m-2 rounded-xl hover:bg-emerald-50"
                  >
                    <span>Apply for this role</span>
                    <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* General Drop CV CTA */}
      {vacancies.length > 0 && (
        <section className="bg-emerald-900 py-24 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">Don't see a perfect fit?</h2>
            <p className="text-emerald-200 text-lg md:text-xl mb-10 max-w-2xl mx-auto">
              Drop your CV anyway. We'll add you to our talent pool and reach out when the right opportunity comes along.
            </p>
            <Button 
              onClick={() => openApplyModal('General Application')}
              className="bg-white text-emerald-900 hover:bg-emerald-50 px-10 py-6 rounded-2xl text-lg font-bold shadow-2xl transition-all"
            >
              Drop Your CV Now
            </Button>
          </div>
        </section>
      )}

      {/* Application Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative z-10 max-h-[95vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-2xl font-bold text-slate-900">Submit Application</h3>
                <p className="text-emerald-600 font-medium mt-1">{formData.appliedPosition}</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 bg-white border border-slate-200 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shadow-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar">
              <form id="modal-form" onSubmit={handleSubmit} className="space-y-6">
                {errorMsg && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-3 text-rose-800">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <p className="text-sm font-medium">{errorMsg}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">First Name <span className="text-rose-500">*</span></label>
                    <input 
                      required name="firstName" value={formData.firstName} onChange={handleChange}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50 outline-none transition-all"
                      placeholder="John"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Last Name <span className="text-rose-500">*</span></label>
                    <input 
                      required name="lastName" value={formData.lastName} onChange={handleChange}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50 outline-none transition-all"
                      placeholder="Doe"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Email Address <span className="text-rose-500">*</span></label>
                    <input 
                      required type="email" name="email" value={formData.email} onChange={handleChange}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50 outline-none transition-all"
                      placeholder="john@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Phone Number</label>
                    <input 
                      type="tel" name="phone" value={formData.phone} onChange={handleChange}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50 outline-none transition-all"
                      placeholder="+974 1234 5678"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-700 block">Upload CV / Resume <span className="text-rose-500">*</span></label>
                  
                  <div className="relative group">
                    <div className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${cvFile ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-emerald-400'}`}>
                      {cvFile ? (
                        <div className="flex flex-col items-center">
                          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-sm">
                            <FileText className="w-8 h-8" />
                          </div>
                          <div className="text-lg text-slate-900 font-bold truncate max-w-[80%]">{cvFile.name}</div>
                          <div className="text-sm text-slate-500 mt-1">{(cvFile.size / 1024 / 1024).toFixed(2)} MB</div>
                          <button 
                            type="button" 
                            onClick={(e) => { e.preventDefault(); setCvFile(null); }}
                            className="mt-4 px-4 py-2 bg-white border border-rose-200 text-rose-600 rounded-lg hover:bg-rose-50 hover:border-rose-300 text-sm font-semibold transition-colors flex items-center gap-2"
                          >
                            <X className="w-4 h-4" /> Remove File
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="w-16 h-16 bg-white border border-slate-200 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm group-hover:text-emerald-500 group-hover:border-emerald-200 transition-colors">
                            <UploadCloud className="w-8 h-8" />
                          </div>
                          <div className="text-slate-700 font-medium mb-1">
                            <span className="text-emerald-600 group-hover:text-emerald-700 underline decoration-emerald-300 underline-offset-4">Click to upload</span> or drag and drop
                          </div>
                          <p className="text-sm text-slate-500">PDF, DOC, DOCX up to 10MB</p>
                        </>
                      )}
                    </div>
                    {!cvFile && (
                      <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" accept=".pdf,.doc,.docx,image/*" onChange={handleFileChange} required />
                    )}
                  </div>
                </div>

              </form>
            </div>
            
            <div className="p-6 border-t border-slate-100 bg-slate-50/50">
              <Button form="modal-form" type="submit" disabled={isSubmitting || !cvFile} className="w-full py-6 text-lg rounded-xl shadow-lg hover:shadow-emerald-500/25 transition-all bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:hover:shadow-none">
                {isSubmitting ? 'Sending Application...' : 'Submit Application'}
              </Button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// Helper icon component for Location
function MapPinIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
