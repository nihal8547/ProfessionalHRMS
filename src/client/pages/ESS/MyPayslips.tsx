import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { FileText, Download } from 'lucide-react';

export default function MyPayslips() {
  const { data: payslips = [], isLoading } = useQuery({
    queryKey: ['ess-payslips'],
    queryFn: async () => {
      const res = await api.get('/ess/payslips');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="p-8 text-center">Loading your payslips...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center">
          <FileText className="mr-2 h-6 w-6 text-primary" />
          My Payslips
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          View and download your monthly salary slips.
        </p>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Month / Year</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Basic Salary</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Allowances</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Deductions</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Net Salary</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {payslips.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                  No payslips generated yet.
                </td>
              </tr>
            ) : (
              payslips.map((item: any) => (
                <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                    {new Date(item.payroll.year, item.payroll.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">QAR {item.basicSalary}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">+ QAR {item.allowances}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">- QAR {item.deductions}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-foreground">QAR {item.netSalary}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button className="text-primary hover:text-primary/80 flex items-center justify-end w-full">
                      <Download className="w-4 h-4 mr-1" /> PDF
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
