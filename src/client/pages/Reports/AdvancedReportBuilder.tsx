import React, { useState, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import { Download, GripVertical, Plus, Save, X } from 'lucide-react';
import api from '../../lib/api';
import { toast } from '@/hooks/useToast';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { BarList, Button, Choices, Dialog, Field, PageHeader, Panel, Split, inputClass } from '@/components/ui';

ModuleRegistry.registerModules([AllCommunityModule]);

type FieldDef = { id: string; label: string };

const MODULE_FIELDS: Record<string, FieldDef[]> = {
  EMPLOYEES: [
    { id: 'empCode', label: 'Code' },
    { id: 'firstName', label: 'First name' },
    { id: 'lastName', label: 'Last name' },
    { id: 'department', label: 'Department' },
    { id: 'designation', label: 'Job' },
    { id: 'status', label: 'Status' },
    { id: 'joinDate', label: 'Joined' },
    { id: 'nationality', label: 'Nationality' }
  ],
  ATTENDANCE: [
    { id: 'empCode', label: 'Code' },
    { id: 'employeeName', label: 'Name' },
    { id: 'department', label: 'Department' },
    { id: 'date', label: 'Date' },
    { id: 'checkIn', label: 'In' },
    { id: 'checkOut', label: 'Out' },
    { id: 'regularHours', label: 'Hours' },
    { id: 'overtimeHours', label: 'Overtime' }
  ]
};

export default function AdvancedReportBuilder() {
  const [activeTab, setActiveTab] = useState<'DATA' | 'CHART'>('DATA');
  const [module, setModule] = useState('EMPLOYEES');
  const [rowData, setRowData] = useState<any[]>([]);

  // Drag and Drop state
  const [availableFields, setAvailableFields] = useState<FieldDef[]>(MODULE_FIELDS['EMPLOYEES'].slice(4));
  const [selectedFields, setSelectedFields] = useState<FieldDef[]>(MODULE_FIELDS['EMPLOYEES'].slice(0, 4));

  // Chart configuration
  const [chartConfig, setChartConfig] = useState({ xAxis: 'department', yAxis: 'count' });

  // Saved templates
  const [naming, setNaming] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<any[]>([]);

  // Update available fields when module changes
  useEffect(() => {
    const allFields = MODULE_FIELDS[module] || [];
    setAvailableFields(allFields.slice(4));
    setSelectedFields(allFields.slice(0, 4));
    fetchReportData(module);
    fetchTemplates();
  }, [module]);

  const fetchTemplates = async () => {
    try {
      const res = await api.get('/advanced-reports/templates');
      if (res.data.success) {
        setSavedTemplates(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch templates', error);
    }
  };

  const handleLoadTemplate = (templateId: string) => {
    const template = savedTemplates.find(t => t.id === templateId);
    if (!template || !template.configuration) return;

    if (template.configuration.columns) {
      setSelectedFields(template.configuration.columns);
      
      // Update available fields by removing selected ones from all module fields
      const allFields = MODULE_FIELDS[module] || [];
      const selectedIds = template.configuration.columns.map((f: any) => f.id);
      setAvailableFields(allFields.filter(f => !selectedIds.includes(f.id)));
    }

    if (template.configuration.chartConfig) {
      setChartConfig(template.configuration.chartConfig);
    }
  };

  const fetchReportData = async (mod: string) => {
    try {
      const res = await api.post('/advanced-reports/generate', { module: mod, filters: {}, limit: 5000 });
      if (res.data.success) {
        setRowData(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch report data', error);
    }
  };

  const onDragEnd = (result: DropResult) => {
    const { source, destination } = result;
    if (!destination) return;

    if (source.droppableId === destination.droppableId) {
      // Reordering within the same list
      const items = source.droppableId === 'available' ? Array.from(availableFields) : Array.from(selectedFields);
      const [reorderedItem] = items.splice(source.index, 1);
      items.splice(destination.index, 0, reorderedItem);

      if (source.droppableId === 'available') {
        setAvailableFields(items);
      } else {
        setSelectedFields(items);
      }
    } else {
      // Moving between lists
      const sourceItems = source.droppableId === 'available' ? Array.from(availableFields) : Array.from(selectedFields);
      const destItems = destination.droppableId === 'available' ? Array.from(availableFields) : Array.from(selectedFields);

      const [movedItem] = sourceItems.splice(source.index, 1);
      destItems.splice(destination.index, 0, movedItem);

      if (source.droppableId === 'available') {
        setAvailableFields(sourceItems);
        setSelectedFields(destItems);
      } else {
        setSelectedFields(sourceItems);
        setAvailableFields(destItems);
      }
    }
  };

  const addField = (field: FieldDef) => {
    setAvailableFields(availableFields.filter((f) => f.id !== field.id));
    setSelectedFields([...selectedFields, field]);
  };

  const removeField = (index: number) => {
    const newSelected = [...selectedFields];
    const [removed] = newSelected.splice(index, 1);
    setSelectedFields(newSelected);
    setAvailableFields([...availableFields, removed]);
  };

  // Convert selected fields to AG Grid Column Defs
  const columnDefs = selectedFields.map(field => ({
    field: field.id,
    headerName: field.label,
    sortable: true,
    filter: true,
    resizable: true
  }));

  const getChartData = () => {
    if (!rowData || rowData.length === 0) return [];
    const aggregated: Record<string, number> = {};

    rowData.forEach(row => {
      const key = String(row[chartConfig.xAxis] || 'Not set');
      aggregated[key] = (aggregated[key] || 0) + 1;
    });

    return Object.keys(aggregated)
      .map(key => ({
        label: key,
        value: aggregated[key]
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10); // Top 10
  };

  const ownTemplates = savedTemplates.filter((t) => t.module === module);
  const chartData = getChartData();

  const handleExport = async () => {
    try {
      const res = await api.post(
        '/advanced-reports/export',
        {
          module,
          filters: {},
          columns: columnDefs
        },
        { responseType: 'blob' }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${module}_Report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (error) {
      console.error('Failed to export', error);
      toast({ title: 'The file was not made', type: 'error' });
    }
  };

  const handleSaveTemplate = async () => {
    const name = templateName.trim();
    if (!name) return;

    try {
      const configuration = { columns: selectedFields, chartConfig };
      const res = await api.post('/advanced-reports/templates', {
        name,
        description: `Custom ${module} report`,
        module,
        configuration,
        isPublic: false
      });
      if (res.data.success) {
        setNaming(false);
        setTemplateName('');
        fetchTemplates();
        toast({ title: 'Report saved', description: 'You can open it again, or send it by email.', type: 'success' });
      }
    } catch (error) {
      console.error('Failed to save template', error);
      toast({ title: 'The report was not saved', type: 'error' });
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    
    const cronExpression = formData.get('cronExpression') as string;
    const emailRecipients = formData.get('emailRecipients') as string;
    const format = formData.get('format') as string;

    const templateId = formData.get('templateId') as string;

    try {
      const res = await api.post('/advanced-reports/schedules', {
        templateId,
        cronExpression,
        emailRecipients: emailRecipients.split(',').map(e => e.trim()),
        format
      });
      if (res.data.success) {
        toast({ title: 'Schedule started', type: 'success' });
      }
    } catch (error) {
      console.error('Failed to schedule', error);
      toast({ title: 'The schedule was not made', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Build your own report"
        description="Add columns on the right. The report changes as you go."
        back={{ label: 'All reports', to: '/reports' }}
        actions={
          <>
            <Button variant="outline" onClick={() => setNaming(true)} disabled={selectedFields.length === 0}><Save className="mr-2 h-4 w-4" />Save this report</Button>
            <Button onClick={handleExport} disabled={selectedFields.length === 0}><Download className="mr-2 h-4 w-4" />Download Excel</Button>
          </>
        }
      />
      <div className="flex flex-wrap gap-3">
        <Field label="Start with" className="w-full sm:w-56">
          <select className={inputClass} value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="EMPLOYEES">People</option>
            <option value="ATTENDANCE">Attendance</option>
          </select>
        </Field>
        <Field label="Saved reports" className="w-full sm:w-64">
          <select key={module} className={inputClass} onChange={(e) => handleLoadTemplate(e.target.value)} defaultValue="">
            <option value="" disabled>{ownTemplates.length ? 'Open a saved report' : 'None yet'}</option>
            {ownTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Split
          aside={
            <>
              <Panel title="In your report">
                <p className="-mt-2 mb-3 text-sm text-muted-foreground">Drag to change the order.</p>
                <Droppable droppableId="selected">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="min-h-[3.25rem] space-y-2">
                      {selectedFields.map((field, index) => (
                        <Draggable key={field.id} draggableId={field.id} index={index}>
                          {(drag) => (
                            <div ref={drag.innerRef} {...drag.draggableProps} {...drag.dragHandleProps} className="flex min-h-[2.875rem] items-center gap-2 rounded-lg bg-soft pl-3 text-sm text-soft-foreground">
                              <GripVertical className="h-4 w-4 opacity-60" />
                              <span className="flex-1">{field.label}</span>
                              <button type="button" aria-label={`Remove ${field.label}`} onClick={() => removeField(index)} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-card"><X className="h-4 w-4" /></button>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {selectedFields.length === 0 && <p className="text-sm text-muted-foreground">Add at least one column.</p>}
                    </div>
                  )}
                </Droppable>
                <h3 className="mb-3 mt-6 font-medium">Add a column</h3>
                <Droppable droppableId="available">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="min-h-[3.25rem] space-y-2">
                      {availableFields.map((field, index) => (
                        <Draggable key={field.id} draggableId={field.id} index={index}>
                          {(drag) => (
                            <div ref={drag.innerRef} {...drag.draggableProps} {...drag.dragHandleProps}>
                              <button type="button" onClick={() => addField(field)} className="flex min-h-[2.875rem] w-full items-center gap-2 rounded-lg border border-border bg-card px-3 text-left text-sm hover:bg-muted"><Plus className="h-4 w-4 text-primary" />{field.label}</button>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {availableFields.length === 0 && <p className="text-sm text-muted-foreground">Every column is in your report.</p>}
                    </div>
                  )}
                </Droppable>
              </Panel>
            </>
          }
        >
          <Panel
            title={`${rowData.length.toLocaleString()} rows`}
            actions={<Choices label="Show as" value={activeTab} onChange={setActiveTab} options={[{ value: 'DATA', label: 'Table' }, { value: 'CHART', label: 'Chart' }]} />}
          >
            {activeTab === 'DATA' ? (
              <div className="ag-theme-alpine hrms-grid h-[520px] w-full">
                <AgGridReact theme="legacy" rowData={rowData} columnDefs={columnDefs} defaultColDef={{ flex: 1, minWidth: 130 }} pagination paginationPageSize={50} animateRows />
              </div>
            ) : (
              <>
                <Field label="Count by" className="mb-5 max-w-[240px]">
                  <select className={inputClass} value={chartConfig.xAxis} onChange={(e) => setChartConfig({ ...chartConfig, xAxis: e.target.value })}>
                    {(MODULE_FIELDS[module] || []).map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                </Field>
                <BarList items={chartData} />
                {chartData.length === 10 && <p className="mt-4 text-sm text-muted-foreground">These are the ten biggest groups.</p>}
              </>
            )}
          </Panel>

          <Panel title="Send it by email">
            {savedTemplates.length === 0 ? (
              <p className="text-sm text-muted-foreground">Save a report first, then choose when to send it.</p>
            ) : (
              <form onSubmit={handleScheduleSubmit} className="grid gap-5 sm:grid-cols-2">
                <Field label="Which report?">
                  <select name="templateId" className={inputClass} required>{savedTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                </Field>
                <Field label="How often?">
                  <select name="cronExpression" className={inputClass}>
                    <option value="0 8 * * 1">Every Monday, 8:00</option>
                    <option value="0 8 * * 0">Every Sunday, 8:00</option>
                    <option value="0 8 * * *">Every day, 8:00</option>
                    <option value="0 9 1 * *">1st of each month, 9:00</option>
                  </select>
                </Field>
                <Field label="Send to" hint="Put a comma between two emails."><input type="text" name="emailRecipients" placeholder="manager@company.com, hr@company.com" className={inputClass} required /></Field>
                <Field label="As">
                  <select name="format" className={inputClass}><option value="EXCEL">Excel</option><option value="PDF">PDF</option><option value="CSV">CSV</option></select>
                </Field>
                <div><Button type="submit">Start sending</Button></div>
              </form>
            )}
          </Panel>
        </Split>
      </DragDropContext>

      <Dialog
        open={naming}
        onClose={() => setNaming(false)}
        title="Save this report"
        footer={<><Button variant="outline" onClick={() => setNaming(false)}>Cancel</Button><Button onClick={handleSaveTemplate} disabled={!templateName.trim()}>Save</Button></>}
      >
        <Field label="Name"><input autoFocus className={inputClass} value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Overtime by department" /></Field>
      </Dialog>
    </div>
  );
}
