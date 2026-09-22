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
    if (days <= 7) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200';
    if (days <= 15) return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200';
    if (days <= 30) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200';
    return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200';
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <ShieldAlert className="h-6 w-6 mr-2 text-destructive" />
            Compliance Tracker
          </h1>
          <p className="text-sm text-muted-foreground">Monitor expiring documents and company registrations.</p>
        </div>
        
        <div className="flex space-x-2 bg-card p-1 rounded-lg border border-border shadow-sm">
          {[7, 15, 30, 60].map(days => (
            <button
              key={days}
              onClick={() => setTimeframe(days)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                timeframe === days 
                  ? 'bg-primary text-primary-foreground shadow' 
                  : 'text-muted-foreground hover:bg-muted'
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
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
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
