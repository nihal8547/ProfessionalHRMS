import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Users, Search, Briefcase, Mail, Phone, ChevronRight, Edit2, Trash2, Share2, Download, X, FileText, MapPin, GraduationCap, Clock, Eye, LayoutGrid, List, ArrowUpDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusCard } from '@/components/ui/StatusCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import CandidateModal from './CandidateModal';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/hooks/useToast';

const statuses = ['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'] as const;

const statusShortLabel: Record<string, string> = {
  APPLIED: 'Applied',
  INTERVIEWING: 'Interview',
  OFFERED: 'Offer',
  HIRED: 'Hired',
  REJECTED: 'Reject',
};

const statusActiveBtnMap: Record<string, string> = {
  APPLIED: 'bg-amber-500 text-white border-amber-500',
  INTERVIEWING: 'bg-indigo-500 text-white border-indigo-500',
  OFFERED: 'bg-blue-500 text-white border-blue-500',
  HIRED: 'bg-emerald-500 text-white border-emerald-500',
  REJECTED: 'bg-rose-500 text-white border-rose-500',
};

const statusColorMap: Record<string, string> = {
  APPLIED: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
  INTERVIEWING: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
  OFFERED: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
  HIRED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  REJECTED: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export default function CandidatePipeline() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [previewCandidate, setPreviewCandidate] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [cvFilter, setCvFilter] = useState<'ALL' | 'FILE' | 'MANUAL' | 'NONE'>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'NAME_ASC' | 'SALARY_DESC' | 'SALARY_ASC'>('NEWEST');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');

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
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      if (previewCandidate && previewCandidate.id === variables.id) {
        setPreviewCandidate((prev: any) => prev ? { ...prev, status: variables.status } : null);
      }
      toast({
        title: 'Status Updated',
        description: `Candidate moved to ${variables.status}`,
        type: 'success',
      });
    },
    onError: (err: any) => {
      toast({
        title: 'Status Update Failed',
        description: err.response?.data?.message || 'Could not update candidate status',
        type: 'error',
      });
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

  const positions = useMemo(() => {
    const set = new Set<string>();
    candidates.forEach((c: any) => {
      if (c.appliedPosition) set.add(c.appliedPosition);
    });
    return Array.from(set).sort();
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return candidates
      .filter((c: any) => {
        if (q) {
          const match =
            c.firstName?.toLowerCase().includes(q) ||
            c.lastName?.toLowerCase().includes(q) ||
            c.email?.toLowerCase().includes(q) ||
            c.appliedPosition?.toLowerCase().includes(q) ||
            c.skills?.toLowerCase().includes(q) ||
            c.currentLocation?.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (positionFilter !== 'ALL' && c.appliedPosition !== positionFilter) return false;
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        if (cvFilter === 'FILE' && !c.cvUrl) return false;
        if (cvFilter === 'MANUAL' && !(c.cvSummary || c.skills || c.experienceYears || c.education)) return false;
        if (cvFilter === 'NONE' && (c.cvUrl || c.cvSummary || c.skills || c.experienceYears || c.education)) return false;
        return true;
      })
      .sort((a: any, b: any) => {
        if (sortBy === 'OLDEST') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (sortBy === 'NAME_ASC') return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        if (sortBy === 'SALARY_DESC') return Number(b.expectedSalary || 0) - Number(a.expectedSalary || 0);
        if (sortBy === 'SALARY_ASC') return Number(a.expectedSalary || 0) - Number(b.expectedSalary || 0);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [candidates, searchTerm, positionFilter, statusFilter, cvFilter, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[16px] sm:text-[18px] font-semibold text-foreground tracking-tight">
              Recruitment Pipeline
            </h1>
            <Badge tone="orange">{candidates.length} CVs</Badge>
          </div>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            Upload, sort, and manage local CVs and track candidate status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/recruitment/vacancies">
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs rounded-lg">
              <Briefcase className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
              Vacancies
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsShareModalOpen(true)}
            className="h-8 px-2.5 text-xs rounded-lg border-emerald-500/30 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/15"
          >
            <Share2 className="w-3.5 h-3.5 mr-1.5" />
            Portal Link
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            className="h-8 px-3 text-xs rounded-lg font-semibold"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add Candidate
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard title="Total Candidates" value={candidates.length} icon={Users} variant="primary" />
        <StatusCard title="New Applications" value={candidates.filter((c: any) => c.status === 'APPLIED').length} icon={Briefcase} variant="orange" />
        <StatusCard title="In Interviews" value={candidates.filter((c: any) => c.status === 'INTERVIEWING').length} icon={Phone} variant="purple" />
        <StatusCard title="Hired" value={candidates.filter((c: any) => c.status === 'HIRED').length} icon={Users} variant="success" />
      </div>

      {/* HR Local CV Filter, Sort & View Controls */}
      <div className="bg-card border border-border rounded-2xl p-3 flex flex-wrap items-center gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search name, position, skills, location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-8 pl-8 pr-3 rounded-lg border border-border bg-muted/40 text-xs text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:border-[#F7931E]"
          />
        </div>

        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          className="h-8 px-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
        >
          <option value="ALL">All Positions</option>
          {positions.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={cvFilter}
          onChange={(e) => setCvFilter(e.target.value as any)}
          className="h-8 px-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
        >
          <option value="ALL">All CVs</option>
          <option value="FILE">With CV File</option>
          <option value="MANUAL">With CV Details</option>
          <option value="NONE">No CV Attached</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 px-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <div className="relative flex items-center">
          <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-8 pl-7 pr-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-[#F7931E] cursor-pointer"
          >
            <option value="NEWEST">Sort: Newest</option>
            <option value="OLDEST">Sort: Oldest</option>
            <option value="NAME_ASC">Sort: Name (A-Z)</option>
            <option value="SALARY_DESC">Salary: High → Low</option>
            <option value="SALARY_ASC">Salary: Low → High</option>
          </select>
        </div>

        {/* Board vs CV List Switcher */}
        <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40 ml-auto">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'board' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'list' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            CV List
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-sm text-muted-foreground">Loading pipeline...</div>
      ) : viewMode === 'list' ? (
        /* Modern CV Management Table View */
        <div className="bg-card rounded-2xl border border-border shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead className="bg-muted/60 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Position & Details</th>
                  <th className="py-3 px-4">CV / Resume</th>
                  <th className="py-3 px-4">Quick Status Change</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-[13px]">
                {filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                      No candidates match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((candidate: any) => (
                    <tr key={candidate.id} className="hover:bg-[#F7931E]/[0.04] dark:hover:bg-muted/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{candidate.firstName} {candidate.lastName}</div>
                        <div className="text-xs text-muted-foreground">{candidate.email}</div>
                        {candidate.phone && <div className="text-[11px] text-muted-foreground">{candidate.phone}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-foreground">{candidate.appliedPosition}</div>
                        <div className="text-xs text-muted-foreground flex flex-wrap gap-2 mt-0.5">
                          {candidate.experienceYears && <span>{candidate.experienceYears}</span>}
                          {candidate.currentLocation && <span>• {candidate.currentLocation}</span>}
                          {candidate.expectedSalary && <span>• QAR {candidate.expectedSalary}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {candidate.cvUrl ? (
                          <a
                            href={candidate.cvUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-500/20"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            View CV
                          </a>
                        ) : candidate.cvSummary || candidate.skills ? (
                          <button
                            onClick={() => setPreviewCandidate(candidate)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-muted text-foreground text-xs font-medium hover:bg-muted/80"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Manual CV
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">No CV</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {statuses.map((s) => (
                            <button
                              key={s}
                              type="button"
                              disabled={updateStatusMutation.isPending}
                              onClick={() => updateStatusMutation.mutate({ id: candidate.id, status: s })}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                                candidate.status === s
                                  ? statusActiveBtnMap[s]
                                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'
                              }`}
                            >
                              {statusShortLabel[s]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setPreviewCandidate(candidate)}
                            className="p-1.5 text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted rounded-lg border border-border"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleEdit(candidate)}
                            className="p-1.5 text-muted-foreground hover:text-blue-600 bg-muted/40 hover:bg-blue-500/10 rounded-lg border border-border"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(candidate.id)}
                            className="p-1.5 text-muted-foreground hover:text-rose-600 bg-muted/40 hover:bg-rose-500/10 rounded-lg border border-border"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {statuses.map(status => (
            <div key={status} className="bg-muted/40 rounded-2xl p-3 border border-border flex flex-col min-h-[220px]">
              <div className="flex justify-between items-center mb-3 px-1">
                <h3 className="font-semibold text-xs tracking-wide text-foreground">{status}</h3>
                <span className="bg-card text-[11px] font-semibold px-2 py-0.5 rounded-full border border-border">
                  {filteredCandidates.filter((c: any) => c.status === status).length}
                </span>
              </div>

              <div className="space-y-3">
                {filteredCandidates.filter((c: any) => c.status === status).map((candidate: any) => (
                  <div key={candidate.id} className="bg-card border border-border rounded-lg p-3.5 shadow-sm hover:shadow-md transition-shadow relative group">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="font-semibold text-sm text-foreground leading-snug">
                        {candidate.firstName} {candidate.lastName}
                      </div>
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={() => setPreviewCandidate(candidate)}
                          className="p-1 text-muted-foreground hover:text-primary bg-background rounded border border-border transition-colors"
                          title="View CV & Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEdit(candidate)}
                          className="p-1 text-muted-foreground hover:text-primary bg-background rounded border border-border transition-colors"
                          title="Edit Candidate"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(candidate.id)}
                          className="p-1 text-muted-foreground hover:text-destructive bg-background rounded border border-border transition-colors"
                          title="Delete Candidate"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-primary font-medium mb-2">{candidate.appliedPosition}</div>
                    
                    <div className="text-xs text-muted-foreground flex items-center mb-1 truncate">
                      <Mail className="w-3 h-3 mr-1.5 shrink-0" />
                      <span className="truncate">{candidate.email}</span>
                    </div>
                    {candidate.phone && (
                      <div className="text-xs text-muted-foreground flex items-center mb-2">
                        <Phone className="w-3 h-3 mr-1.5 shrink-0" /> {candidate.phone}
                      </div>
                    )}

                    {/* Quick CV Info Badges */}
                    {(candidate.experienceYears || candidate.education || candidate.currentLocation) && (
                      <div className="flex flex-wrap gap-1.5 mt-2 mb-1">
                        {candidate.experienceYears && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-[11px] text-foreground">
                            <Clock className="w-2.5 h-2.5 mr-1 text-muted-foreground" />
                            {candidate.experienceYears}
                          </span>
                        )}
                        {candidate.education && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-[11px] text-foreground max-w-[140px] truncate">
                            <GraduationCap className="w-2.5 h-2.5 mr-1 shrink-0 text-muted-foreground" />
                            <span className="truncate">{candidate.education}</span>
                          </span>
                        )}
                        {candidate.currentLocation && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-[11px] text-foreground">
                            <MapPin className="w-2.5 h-2.5 mr-1 text-muted-foreground" />
                            {candidate.currentLocation}
                          </span>
                        )}
                      </div>
                    )}

                    {(candidate.cvUrl || candidate.cvSummary || candidate.skills) && (
                      <div className="mt-2.5 pt-2.5 border-t border-border flex flex-wrap gap-2 items-center justify-between">
                        {candidate.cvUrl ? (
                          <a 
                            href={candidate.cvUrl} 
                            target="_blank" 
                            rel="noreferrer"
                            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline flex items-center"
                          >
                            <FileText className="w-3.5 h-3.5 mr-1" />
                            View CV
                          </a>
                        ) : (
                          <button
                            onClick={() => setPreviewCandidate(candidate)}
                            className="text-xs font-medium text-primary hover:underline flex items-center cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 mr-1" />
                            CV Details
                          </button>
                        )}
                        {candidate.skills && (
                          <span className="text-[11px] text-muted-foreground truncate max-w-[140px]" title={candidate.skills}>
                            {candidate.skills}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-3 pt-2.5 border-t border-border space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {statuses.map((s) => (
                          <button
                            key={s}
                            type="button"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ id: candidate.id, status: s })}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                              candidate.status === s
                                ? statusActiveBtnMap[s]
                                : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'
                            }`}
                          >
                            {statusShortLabel[s]}
                          </button>
                        ))}
                      </div>
                      
                      {candidate.status === 'HIRED' && (
                        <Link to={`/recruitment/onboarding/${candidate.id}`} className="text-xs flex items-center text-emerald-600 dark:text-emerald-400 hover:underline font-semibold">
                          Onboarding Checklist <ChevronRight className="w-3 h-3 ml-0.5" />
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

      {/* Candidate CV & Details Preview Modal */}
      {previewCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card w-full max-w-2xl rounded-xl border border-border shadow-lg flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-start px-6 py-4 border-b border-border">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  {previewCandidate.firstName} {previewCandidate.lastName}
                </h2>
                <p className="text-sm text-primary font-medium">{previewCandidate.appliedPosition}</p>
              </div>
              <button
                onClick={() => setPreviewCandidate(null)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 border border-border">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Pipeline Status:</span>
                  <select
                    value={previewCandidate.status}
                    onChange={(e) => updateStatusMutation.mutate({ id: previewCandidate.id, status: e.target.value })}
                    disabled={updateStatusMutation.isPending}
                    className={`text-xs font-semibold rounded-md px-2.5 py-1.5 border cursor-pointer focus:outline-none ${statusColorMap[previewCandidate.status] || 'bg-background border-input text-foreground'}`}
                  >
                    {statuses.map(s => <option key={s} value={s} className="bg-background text-foreground">{s}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  {previewCandidate.cvUrl && (
                    <a
                      href={previewCandidate.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-medium flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Open / Download CV
                    </a>
                  )}
                  <button
                    onClick={() => {
                      const cand = previewCandidate;
                      setPreviewCandidate(null);
                      handleEdit(cand);
                    }}
                    className="px-3 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-muted-foreground block">Email</span>
                  <span className="font-medium text-foreground">{previewCandidate.email}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Phone</span>
                  <span className="font-medium text-foreground">{previewCandidate.phone || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Nationality</span>
                  <span className="font-medium text-foreground">{previewCandidate.nationality || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Expected Salary</span>
                  <span className="font-medium text-foreground">
                    {previewCandidate.expectedSalary ? `QAR ${previewCandidate.expectedSalary}` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Experience</span>
                  <span className="font-medium text-foreground">{previewCandidate.experienceYears || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Education</span>
                  <span className="font-medium text-foreground">{previewCandidate.education || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Current Location</span>
                  <span className="font-medium text-foreground">{previewCandidate.currentLocation || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Notice Period</span>
                  <span className="font-medium text-foreground">{previewCandidate.noticePeriod || '—'}</span>
                </div>
              </div>

              {previewCandidate.skills && (
                <div>
                  <span className="text-xs text-muted-foreground block mb-1">Key Skills</span>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border text-foreground">
                    {previewCandidate.skills}
                  </div>
                </div>
              )}

              {previewCandidate.cvSummary && (
                <div>
                  <span className="text-xs text-muted-foreground block mb-1">CV Summary / Work History / Notes</span>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border text-foreground whitespace-pre-wrap leading-relaxed">
                    {previewCandidate.cvSummary}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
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
