import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Users, Search, Briefcase, Mail, Phone, ChevronRight, Edit2, Trash2, Share2, Download, X, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusCard } from '@/components/ui/StatusCard';
import CandidateModal from './CandidateModal'; // I will create this next
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '@/context/AuthContext';

const statuses = ['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'];

export default function CandidatePipeline() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const { data: candidates = [], isLoading } = useQuery({
    queryKey: ['candidates'],
    queryFn: async () => {
      const res = await api.get('/onboarding');
      return res.data.data;
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string, status: string }) => {
      const res = await api.patch(`/onboarding/${id}/status`, { status });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/onboarding/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
    }
  });

  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);

  const handleEdit = (candidate: any) => {
    setSelectedCandidate(candidate);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this candidate?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCandidate(null);
  };

  const filteredCandidates = candidates.filter((c: any) => 
    c.firstName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.appliedPosition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Users className="mr-2 h-6 w-6 text-primary" />
            Recruitment Pipeline
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track candidates from application to hired.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsShareModalOpen(true)}
            className="flex items-center px-4 py-2 bg-emerald-100 text-emerald-800 rounded-md hover:bg-emerald-200 transition-colors shadow-sm font-medium border border-emerald-200"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share Portal Link
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Candidate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <StatusCard title="Total Candidates" value={candidates.length} icon={Users} variant="primary" />
        <StatusCard title="New Applications" value={candidates.filter((c: any) => c.status === 'APPLIED').length} icon={Briefcase} variant="warning" />
        <StatusCard title="In Interviews" value={candidates.filter((c: any) => c.status === 'INTERVIEWING').length} icon={Phone} variant="purple" />
        <StatusCard title="Hired" value={candidates.filter((c: any) => c.status === 'HIRED').length} icon={Users} variant="success" />
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-muted-foreground" />
        </div>
        <input
          type="text"
          placeholder="Search candidates by name or position..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-10 pr-3 py-2 border border-input rounded-md leading-5 bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 sm:text-sm"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-10">Loading pipeline...</div>
      ) : (
        <div className="flex overflow-x-auto gap-4 pb-4 snap-x">
          {statuses.map(status => (
            <div key={status} className="min-w-[300px] flex-1 bg-muted/50 rounded-lg p-4 snap-start border border-border">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-sm text-foreground">{status}</h3>
                <span className="bg-background text-xs font-medium px-2.5 py-0.5 rounded-full border border-border">
                  {filteredCandidates.filter((c: any) => c.status === status).length}
                </span>
              </div>

              <div className="space-y-3">
                {filteredCandidates.filter((c: any) => c.status === status).map((candidate: any) => (
                  <div key={candidate.id} className="bg-card border border-border rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow relative group">
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                      <button onClick={() => handleEdit(candidate)} className="p-1 text-muted-foreground hover:text-primary bg-background rounded border border-border" title="Edit">
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleDelete(candidate.id)} className="p-1 text-muted-foreground hover:text-destructive bg-background rounded border border-border" title="Delete">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="font-medium text-sm text-foreground mb-1 pr-12">{candidate.firstName} {candidate.lastName}</div>
                    <div className="text-xs text-primary font-medium mb-2">{candidate.appliedPosition}</div>
                    
                    <div className="text-xs text-muted-foreground flex items-center mb-1">
                      <Mail className="w-3 h-3 mr-1" /> {candidate.email}
                    </div>
                    {candidate.phone && (
                      <div className="text-xs text-muted-foreground flex items-center mb-3">
                        <Phone className="w-3 h-3 mr-1" /> {candidate.phone}
                      </div>
                    )}
                    {candidate.cvUrl && (
                      <div className="mt-3 pt-3 border-t border-border flex justify-between items-center">
                        <a 
                          href={candidate.cvUrl} 
                          download={`CV_${candidate.firstName}_${candidate.lastName}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center"
                        >
                          <FileText className="w-3 h-3 mr-1" />
                          View CV
                        </a>
                      </div>
                    )}

                    <div className="mt-3 pt-3 border-t border-border flex justify-between items-center">
                      <select
                        value={candidate.status}
                        onChange={(e) => updateStatusMutation.mutate({ id: candidate.id, status: e.target.value })}
                        disabled={updateStatusMutation.isPending}
                        className="text-xs bg-background border border-input rounded p-1"
                      >
                        {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      
                      {candidate.status === 'HIRED' && (
                        <Link to={`/recruitment/onboarding/${candidate.id}`} className="text-xs flex items-center text-primary hover:underline font-medium">
                          Checklist <ChevronRight className="w-3 h-3 ml-0.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      
      {isModalOpen && (
        <CandidateModal
          isOpen={isModalOpen}
          candidate={selectedCandidate}
          onClose={handleCloseModal}
        />
      )}

      {isShareModalOpen && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="bg-card w-full max-w-md rounded-xl border border-border shadow-lg p-6 relative">
            <button onClick={() => setIsShareModalOpen(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold mb-2">Public Recruitment Portal</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Share this link or QR code with candidates so they can apply directly to your company.
            </p>
            
            <div className="flex justify-center mb-6 p-4 bg-white rounded-xl border border-slate-200">
              <QRCodeSVG 
                id="portal-qr-code"
                value={`${window.location.origin}/apply/${user.companyId}`} 
                size={200}
                level="H"
                includeMargin={true}
              />
            </div>
            
            <div className="mb-6">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Direct Link</label>
              <div className="flex">
                <input 
                  type="text" 
                  readOnly 
                  value={`${window.location.origin}/apply/${user.companyId}`}
                  className="flex-1 bg-muted px-3 py-2 text-sm rounded-l-md border border-r-0 border-border focus:outline-none"
                />
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/apply/${user.companyId}`);
                    alert('Link copied to clipboard!');
                  }}
                  className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium rounded-r-md hover:bg-primary/90 transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>

            <button 
              onClick={() => {
                const svg = document.getElementById('portal-qr-code');
                if (svg) {
                  const svgData = new XMLSerializer().serializeToString(svg);
                  const canvas = document.createElement("canvas");
                  const ctx = canvas.getContext("2d");
                  const img = new Image();
                  img.onload = () => {
                    canvas.width = img.width;
                    canvas.height = img.height;
                    ctx?.drawImage(img, 0, 0);
                    const pngFile = canvas.toDataURL("image/png");
                    const downloadLink = document.createElement("a");
                    downloadLink.download = "recruitment-qr-code.png";
                    downloadLink.href = `${pngFile}`;
                    downloadLink.click();
                  };
                  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
                }
              }}
              className="w-full flex items-center justify-center py-2 border border-border rounded-md hover:bg-muted transition-colors font-medium text-sm text-foreground"
            >
              <Download className="w-4 h-4 mr-2" />
              Download QR Code (PNG)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
