import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Copy, Download, Edit2, Eye, FileText, Plus, Share2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import CandidateModal from './CandidateModal';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/hooks/useToast';
import { Button, Chip, Choices, Dialog, EmptyState, Field, IconAction, KeyValues, LoadingState, PageHeader, SearchBox, Table, inputClass, textAction, type Tone } from '@/components/ui';

const statuses = ['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'] as const;

const STEP: Record<string, { label: string; tone: Tone; next?: string; action?: string }> = {
  APPLIED: { label: 'New', tone: 'wait', next: 'INTERVIEWING', action: 'Invite to interview' },
  INTERVIEWING: { label: 'Interview', tone: 'wait', next: 'OFFERED', action: 'Make an offer' },
  OFFERED: { label: 'Offer', tone: 'wait', next: 'HIRED', action: 'Mark as hired' },
  HIRED: { label: 'Hired', tone: 'ok' },
  REJECTED: { label: 'Not selected', tone: 'neutral', next: 'APPLIED', action: 'Bring back' },
};

const summary = (c: any) => [
  c.experienceYears && (/^\d+$/.test(c.experienceYears) ? `${c.experienceYears} years` : c.experienceYears),
  c.currentLocation,
  c.expectedSalary && `asks ${Number(c.expectedSalary).toLocaleString()} QAR`,
].filter(Boolean).join(', ');

const cvNote = (c: any) => (c.cvSummary || c.skills || c.education ? 'CV details typed in' : 'No CV yet');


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
        title: 'Moved',
        description: `Now in ${STEP[variables.status]?.label || variables.status}.`,
        type: 'success',
      });
    },
    onError: (err: any) => {
      toast({
        title: 'Not moved',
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

  const applyLink = `${window.location.origin}/apply/${user?.companyId}`;

  const downloadQr = () => {
    const svg = document.getElementById('portal-qr-code');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const downloadLink = document.createElement('a');
      downloadLink.download = 'recruitment-qr-code.png';
      downloadLink.href = canvas.toDataURL('image/png');
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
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
    <div className="space-y-6">
      <PageHeader
        title={candidates.length === 1 ? '1 candidate' : `${candidates.length} candidates`}
        description="Each column is one step. Move a person forward with one button, or drag the card."
        actions={
          <>
            <Link to="/recruitment/vacancies"><Button variant="ghost">Vacancies</Button></Link>
            <Button variant="outline" onClick={() => setIsShareModalOpen(true)}><Share2 className="h-[1.125rem] w-[1.125rem]" />Share apply link</Button>
            <Button onClick={() => setIsModalOpen(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Add a candidate</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Name, position, skill or place" />
        <Field label="Position" className="w-[calc(50%-6px)] sm:w-44">
          <select value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)} className={inputClass}>
            <option value="ALL">All positions</option>
            {positions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="CV" className="w-[calc(50%-6px)] sm:w-40">
          <select value={cvFilter} onChange={(e) => setCvFilter(e.target.value as any)} className={inputClass}>
            <option value="ALL">All CVs</option>
            <option value="FILE">CV file attached</option>
            <option value="MANUAL">CV details typed in</option>
            <option value="NONE">No CV yet</option>
          </select>
        </Field>
        <Field label="Step" className="w-[calc(50%-6px)] sm:w-36">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
            <option value="ALL">All steps</option>
            {statuses.map((s) => <option key={s} value={s}>{STEP[s].label}</option>)}
          </select>
        </Field>
        <Field label="Order" className="w-[calc(50%-6px)] sm:w-44">
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className={inputClass}>
            <option value="NEWEST">Newest first</option>
            <option value="OLDEST">Oldest first</option>
            <option value="NAME_ASC">Name, A to Z</option>
            <option value="SALARY_DESC">Highest salary first</option>
            <option value="SALARY_ASC">Lowest salary first</option>
          </select>
        </Field>
        <Choices label="View" value={viewMode} onChange={setViewMode} options={[{ value: 'board', label: 'Steps' }, { value: 'list', label: 'List' }]} />
      </div>

      {isLoading ? <LoadingState /> : viewMode === 'list' ? (
        <div className="rounded-2xl bg-card p-3 sm:p-4">
          <Table
            minWidth={820}
            head={['Person', 'Position', 'CV', 'Step', '']}
            empty={<EmptyState title="Nobody matches">Clear the search or choose another position.</EmptyState>}
          >
            {filteredCandidates.map((c: any) => (
              <tr key={c.id}>
                <td>
                  <div className="font-medium">{c.firstName} {c.lastName}</div>
                  <div className="text-xs text-muted-foreground">{[c.email, c.phone].filter(Boolean).join(', ')}</div>
                </td>
                <td>
                  <div>{c.appliedPosition}</div>
                  <div className="text-xs text-muted-foreground">{summary(c)}</div>
                </td>
                <td>
                  {c.cvUrl
                    ? <a href={c.cvUrl} target="_blank" rel="noreferrer" className={textAction}><FileText className="h-4 w-4" />Open CV</a>
                    : <span className="text-muted-foreground">{cvNote(c)}</span>}
                </td>
                <td>
                  <select
                    aria-label={`Step for ${c.firstName} ${c.lastName}`}
                    value={c.status}
                    onChange={(e) => updateStatusMutation.mutate({ id: c.id, status: e.target.value })}
                    className={inputClass + ' !w-40'}
                  >
                    {statuses.map((s) => <option key={s} value={s}>{STEP[s].label}</option>)}
                  </select>
                </td>
                <td className="whitespace-nowrap text-right">
                  {c.status === 'HIRED' && <Link to={`/recruitment/onboarding/${c.id}`} className={textAction}>Checklist</Link>}
                  <IconAction label="Open details" onClick={() => setPreviewCandidate(c)}><Eye /></IconAction>
                  <IconAction label="Edit" onClick={() => handleEdit(c)}><Edit2 /></IconAction>
                  <IconAction label="Delete" danger onClick={() => handleDelete(c.id)}><Trash2 /></IconAction>
                </td>
              </tr>
            ))}
          </Table>
        </div>
      ) : (
        <div className="grid grid-flow-col gap-4 overflow-x-auto pb-3 [grid-auto-columns:minmax(196px,1fr)]">
          {statuses.filter((s) => statusFilter === 'ALL' || s === statusFilter).map((status) => {
            const inStep = filteredCandidates.filter((c: any) => c.status === status);
            return (
              <section
                key={status}
                aria-label={STEP[status].label}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('text/plain');
                  const moved = candidates.find((c: any) => c.id === id);
                  if (moved && moved.status !== status) updateStatusMutation.mutate({ id, status });
                }}
                className="flex min-w-0 flex-col gap-2.5"
              >
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-lg font-medium">{STEP[status].label}</h2>
                  <span className="text-sm text-muted-foreground">{inStep.length}</span>
                </div>
                {inStep.map((c: any) => (
                  <article
                    key={c.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
                    className="cursor-grab rounded-2xl bg-card p-4 active:cursor-grabbing"
                  >
                    <button type="button" onClick={() => setPreviewCandidate(c)} className="block w-full text-left">
                      <span className="block font-medium hover:underline">{c.firstName} {c.lastName}</span>
                      <span className="block text-sm text-muted-foreground">{c.appliedPosition}</span>
                    </button>
                    <p className="my-3 text-sm">
                      {summary(c)}
                      <span className="block text-muted-foreground">
                        {c.cvUrl ? <a href={c.cvUrl} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">Open CV</a> : cvNote(c)}
                      </span>
                    </p>
                    {status === 'HIRED'
                      ? <Link to={`/recruitment/onboarding/${c.id}`} className="block"><Button variant="outline" className="w-full">Open checklist</Button></Link>
                      : (
                        <Button
                          variant={status === 'REJECTED' ? 'ghost' : 'secondary'}
                          className="w-full"
                          disabled={updateStatusMutation.isPending}
                          onClick={() => updateStatusMutation.mutate({ id: c.id, status: STEP[status].next! })}
                        >
                          {STEP[status].action}
                        </Button>
                      )}
                    <div className="-mb-2 mt-1 flex items-center justify-between">
                      {status !== 'REJECTED' && status !== 'HIRED'
                        ? <button type="button" className="min-h-[2.75rem] text-sm font-medium text-muted-foreground hover:text-bad-foreground hover:underline" onClick={() => updateStatusMutation.mutate({ id: c.id, status: 'REJECTED' })}>Not selected</button>
                        : <span />}
                      <span className="-mr-2 flex">
                        <IconAction label={`Edit ${c.firstName}`} onClick={() => handleEdit(c)}><Edit2 /></IconAction>
                        <IconAction label={`Delete ${c.firstName}`} danger onClick={() => handleDelete(c.id)}><Trash2 /></IconAction>
                      </span>
                    </div>
                  </article>
                ))}
                {!inStep.length && <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">Nobody here</p>}
              </section>
            );
          })}
        </div>
      )}

      <CandidateModal isOpen={isModalOpen} onClose={handleCloseModal} candidate={selectedCandidate} />

      {previewCandidate && (
        <Dialog
          wide
          onClose={() => setPreviewCandidate(null)}
          title={`${previewCandidate.firstName} ${previewCandidate.lastName}`}
          description={previewCandidate.appliedPosition}
          footer={
            <>
              {previewCandidate.cvUrl && (
                <a href={previewCandidate.cvUrl} target="_blank" rel="noreferrer"><Button variant="outline"><FileText className="h-[1.125rem] w-[1.125rem]" />Open CV</Button></a>
              )}
              <Button onClick={() => { handleEdit(previewCandidate); setPreviewCandidate(null); }}><Edit2 className="h-[1.125rem] w-[1.125rem]" />Edit</Button>
            </>
          }
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Chip tone={STEP[previewCandidate.status]?.tone}>{STEP[previewCandidate.status]?.label}</Chip>
            <span className="text-sm text-muted-foreground">Move to</span>
            <Choices
              label="Step"
              value={previewCandidate.status}
              onChange={(status) => updateStatusMutation.mutate({ id: previewCandidate.id, status })}
              options={statuses.map((s) => ({ value: s, label: STEP[s].label }))}
            />
          </div>
          <div className="grid gap-x-8 sm:grid-cols-2">
            <KeyValues items={[
              ['Email', previewCandidate.email],
              ['Phone', previewCandidate.phone || '-'],
              ['Nationality', previewCandidate.nationality || '-'],
              ['Lives in', previewCandidate.currentLocation || '-'],
            ]} />
            <KeyValues items={[
              ['Asks for', previewCandidate.expectedSalary ? `${Number(previewCandidate.expectedSalary).toLocaleString()} QAR` : '-'],
              ['Experience', previewCandidate.experienceYears || '-'],
              ['Education', previewCandidate.education || '-'],
              ['Can start', previewCandidate.noticePeriod || '-'],
            ]} />
          </div>
          {previewCandidate.skills && <><h3 className="mb-1.5 mt-5 font-medium">Skills</h3><p className="text-sm">{previewCandidate.skills}</p></>}
          {previewCandidate.cvSummary && <><h3 className="mb-1.5 mt-5 font-medium">Work history and notes</h3><p className="whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm">{previewCandidate.cvSummary}</p></>}
        </Dialog>
      )}

      {isShareModalOpen && user && (
        <Dialog
          onClose={() => setIsShareModalOpen(false)}
          title="Share the apply link"
          description="Anyone with this link or QR code can apply to your company. New people show up under New."
        >
          <div className="mx-auto mb-5 w-fit rounded-2xl border border-border bg-white p-3">
            <QRCodeSVG id="portal-qr-code" value={applyLink} size={200} level="H" includeMargin={true} />
          </div>
          <Field label="Link">
            <input type="text" readOnly value={applyLink} className={inputClass} onFocus={(e) => e.target.select()} />
          </Field>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              className="flex-1"
              onClick={() => {
                navigator.clipboard.writeText(applyLink);
                toast({ title: 'Link copied', description: 'Paste it in a message or a job post.', type: 'success' });
              }}
            >
              <Copy className="h-[1.125rem] w-[1.125rem]" />Copy link
            </Button>
            <Button variant="outline" className="flex-1" onClick={downloadQr}><Download className="h-[1.125rem] w-[1.125rem]" />Download QR code</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
