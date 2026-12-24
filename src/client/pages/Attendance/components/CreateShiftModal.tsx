import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { format, addDays, parseISO } from 'date-fns';

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  empCode: string;
  department: string;
}

interface CreateShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  employees?: Employee[];
  editData?: any;
}

export default function CreateShiftModal({ isOpen, onClose, onSuccess, employees = [], editData = null }: CreateShiftModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: editData?.name || '',
    startTime: editData?.startTime || '',
    endTime: editData?.endTime || '',
    isSplitShift: !!editData?.splitStartTime,
    splitStartTime: editData?.splitStartTime || '',
    splitEndTime: editData?.splitEndTime || '',
    colorCode: editData?.colorCode || '#3b82f6',
    isRamadan: editData?.isRamadan || false,
    isOutdoor: editData?.isOutdoor || false,
  });

  useEffect(() => {
    if (editData) {
      setFormData({
        name: editData.name || '',
        startTime: editData.startTime || '',
        endTime: editData.endTime || '',
        isSplitShift: !!editData.splitStartTime,
        splitStartTime: editData.splitStartTime || '',
        splitEndTime: editData.splitEndTime || '',
        colorCode: editData.colorCode || '#3b82f6',
        isRamadan: Boolean(editData.isRamadan),
        isOutdoor: Boolean(editData.isOutdoor),
      });
    } else {
      setFormData({
        name: '',
        startTime: '',
        endTime: '',
        isSplitShift: false,
        splitStartTime: '',
        splitEndTime: '',
        colorCode: '#3b82f6',
        isRamadan: false,
        isOutdoor: false,
      });
      setSelectedEmployees([]);
      setAssignStartDate('');
      setAssignEndDate('');
    }
  }, [editData, isOpen]);

  // Assignment states (Only used in create mode)
  const [assignStartDate, setAssignStartDate] = useState('');
  const [assignEndDate, setAssignEndDate] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleEmployeeToggle = (empId: string) => {
    setSelectedEmployees(prev => 
      prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editData && (selectedEmployees.length === 0 || !assignStartDate || !assignEndDate)) {
      toast({
        title: 'Validation Warning',
        description: 'Please select at least one employee and specify an assignment date range.',
        type: 'info'
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: formData.name,
        startTime: formData.startTime,
        endTime: formData.endTime,
        colorCode: formData.colorCode,
        isRamadan: formData.isRamadan,
        isOutdoor: formData.isOutdoor,
        splitStartTime: formData.isSplitShift ? formData.splitStartTime : null,
        splitEndTime: formData.isSplitShift ? formData.splitEndTime : null,
      };

      if (editData) {
        await api.put(`/shifts/${editData.id}`, payload);
        toast({ title: 'Success', description: 'Shift updated successfully', type: 'success' });
      } else {
        const { data: newShift } = await api.post('/shifts', payload);

        // Bulk assign to users
        const start = parseISO(assignStartDate);
        const end = parseISO(assignEndDate);
        const assignments = [];

        for (let d = start; d <= end; d = addDays(d, 1)) {
          const dateStr = format(d, 'yyyy-MM-dd');
          for (const empId of selectedEmployees) {
            assignments.push({
              employeeId: empId,
              date: dateStr,
              shiftId: newShift.id,
              isOffDay: false
            });
          }
        }

        if (assignments.length > 0) {
          await api.post('/schedules/bulk-assign', { assignments });
        }
        toast({ title: 'Success', description: 'Shift created and assigned successfully', type: 'success' });
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error saving shift:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save shift.',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`bg-card w-full ${editData ? 'max-w-lg' : 'max-w-4xl'} rounded-t-2xl sm:rounded-2xl border border-border shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden`}>
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border shrink-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">{editData ? 'Edit Shift Profile' : 'Create & Assign Shift'}</h2>
          <button onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 flex flex-col md:flex-row gap-4 sm:gap-6 flex-1">
          
          {/* LEFT COLUMN: Shift Configuration */}
          <div className="flex-1 space-y-4">
            <h3 className="font-semibold text-foreground border-b pb-2">Shift Details (Required)</h3>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Shift Name</label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Morning Shift"
                className="w-full border rounded-lg p-2 text-sm bg-background text-foreground"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Start Time</label>
                <input
                  type="time"
                  name="startTime"
                  required
                  value={formData.startTime}
                  onChange={handleChange}
                  className="w-full border rounded-xl p-2.5 min-h-[44px] text-base sm:text-sm bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">End Time</label>
                <input
                  type="time"
                  name="endTime"
                  required
                  value={formData.endTime}
                  onChange={handleChange}
                  className="w-full border rounded-xl p-2.5 min-h-[44px] text-base sm:text-sm bg-background text-foreground"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 py-2">
              <input
                type="checkbox"
                id="isSplitShift"
                name="isSplitShift"
                checked={formData.isSplitShift}
                onChange={handleChange}
                className="rounded text-primary focus:ring-primary h-4 w-4"
              />
              <label htmlFor="isSplitShift" className="text-sm font-medium">This is a Split Shift</label>
            </div>

            {formData.isSplitShift && (
              <div className="grid grid-cols-2 gap-4 bg-muted/50 p-3 rounded-lg border border-border">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">2nd Start Time</label>
                  <input
                    type="time"
                    name="splitStartTime"
                    required={formData.isSplitShift}
                    value={formData.splitStartTime}
                    onChange={handleChange}
                    className="w-full border rounded-lg p-2 text-sm bg-background text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">2nd End Time</label>
                  <input
                    type="time"
                    name="splitEndTime"
                    required={formData.isSplitShift}
                    value={formData.splitEndTime}
                    onChange={handleChange}
                    className="w-full border rounded-lg p-2 text-sm bg-background text-foreground"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mt-2">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Color Code</label>
                <input
                  type="color"
                  name="colorCode"
                  value={formData.colorCode}
                  onChange={handleChange}
                  className="w-full h-10 p-1 border rounded-lg cursor-pointer bg-background"
                />
              </div>
            </div>

            <div className="flex flex-col space-y-2 py-2">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isRamadan"
                  name="isRamadan"
                  checked={formData.isRamadan}
                  onChange={handleChange}
                  className="rounded text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="isRamadan" className="text-sm">Ramadan Shift (Max 36 hrs/week)</label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isOutdoor"
                  name="isOutdoor"
                  checked={formData.isOutdoor}
                  onChange={handleChange}
                  className="rounded text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="isOutdoor" className="text-sm">Outdoor Shift (Summer Restrictions Apply)</label>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Assignment Configuration */}
          {!editData && (
            <div className="flex-1 space-y-4 border-t md:border-t-0 md:border-l border-border pt-6 md:pt-0 md:pl-6">
              <h3 className="font-semibold text-foreground border-b pb-2">User & Date Selection (Required)</h3>

            <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">From Date</label>
                  <input
                    type="date"
                    required
                    value={assignStartDate}
                    onChange={(e) => setAssignStartDate(e.target.value)}
                    className="w-full border rounded-lg p-2 text-sm bg-background text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">To Date</label>
                  <input
                    type="date"
                    required
                    value={assignEndDate}
                    onChange={(e) => setAssignEndDate(e.target.value)}
                    className="w-full border rounded-lg p-2 text-sm bg-background text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Select Employees</label>
                <div className="border border-border rounded-lg max-h-[350px] overflow-y-auto p-2 space-y-1 bg-muted/10">
                  {employees.length === 0 ? (
                    <div className="text-sm text-muted-foreground p-2">No employees available</div>
                  ) : (
                    employees.map(emp => (
                      <label key={emp.id} className="flex items-center space-x-3 p-2 hover:bg-muted rounded cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedEmployees.includes(emp.id)}
                          onChange={() => handleEmployeeToggle(emp.id)}
                          className="rounded text-primary focus:ring-primary h-4 w-4"
                        />
                        <div className="text-sm">
                          <div className="font-medium">{emp.firstName} {emp.lastName}</div>
                          <div className="text-xs text-muted-foreground">{emp.empCode} - {emp.department}</div>
                        </div>
                      </label>
                    ))
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-2 flex justify-between">
                  <span className={selectedEmployees.length === 0 ? "text-destructive font-medium" : ""}>
                    {selectedEmployees.length} selected (at least 1 required)
                  </span>
                  <button 
                    type="button" 
                    onClick={() => setSelectedEmployees(employees.map(e => e.id))}
                    className="text-primary hover:underline"
                  >
                    Select All
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}
        </form>
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-border bg-muted/30 flex items-center justify-end gap-2.5">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2.5 min-h-[44px] border rounded-xl text-xs sm:text-sm font-semibold hover:bg-muted"
          >
            Cancel
          </button>
          <button 
            onClick={handleSubmit} 
            disabled={isSaving} 
            className="px-6 py-2.5 min-h-[44px] bg-primary text-primary-foreground rounded-xl text-xs sm:text-sm font-semibold hover:bg-primary/90 disabled:opacity-70 shadow-sm"
          >
            {isSaving ? 'Saving...' : editData ? 'Save Changes' : 'Create & Assign'}
          </button>
        </div>
      </div>
    </div>
  );
}
