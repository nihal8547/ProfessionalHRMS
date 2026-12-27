import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, Search, Filter, ShieldAlert, Mail, MessageSquare } from 'lucide-react';
import api from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';

interface ExpiringDoc {
  id: string;
  employeeId: string;
  employeeName: string;
  docType: string;
  documentUrl: string;
  expiryDate: string;
  daysRemaining: number;
}

export default function ExpiryTracker() {
  const [activeTab, setActiveTab] = useState<'QID' | 'PASSPORT' | 'COMPANY'>('QID');
  const [timeframe, setTimeframe] = useState<number>(30);

  const { data = [], isLoading } = useQuery<ExpiringDoc[]>({
    queryKey: ['expiries', activeTab, timeframe],
    queryFn: async () => {
      const res = await api.get('/employees/expiries/upcoming', {
        params: { days: timeframe, type: activeTab }
      });
      // Guard: return empty array if the shape is unexpected
      return (res.data?.data?.documents ?? []) as ExpiringDoc[];
    },
    initialData: [],          // satisfies TanStack Query: never undefined
    throwOnError: false,      // render gracefully instead of error boundary
  });


  const getStatusColor = (days: number) => {
    if (days <= 7) return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20';
    if (days <= 15) return 'bg-[#F7931E]/12 text-[#C26D08] dark:text-[#F7931E] border-[#F7931E]/25';
    if (days <= 30) return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20';
    return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20';
  };

  const columns: any[] = [
    { header: 'Employee', accessor: 'employeeName' },
    { header: 'Document Type', accessor: 'docType' },
    { 
      header: 'Expiry Date', 
      accessor: (row: ExpiringDoc) => new Date(row.expiryDate).toDateString()
    },
    { 
      header: 'Status', 
      accessor: (row: ExpiringDoc) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(row.daysRemaining)}`}>
          Expires in {row.daysRemaining} days
        </span>
      )
    },
    { 
      header: 'Actions', 
      accessor: (row: ExpiringDoc) => (
        <div className="flex items-center space-x-2">
          <button className="p-1.5 text-muted-foreground hover:text-primary transition-colors bg-muted rounded-md" title="Send Email Reminder">
            <Mail className="h-4 w-4" />
          </button>
          <button className="p-1.5 text-muted-foreground hover:text-green-600 transition-colors bg-muted rounded-md" title="Send WhatsApp Reminder">
            <MessageSquare className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-[16px] sm:text-[18px] font-semibold text-foreground flex items-center gap-2 tracking-tight">
            <ShieldAlert className="h-5 w-5 text-[#F7931E]" />
            Compliance Tracker
          </h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">Monitor expiring documents and company registrations.</p>
        </div>
        
        <div className="flex space-x-1 bg-muted/50 p-1 rounded-xl border border-border">
          {[7, 15, 30, 60].map(days => (
            <button
              key={days}
              onClick={() => setTimeframe(days)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                timeframe === days 
                  ? 'bg-card text-foreground shadow-xs border border-border' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {days} Days
            </button>
          ))}
        </div>
      </div>

      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-6">
          {[
            { id: 'QID', name: 'Expiring QIDs' },
            { id: 'PASSPORT', name: 'Expiring Passports' },
            { id: 'COMPANY', name: 'Company CR & Cards' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`whitespace-nowrap pb-3 px-1 border-b-2 font-medium text-[13px] transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#F7931E] text-[#F7931E] font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      <DataTable 
        data={data || []} 
        columns={columns as any} 
        isLoading={isLoading}
        searchPlaceholder={`Search expiring ${activeTab.toLowerCase()}s...`}
        emptyMessage={`No ${activeTab} expiring in the next ${timeframe} days. You are fully compliant!`}
      />
    </div>
  );
}
