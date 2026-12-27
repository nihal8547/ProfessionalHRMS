import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button, EmptyState, KeyValues, LoadingState, PageHeader, Panel, Split, Table, money, textAction } from '@/components/ui';
import PayslipModal from '@/components/payroll/PayslipModal';
import { payslipAllowances, payslipDeductions, payslipMonth, toPayslipRecord } from './payslip';

export default function MyPayslips() {
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  const { data: payslips = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['ess-payslips'],
    queryFn: async () => {
      const res = await api.get('/ess/payslips');
      return res.data.data;
    }
  });

  if (isLoading) return <LoadingState />;

  const latest = payslips[0];

  return (
    <div className="space-y-6">
      <PageHeader title="My payslips" description="Open one to print it or save it as a PDF." />

      {isError ? (
        <EmptyState title="Your payslips did not load" action={<Button onClick={() => refetch()}>Try again</Button>} />
      ) : !latest ? (
        <EmptyState title="No payslips yet">Your first one shows here after payroll is run.</EmptyState>
      ) : (
        <Split
          aside={
            <Panel title={payslipMonth(latest)}>
              <p className="text-sm text-muted-foreground">You got</p>
              <p className="mb-4 text-3xl font-medium tabular-nums">{money(latest.netSalary)} QAR</p>
              <KeyValues
                items={[
                  ['Basic', money(latest.basicSalary)],
                  ['Housing', money(latest.housingAllowance)],
                  ['Transport', money(latest.transportAllowance)],
                  ['Other', money(latest.otherAllowances)],
                  ['Overtime', money(latest.extraHoursPay)],
                  ['Taken off', payslipDeductions(latest) ? `-${money(payslipDeductions(latest))}` : money(0)]
                ]}
              />
              <Button className="mt-5 w-full" onClick={() => setSelectedRecord(toPayslipRecord(latest))}>Open and save PDF</Button>
            </Panel>
          }
        >
          <Panel flush>
            <Table
              minWidth={560}
              head={[
                'Month',
                ...['Basic', 'Allowances', 'Taken off', 'You got'].map((label) => <span key={label} className="block text-right">{label}</span>),
                <span key="open" className="sr-only">Open</span>
              ]}
            >
              {payslips.map((item: any) => (
                <tr key={item.id}>
                  <td className="font-medium">{payslipMonth(item)}</td>
                  <td className="text-right tabular-nums">{money(item.basicSalary)}</td>
                  <td className="text-right tabular-nums">{money(payslipAllowances(item))}</td>
                  <td className="text-right tabular-nums">{money(payslipDeductions(item))}</td>
                  <td className="text-right font-medium tabular-nums">{money(item.netSalary)}</td>
                  <td className="text-right">
                    <button type="button" className={textAction} onClick={() => setSelectedRecord(toPayslipRecord(item))}>Open</button>
                  </td>
                </tr>
              ))}
            </Table>
          </Panel>
        </Split>
      )}

      <PayslipModal isOpen={!!selectedRecord} onClose={() => setSelectedRecord(null)} record={selectedRecord} />
    </div>
  );
}
