import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Building2, Home, LogOut, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { SystemHealth } from '@/components/dev/SystemHealth';
import {
  Button, Chip, Choices, Dialog, EmptyState, Field, Figures, KeyValues, LoadingState, Logo, Note, PageHeader,
  Panel, PasswordInput, Progress, Sadu, SearchBox, Table, cn, inputClass, money, type Tone
} from '@/components/ui';

interface Tenant {
  id: string;
  nameEn: string;
  nameAr?: string;
  crNumber?: string;
  molId?: string;
  createdAt: string;
  employeeCount: number;
  userCount: number;
  primaryAdminEmail: string;
  subscription: {
    id: string;
    planCode: 'STARTER' | 'GROWTH' | 'ENTERPRISE';
    planName: string;
    status: 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'EXPIRED' | 'CANCELED' | 'SUSPENDED';
    cycle: 'MONTHLY' | 'ANNUAL';
    currentPeriodEnd: string;
    daysRemaining: number;
    maxEmployees: number;
    priceMonthly: string;
  } | null;
}

interface PlatformMetrics {
  totalCompanies: number;
  totalEmployees: number;
  totalUsers: number;
  activeSubscriptions: number;
  trialingSubscriptions: number;
  monthlyRecurringRevenue: number;
}

type PlanCode = NonNullable<Tenant['subscription']>['planCode'];

const PLANS: { code: PlanCode; name: string; detail: string }[] = [
  { code: 'STARTER', name: 'Starter', detail: '199 QAR a month, 20 people' },
  { code: 'GROWTH', name: 'Growth', detail: '499 QAR a month, 100 people' },
  { code: 'ENTERPRISE', name: 'Enterprise', detail: '999 QAR a month, 5,000 people' }
];

const STATES: Record<string, { label: string; tone: Tone; meaning: string }> = {
  ACTIVE: { label: 'Active', tone: 'ok', meaning: 'full access' },
  TRIALING: { label: 'Free trial', tone: 'wait', meaning: '14 days' },
  SUSPENDED: { label: 'Paused', tone: 'bad', meaning: 'nobody there can sign in' },
  PAST_DUE: { label: 'Payment late', tone: 'wait', meaning: 'still open for now' },
  EXPIRED: { label: 'Ended', tone: 'bad', meaning: 'the plan is finished' },
  CANCELED: { label: 'Cancelled', tone: 'neutral', meaning: 'closed' }
};

const FILTERS = ['ALL', 'ACTIVE', 'TRIALING', 'SUSPENDED', 'PAST_DUE', 'EXPIRED'];

const planName = (code?: string) => PLANS.find((p) => p.code === code)?.name || 'Growth';
const shortDate = (value: string) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function StateChip({ tenant }: { tenant: Tenant }) {
  const sub = tenant.subscription;
  const state = STATES[sub?.status || 'TRIALING'];
  return (
    <Chip tone={state.tone}>
      {state.label}{sub?.status === 'TRIALING' && `, ${sub.daysRemaining} days left`}
    </Chip>
  );
}

function PlatformLogin() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const res = await api.post('/saas/admin/login', { email, password });
      login(res.data.data.accessToken, res.data.data.admin);
    } catch (err: any) {
      setError(err.response?.data?.message || 'The email or password is wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout headline="Platform console" text="For the team that runs Alfa HRMS. Companies sign in on their own page." title="Platform sign in">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <div role="alert"><Note tone="bad">{error}</Note></div>}
        <Field label="Admin email">
          <input type="email" required autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <PasswordInput required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button type="submit" size="lg" className="w-full" isLoading={loading}>Sign in</Button>
      </form>
    </AuthLayout>
  );
}

function ManageCompany({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [planCode, setPlanCode] = useState<PlanCode>(tenant.subscription?.planCode || 'GROWTH');
  const [status, setStatus] = useState<string>(tenant.subscription?.status || 'ACTIVE');
  const [extendDays, setExtendDays] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await api.put(`/saas/admin/tenants/${tenant.id}/subscription`, {
        planCode,
        status,
        extendDays: extendDays > 0 ? extendDays : undefined
      });
      await queryClient.invalidateQueries({ queryKey: ['platform'] });
      toast({ title: `${tenant.nameEn} is updated`, type: 'success' });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'The change was not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const openWorkspace = () => {
    localStorage.setItem('dev_selected_company_id', tenant.id);
    queryClient.clear();
    navigate('/');
  };

  return (
    <Dialog
      onClose={onClose}
      title={tenant.nameEn}
      description={`${tenant.primaryAdminEmail || 'No admin'}, since ${shortDate(tenant.createdAt)}`}
      footer={
        <>
          <Button variant="outline" className="mr-auto" onClick={openWorkspace}>Open their workspace</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="manage-company" isLoading={saving}>Save changes</Button>
        </>
      }
    >
      <form id="manage-company" onSubmit={handleSave} className="space-y-5">
        {error && <Note tone="bad">{error}</Note>}
        <KeyValues
          items={[
            ['CR number', tenant.crNumber || 'Not added'],
            ['Ministry of Labour ID', tenant.molId || 'Not added'],
            ['People', `${tenant.employeeCount} of ${tenant.subscription?.maxEmployees || 20}`]
          ]}
        />
        <Field label="Plan">
          <select className={inputClass} value={planCode} onChange={(e) => setPlanCode(e.target.value as PlanCode)}>
            {PLANS.map((p) => <option key={p.code} value={p.code}>{p.name} ({p.detail})</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATES).map(([code, s]) => <option key={code} value={code}>{s.label} ({s.meaning})</option>)}
          </select>
        </Field>
        <div className="flex flex-wrap items-end gap-2.5">
          <Field label="Add days" className="w-32">
            <input type="number" min={0} max={365} className={inputClass} value={extendDays} onChange={(e) => setExtendDays(parseInt(e.target.value) || 0)} />
          </Field>
          <Button type="button" variant="outline" onClick={() => setExtendDays(14)}>14 days</Button>
          <Button type="button" variant="outline" onClick={() => setExtendDays(30)}>30 days</Button>
        </div>
      </form>
    </Dialog>
  );
}

function Companies() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<Tenant | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const metrics = useQuery<PlatformMetrics>({
    queryKey: ['platform', 'metrics'],
    refetchInterval: 15000,
    queryFn: async () => (await api.get('/saas/admin/metrics')).data.data
  });
  const list = useQuery<Tenant[]>({
    queryKey: ['platform', 'tenants', query, filter],
    refetchInterval: 15000,
    queryFn: async () =>
      (await api.get('/saas/admin/tenants', { params: { search: query, status: filter !== 'ALL' ? filter : undefined } })).data.data.tenants
  });

  const m = metrics.data;
  const tenants = list.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={m ? `${m.totalCompanies} ${m.totalCompanies === 1 ? 'company' : 'companies'}` : 'Companies'}
        description="Change a plan, give more days or pause a company."
        actions={
          <Button variant="outline" onClick={() => { metrics.refetch(); list.refetch(); }}>
            <RefreshCw className={cn('h-4 w-4', list.isFetching && 'animate-spin')} />Refresh
          </Button>
        }
      />
      <Figures
        items={[
          { value: m?.activeSubscriptions ?? '–', label: 'Paying companies' },
          { value: m?.trialingSubscriptions ?? '–', label: 'On free trial' },
          { value: m?.totalEmployees ?? '–', label: 'People managed' },
          { value: m ? money(m.monthlyRecurringRevenue) : '–', label: `QAR each month${m ? `, ${money(Number(m.monthlyRecurringRevenue) * 12)} a year` : ''}` }
        ]}
      />
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox className="min-w-[260px] flex-1" value={search} onChange={setSearch} placeholder="Company, CR number or Ministry of Labour ID" />
        <Choices label="Status" value={filter} onChange={setFilter} options={FILTERS.map((f) => ({ value: f, label: f === 'ALL' ? 'All' : STATES[f].label }))} />
      </div>
      <Panel flush>
        {list.isLoading ? (
          <LoadingState />
        ) : list.isError ? (
          <EmptyState title="The companies did not load" action={<Button onClick={() => list.refetch()}>Try again</Button>} />
        ) : (
          <Table
            minWidth={820}
            head={['Company', 'Plan', 'Status', 'People', 'Renews', <span key="m" className="sr-only">Manage</span>]}
            empty={<EmptyState title="No company matches" />}
          >
            {tenants.map((t) => {
              const max = t.subscription?.maxEmployees || 20;
              return (
                <tr key={t.id}>
                  <td>
                    <span className="block font-medium">{t.nameEn}</span>
                    <span className="block text-muted-foreground">CR {t.crNumber || 'not added'}, {t.primaryAdminEmail}</span>
                  </td>
                  <td>{planName(t.subscription?.planCode)}</td>
                  <td><StateChip tenant={t} /></td>
                  <td className="w-36">
                    <span className="mb-1.5 block tabular-nums">{t.employeeCount} of {max.toLocaleString()}</span>
                    <Progress value={Math.min(100, (t.employeeCount / max) * 100)} label={`People in ${t.nameEn}`} />
                  </td>
                  <td>
                    {t.subscription?.currentPeriodEnd ? (
                      <>
                        <span className="block">{shortDate(t.subscription.currentPeriodEnd)}</span>
                        <span className="block text-muted-foreground">{t.subscription.cycle === 'ANNUAL' ? 'Yearly' : 'Monthly'}</span>
                      </>
                    ) : 'Not set'}
                  </td>
                  <td className="text-right"><Button variant="outline" onClick={() => setSelected(t)}>Manage</Button></td>
                </tr>
              );
            })}
          </Table>
        )}
      </Panel>
      {selected && <ManageCompany key={selected.id} tenant={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState<'companies' | 'health'>('companies');

  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || (user as any)?.isSuperAdmin || user?.companyId === 'PLATFORM_SUPER_ADMIN';
  if (!isSuperAdmin) return <PlatformLogin />;

  const item = 'flex min-h-[2.75rem] shrink-0 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium';
  const nav = [
    { id: 'companies' as const, name: 'Companies', icon: Building2 },
    { id: 'health' as const, name: 'System health', icon: Activity }
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <aside className="flex shrink-0 flex-col bg-sidebar text-white md:sticky md:top-0 md:h-screen md:w-[16.5rem]">
        <div className="px-5 py-4"><Logo /></div>
        <Sadu height={8} />
        <nav aria-label="Platform" className="scrollbar-none flex gap-1 overflow-x-auto p-3 md:flex-1 md:flex-col">
          {nav.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-current={view === n.id ? 'page' : undefined}
              onClick={() => setView(n.id)}
              className={cn(item, view === n.id ? 'bg-white text-[#0B3B3F]' : 'text-sidebar-text hover:bg-sidebar-tile')}
            >
              <n.icon className="h-5 w-5" />{n.name}
            </button>
          ))}
          <button type="button" onClick={() => navigate('/')} className={cn(item, 'text-sidebar-text hover:bg-sidebar-tile')}><Home className="h-5 w-5" />Company view</button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className={cn(item, 'text-sidebar-text hover:bg-sidebar-tile md:mt-auto')}
          >
            <LogOut className="h-5 w-5" />Sign out
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:py-8 lg:px-10">
        <div className="mx-auto max-w-[1360px]">
          {view === 'companies' ? (
            <Companies />
          ) : (
            <div className="space-y-6">
              <PageHeader title="System health" description="The server, the database and the latest logs." />
              <SystemHealth />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
