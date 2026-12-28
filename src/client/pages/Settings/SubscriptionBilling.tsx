import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { AlertTriangle, Check, Phone } from 'lucide-react';
import { toast } from '@/hooks/useToast';
import { Button, Chip, Choices, Dialog, EmptyState, Figures, LoadingState, Note, PageHeader, Panel, Progress, Table, money, textAction } from '@/components/ui';
import { format } from 'date-fns';

interface FeatureRow {
  name: string;
  starter: boolean | string;
  growth: boolean | string;
  enterprise: boolean | string;
}

const FEATURE_MATRIX: FeatureRow[] = [
  {
    name: 'Employees and profiles',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'QID, passport and company paper alerts',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Digital ID card',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Company papers',
    starter: true,
    growth: true,
    enterprise: true,
  },

  {
    name: 'Employee self-service',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Attendance and timesheets',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Roster and shifts',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Leave, with Qatar sick pay rules',
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Overtime',
    starter: false,
    growth: true,
    enterprise: true,
  },

  {
    name: 'WPS bank file',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Payroll and payslips',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Loans',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Expenses',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Final settlement',
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    name: 'Letters and NOCs',
    starter: false,
    growth: true,
    enterprise: true,
  },

  {
    name: 'Punch devices',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    name: 'Hiring and public job page',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    name: 'Reviews and warnings',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    name: 'HR assistant',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    name: 'Report builder',
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    name: 'Flight tickets',
    starter: false,
    growth: false,
    enterprise: true,
  },

  {
    name: 'People',
    starter: 'Up to 20',
    growth: 'Up to 100',
    enterprise: 'Up to 5,000',
  },
  {
    name: 'Space for papers',
    starter: '1 GB',
    growth: '5 GB',
    enterprise: '20 GB',
  },
  {
    name: 'Help',
    starter: 'Email',
    growth: 'Email and chat first',
    enterprise: 'Phone day and night, visits',
  },
];

export default function SubscriptionBilling() {
  const queryClient = useQueryClient();
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<any>(null);

  // Fetch current company subscription & quota
  const { data: subData, isLoading: isLoadingSub, isError: isSubError, error: subError, refetch: refetchSub } = useQuery({
    queryKey: ['saas-subscription'],
    queryFn: async () => {
      const res = await api.get('/saas/subscription');
      return res.data?.data;
    },
    refetchInterval: 10000
  });

  // Fetch public plans
  const { data: plans = [], isLoading: isLoadingPlans, isError: isPlansError, refetch: refetchPlans } = useQuery({
    queryKey: ['saas-plans'],
    queryFn: async () => {
      const res = await api.get('/saas/plans');
      return res.data?.data;
    }
  });

  // Mutation to switch plan
  const switchPlanMutation = useMutation({
    mutationFn: async (payload: { planCode: string; billingCycle: string }) => {
      const res = await api.post('/saas/subscription/switch-plan', payload);
      return res.data;
    },
    onSuccess: (res) => {
      toast({
        title: 'Plan changed',
        description: res.message,
        type: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['saas-subscription'] });
      queryClient.refetchQueries({ queryKey: ['saas-subscription'] });
      setSelectedPlanForModal(null);
    },
    onError: (err: any) => {
      toast({
        title: 'The plan did not change',
        description: err.response?.data?.message || 'Please call Webbea support.',
        type: 'error',
      });
    }
  });

  if (isLoadingSub || isLoadingPlans) return <LoadingState />;

  if (isSubError || isPlansError) {
    return (
      <Panel>
        <EmptyState title="Your plan did not load" action={<Button onClick={() => { refetchSub(); refetchPlans(); }}>Try again</Button>}>
          {(subError as any)?.response?.data?.message || 'Check your connection.'}
        </EmptyState>
      </Panel>
    );
  }

  const currentPlan = subData?.plan;
  const currentPlanCode = currentPlan?.code || 'STARTER';
  const isSuspended = subData?.status === 'SUSPENDED' || subData?.isSuspended;
  const isExpired = subData?.status === 'EXPIRED' || subData?.isExpired;
  const isTrial = subData?.status === 'TRIALING' || subData?.isTrial;
  const daysLeft = subData?.daysRemaining ?? 14;
  const activeEmp = subData?.activeEmployeesCount ?? 0;
  const quotaEmp = subData?.employeeQuota ?? currentPlan?.maxEmployees ?? 100;
  const percentUsed = Math.min(100, Math.round((activeEmp / quotaEmp) * 100));

  const tierOf = (code: string) => (code === 'ENTERPRISE' ? 'enterprise' : code === 'GROWTH' ? 'growth' : 'starter') as 'starter' | 'growth' | 'enterprise';
  const priceOf = (plan: any) => Number(billingCycle === 'ANNUAL' ? plan?.priceAnnual : plan?.priceMonthly) || 0;
  const per = billingCycle === 'ANNUAL' ? 'a year' : 'a month';
  // What each plan adds on top of the plan before it.
  const adds = (code: string) => {
    const tier = tierOf(code);
    const before = tier === 'enterprise' ? 'growth' : tier === 'growth' ? 'starter' : null;
    return FEATURE_MATRIX.filter((f) => f[tier] === true && (!before || f[before] !== true)).map((f) => f.name);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`You are on ${currentPlan?.nameEn || 'a plan'}`}
        description={`${activeEmp} of ${quotaEmp.toLocaleString()} people used.${isTrial ? ` ${daysLeft} days of trial left.` : subData?.currentPeriodEnd ? ` ${isExpired ? 'Ran out' : 'Good'} until ${format(new Date(subData.currentPeriodEnd), 'd MMMM yyyy')}.` : ''}`}
        actions={<a href="tel:+97430954643" className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-primary hover:bg-muted"><Phone className="h-4 w-4" />Get help, +974 30954643</a>}
      />

      {(isSuspended || isExpired) && (
        <Note tone="bad" icon={<AlertTriangle className="h-5 w-5" />} action={<a className={textAction} href="mailto:info@webbea.qa?subject=Reactivation%20Request%20for%20Workspace">Write to info@webbea.qa</a>}>
          <b className="font-medium text-foreground">{isSuspended ? 'This workspace is stopped.' : 'Your plan has run out.'}</b> Call or write to Webbea to open it again.
        </Note>
      )}

      <Figures items={[
        { value: activeEmp, label: `people, of ${quotaEmp.toLocaleString()} in the plan` },
        { value: `${((currentPlan?.maxStorageMb || 1024) / 1024).toFixed(0)} GB`, label: 'space for papers' },
        { value: money(priceOf(currentPlan)), label: `QAR ${per}` },
      ]} />
      {percentUsed > 80 && <Note tone="wait">You have used {percentUsed}% of the people in your plan.<Progress className="mt-3" value={percentUsed} label="People used" /></Note>}

      <Choices label="How to pay" value={billingCycle} onChange={setBillingCycle} options={[{ value: 'MONTHLY', label: 'Pay monthly' }, { value: 'ANNUAL', label: 'Pay yearly, save 17%' }]} />

      <div className="grid gap-5 lg:grid-cols-3">
        {plans.map((plan: any) => {
          const isCurrent = currentPlanCode === plan.code;
          const before = plan.code === 'ENTERPRISE' ? 'Growth' : plan.code === 'GROWTH' ? 'Starter' : null;
          return (
            <div key={plan.id} className={`flex flex-col rounded-2xl bg-card p-6 ${isCurrent ? 'ring-2 ring-primary' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-medium">{plan.nameEn}</h2>
                {isCurrent && <Chip tone="ok">Your plan</Chip>}
              </div>
              <p className="text-sm text-muted-foreground" dir="auto">{plan.nameAr}</p>
              <p className="mt-3 text-sm text-muted-foreground"><b className="mr-1 text-3xl font-medium tabular-nums text-foreground">{money(priceOf(plan))}</b>QAR {per}</p>
              <p className="mb-4 mt-2 text-sm">Up to {Number(plan.maxEmployees).toLocaleString()} people</p>
              <ul className="mb-6 space-y-2.5 text-sm">
                {before && <li className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Everything in {before}</li>}
                {adds(plan.code).map((name) => <li key={name} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{name}</li>)}
              </ul>
              <div className="mt-auto">
                {isCurrent
                  ? <p className="rounded-lg bg-soft py-3 text-center text-sm font-medium text-soft-foreground">You have this plan</p>
                  : <Button variant="outline" className="w-full" onClick={() => setSelectedPlanForModal(plan)}>Choose {plan.nameEn}</Button>}
              </div>
            </div>
          );
        })}
      </div>

      <Panel title="Compare the plans">
        <Table head={['Page or feature', 'Starter', 'Growth', 'Enterprise']} minWidth={640}>
          {FEATURE_MATRIX.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              {(['starter', 'growth', 'enterprise'] as const).map((tier) => (
                <td key={tier}>
                  {row[tier] === true ? <Check className="h-4 w-4 text-primary" aria-label="Included" /> : row[tier] === false ? <span className="text-muted-foreground">Not included</span> : row[tier]}
                </td>
              ))}
            </tr>
          ))}
        </Table>
      </Panel>

      {selectedPlanForModal && (
        <Dialog
          onClose={() => setSelectedPlanForModal(null)}
          title={`Change to ${selectedPlanForModal.nameEn}?`}
          description={`${money(priceOf(selectedPlanForModal))} QAR ${per}`}
          footer={
            <>
              <Button variant="outline" onClick={() => setSelectedPlanForModal(null)}>Cancel</Button>
              <Button isLoading={switchPlanMutation.isPending} onClick={() => switchPlanMutation.mutate({ planCode: selectedPlanForModal.code, billingCycle })}>Change plan</Button>
            </>
          }
        >
          <div className="space-y-4 text-sm">
            <p>The pages in this plan open for your company straight away.</p>
            {activeEmp > Number(selectedPlanForModal.maxEmployees) && <Note tone="wait">This plan is for up to {selectedPlanForModal.maxEmployees} people. You have {activeEmp}.</Note>}
            <div className="rounded-xl bg-muted p-4">
              <p className="font-medium">Ways to pay</p>
              <p className="mt-1 text-muted-foreground">Company cheque, bank transfer to QNB or CBQ, or card through SkipCash or QPay. You get a tax invoice with the CR number.</p>
              <p className="mt-2"><a className={textAction} href="tel:+97430954643">+974 30954643</a><a className={textAction} href="mailto:info@webbea.qa">info@webbea.qa</a></p>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
