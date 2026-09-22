import { Clock } from 'lucide-react';

export default function TimesheetList() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Clock className="mr-2 h-6 w-6 text-primary" />
            Timesheets
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            View and manage employee timesheets
          </p>
        </div>
      </div>
      <div className="bg-card border border-border rounded-xl p-8 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
          <h3 className="text-lg font-medium text-foreground mb-1">Timesheets Module Coming Soon</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            This module is currently under development. Please check back later.
          </p>
        </div>
      </div>
    </div>
  );
}
