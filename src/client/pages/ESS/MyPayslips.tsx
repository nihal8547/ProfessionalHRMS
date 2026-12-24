import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { FileText, Printer } from 'lucide-react';
import PayslipModal from '@/components/payroll/PayslipModal';

export default function MyPayslips() {
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  const { data: payslips = [], isLoading } = useQuery({
    queryKey: ['ess-payslips'],
    queryFn: async () => {
      const res = await api.get('/ess/payslips');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading your payslips...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center">
          <FileText className="mr-2 h-6 w-6 text-primary" />
          My Payslips
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          View, print, and export your monthly salary slips.
        </p>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {payslips.length === 0 ? (
          <div className="px-6 py-12 text-center text-muted-foreground text-xs sm:text-sm">
            No payslips generated yet.
          </div>
        ) : (
          <>
            {/* Mobile Card List View */}
            <div className="sm:hidden divide-y divide-border">
              {payslips.map((item: any) => {
                const year = item.batch?.year || item.payroll?.year || new Date().getFullYear();
                const month = item.batch?.month || item.payroll?.month || 1;
                const monthFormatted = new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
                const totalAllowances = Number(item.housingAllowance || 0) + Number(item.transportAllowance || 0) + Number(item.otherAllowances || 0) + Number(item.extraHoursPay || 0);
                const totalDeductions = Number(item.absenceDeduction || 0) + Number(item.sickLeaveDeduction || 0) + Number(item.otherDeductions || 0);

                return (
                  <div key={item.id} className="p-4 space-y-3 bg-card">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground text-sm">{monthFormatted}</span>
                      <span className="font-extrabold text-foreground font-mono text-sm">
                        QAR {Number(item.netSalary).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px] p-2.5 rounded-lg bg-muted/40">
                      <div>
                        <p className="text-muted-foreground">Basic</p>
                        <p className="font-semibold text-foreground mt-0.5">{Number(item.basicSalary).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Allowances</p>
                        <p className="font-semibold text-emerald-600 mt-0.5">+{totalAllowances.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Deductions</p>
                        <p className="font-semibold text-rose-600 mt-0.5">-{totalDeductions.toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button 
                        onClick={() => setSelectedRecord({
                          ...item,
                          salaryMonth: monthFormatted,
                          employee: item.employee
                        })}
                        className="text-primary hover:text-primary/80 inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-primary/20 bg-primary/5 active:scale-95"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Payslip
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop / Tablet Table View */}
            <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
              <table className="min-w-full divide-y divide-border min-w-[650px]">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Month / Year</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Basic Salary</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Allowances</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Deductions</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Net Salary</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {payslips.map((item: any) => {
                    const year = item.batch?.year || item.payroll?.year || new Date().getFullYear();
                    const month = item.batch?.month || item.payroll?.month || 1;
                    const monthFormatted = new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
                    
                    const totalAllowances = Number(item.housingAllowance || 0) + Number(item.transportAllowance || 0) + Number(item.otherAllowances || 0) + Number(item.extraHoursPay || 0);
                    const totalDeductions = Number(item.absenceDeduction || 0) + Number(item.sickLeaveDeduction || 0) + Number(item.otherDeductions || 0);

                    return (
                      <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-xs sm:text-sm font-semibold text-foreground">
                          {monthFormatted}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-foreground">
                          QAR {Number(item.basicSalary).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-emerald-600 font-semibold">
                          + QAR {totalAllowances.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-rose-600 font-semibold">
                          - QAR {totalDeductions.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs sm:text-sm font-extrabold text-foreground font-mono">
                          QAR {Number(item.netSalary).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-xs sm:text-sm font-medium">
                          <button 
                            onClick={() => setSelectedRecord({
                              ...item,
                              salaryMonth: monthFormatted,
                              employee: item.employee
                            })}
                            className="text-primary hover:text-primary/80 inline-flex items-center gap-1 font-semibold hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <PayslipModal
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        record={selectedRecord}
      />
    </div>
  );
}
