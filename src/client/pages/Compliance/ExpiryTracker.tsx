import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import api from '@/lib/api';
import { Chip, Choices, EmptyState, LoadingState, PageHeader, Panel, Person, Table, inputClass, textAction } from '@/components/ui';

interface ExpiringDoc {
  id: string;
  employeeId: string | null;
  employeeName: string;
  docType: string;
  documentUrl: string;
  expiryDate: string;
  daysRemaining: number;
}

const TYPES = ['QID', 'PASSPORT', 'COMPANY'] as const;
const PAPER: Record<string, string> = { QID: 'Qatar ID', PASSPORT: 'Passport', COMPANY: 'Company paper' };
type Tab = 'ALL' | (typeof TYPES)[number];

export default function ExpiryTracker() {
  const [tab, setTab] = useState<Tab>('ALL');
  const [timeframe, setTimeframe] = useState(60);

  const { data: docs = [], isLoading } = useQuery<ExpiringDoc[]>({
    queryKey: ['expiries', 'all', timeframe],
    queryFn: async () => {
      const lists = await Promise.all(
        TYPES.map(async (type) => {
          const res = await api.get('/employees/expiries/upcoming', { params: { days: timeframe, type } });
          return (res.data?.data?.documents ?? []) as ExpiringDoc[];
        })
      );
      return lists.flat().sort((x, y) => x.daysRemaining - y.daysRemaining);
    },
  });

  // Phone and email come from the employee list, so a reminder opens ready to send.
  const { data: employees = [] } = useQuery<any[]>({
    queryKey: ['employees', 'active'],
    queryFn: async () => (await api.get('/employees?limit=1000')).data.data,
  });
  const contact = new Map(employees.map((e) => [e.id, { phone: e.phone, email: e.user?.email || e.email }]));

  const shown = tab === 'ALL' ? docs : docs.filter((d) => d.docType === tab);
  const count = (type: Tab) => (type === 'ALL' ? docs.length : docs.filter((d) => d.docType === type).length);
  const groups = [
    { title: 'In the next two weeks', text: 'A late QID renewal can cost a fine, so start with these.', items: shown.filter((d) => d.daysRemaining <= 14) },
    { title: `Within ${timeframe} days`, text: 'There is time, but the appointment is easier to book now.', items: shown.filter((d) => d.daysRemaining > 14) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isLoading ? 'Papers to renew' : docs.length === 0 ? 'No papers need renewing' : docs.length === 1 ? '1 paper needs renewing' : `${docs.length} papers need renewing`}
        description="Sorted by what runs out first."
        actions={
          <select aria-label="How far ahead" value={timeframe} onChange={(e) => setTimeframe(Number(e.target.value))} className={`${inputClass} w-auto`}>
            {[7, 15, 30, 60].map((d) => <option key={d} value={d}>Next {d} days</option>)}
          </select>
        }
      />
      <Choices
        label="Which papers"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'ALL', label: `All ${count('ALL')}` },
          { value: 'QID', label: `Qatar IDs ${count('QID')}` },
          { value: 'PASSPORT', label: `Passports ${count('PASSPORT')}` },
          { value: 'COMPANY', label: `Company ${count('COMPANY')}` },
        ]}
      />

      {isLoading ? <LoadingState /> : groups.length === 0 ? (
        <Panel><EmptyState title={`Nothing runs out in the next ${timeframe} days`}>Papers show up here as soon as their date comes near.</EmptyState></Panel>
      ) : groups.map((g) => (
        <Panel key={g.title} title={g.title}>
          <p className="-mt-2 mb-3 text-sm text-muted-foreground">{g.text}</p>
          <Table head={['Belongs to', 'Paper', 'Runs out', 'Time left', <span className="block text-right">Remind</span>]} minWidth={720}>
            {g.items.map((d) => (
              <tr key={d.id}>
                <td>{d.employeeId ? <Link to={`/employees/${d.employeeId}`} className="hover:underline"><Person name={d.employeeName} size={36} /></Link> : <Person name={d.employeeName} size={36} />}</td>
                <td>{PAPER[d.docType] || d.docType}</td>
                <td className="whitespace-nowrap">{format(new Date(d.expiryDate), 'd MMMM yyyy')}</td>
                <td><Chip tone={d.daysRemaining <= 14 ? 'bad' : 'wait'}>{d.daysRemaining <= 0 ? 'Expired' : `${d.daysRemaining} days`}</Chip></td>
                <td className="text-right"><Remind doc={d} contact={d.employeeId ? contact.get(d.employeeId) : undefined} /></td>
              </tr>
            ))}
          </Table>
        </Panel>
      ))}
    </div>
  );
}

/** Opens the user's own mail app or WhatsApp with the reminder already written. */
function Remind({ doc, contact }: { doc: ExpiringDoc; contact?: { phone?: string; email?: string } }) {
  if (!doc.employeeId) return <Link to="/documents" className={textAction}>Open company papers</Link>;
  const paper = PAPER[doc.docType] || 'paper';
  const text = `Hello ${doc.employeeName}, your ${paper} runs out on ${format(new Date(doc.expiryDate), 'd MMMM yyyy')}. Please bring the papers for renewal to HR.`;
  const phone = contact?.phone?.replace(/\D/g, '');
  if (!phone && !contact?.email) return <span className="text-muted-foreground">No phone or email</span>;
  return (
    <span className="inline-flex gap-1">
      {contact?.email && <a className={textAction} href={`mailto:${contact.email}?subject=${encodeURIComponent(`${paper} renewal`)}&body=${encodeURIComponent(text)}`}><Mail className="h-4 w-4" />Email</a>}
      {phone && <a className={textAction} target="_blank" rel="noopener noreferrer" href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`}><MessageSquare className="h-4 w-4" />WhatsApp</a>}
    </span>
  );
}
