import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { format, addDays, parseISO } from 'date-fns';
import { Button, Dialog, Field, inputClass } from '@/components/ui';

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
        title: 'Almost there',
        description: 'Choose at least one person, a first day and a last day.',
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
        toast({ title: 'Shift saved', description: 'The roster uses the new times.', type: 'success' });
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
        toast({ title: 'Shift saved', description: 'It is on the roster now.', type: 'success' });
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error saving shift:', error);
      toast({
        title: 'Not saved',
        description: error.response?.data?.message || 'Please try again.',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog wide={!editData}
      onClose={onClose}
      title={editData ? 'Edit shift' : 'New shift'}
      footer={
            <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" form="shift-form" isLoading={isSaving}>{editData ? 'Save changes' : 'Save and assign'}</Button>
            </>
          }
    >
        

        <form id="shift-form" onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 sm:gap-6">
          
          {/* LEFT COLUMN: Shift Configuration */}
          <div className="flex-1 space-y-4">
            <h3 className="text-lg font-medium">The shift</h3>
            <Field label="Name"><input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Morning" className={inputClass}
              /></Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <Field label="Starts"><input
                  type="time"
                  name="startTime"
                  required
                  value={formData.startTime}
                  onChange={handleChange} className={inputClass}
                /></Field>
              <Field label="Ends"><input
                  type="time"
                  name="endTime"
                  required
                  value={formData.endTime}
                  onChange={handleChange} className={inputClass}
                /></Field>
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
              <label htmlFor="isSplitShift" className="text-sm font-medium">Split shift, with a long break in the middle</label>
            </div>

            {formData.isSplitShift && (
              <div className="grid grid-cols-2 gap-4 bg-muted/50 p-3 rounded-lg border border-border">
                <Field label="Starts again"><input
                    type="time"
                    name="splitStartTime"
                    required={formData.isSplitShift}
                    value={formData.splitStartTime}
                    onChange={handleChange} className={inputClass}
                  /></Field>
                <Field label="Ends"><input
                    type="time"
                    name="splitEndTime"
                    required={formData.isSplitShift}
                    value={formData.splitEndTime}
                    onChange={handleChange} className={inputClass}
                  /></Field>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mt-2">
              <Field label="Colour on the roster"><input
                  type="color"
                  name="colorCode"
                  value={formData.colorCode}
                  onChange={handleChange} className={inputClass}
                /></Field>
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
                <label htmlFor="isRamadan" className="text-sm">Ramadan shift, 36 hours a week at most</label>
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
                <label htmlFor="isOutdoor" className="text-sm">Outdoor work, summer rules apply</label>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Assignment Configuration */}
          {!editData && (
            <div className="flex-1 space-y-4 border-t md:border-t-0 md:border-l border-border pt-6 md:pt-0 md:pl-6">
              <h3 className="text-lg font-medium">Who works it, and when</h3>

            <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
              <div className="grid grid-cols-2 gap-4">
                <Field label="First day"><input
                    type="date"
                    required
                    value={assignStartDate}
                    onChange={(e) => setAssignStartDate(e.target.value)} className={inputClass}
                  /></Field>
                <Field label="Last day"><input
                    type="date"
                    required
                    value={assignEndDate}
                    onChange={(e) => setAssignEndDate(e.target.value)} className={inputClass}
                  /></Field>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">People</label>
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
                    {selectedEmployees.length} chosen. Choose at least one.
                  </span>
                  <button 
                    type="button" 
                    onClick={() => setSelectedEmployees(employees.map(e => e.id))}
                    className="text-primary hover:underline"
                  >
                    Choose everyone
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}
        </form>
    </Dialog>
  );
}
