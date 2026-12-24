import React, { useState, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import { Save, Download, BarChart2, Table as TableIcon, Calendar, Filter, GripVertical, X } from 'lucide-react';
import api from '../../lib/api';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type FieldDef = { id: string; label: string };

const MODULE_FIELDS: Record<string, FieldDef[]> = {
  EMPLOYEES: [
    { id: 'empCode', label: 'Employee Code' },
    { id: 'firstName', label: 'First Name' },
    { id: 'lastName', label: 'Last Name' },
    { id: 'department', label: 'Department' },
    { id: 'designation', label: 'Designation' },
    { id: 'status', label: 'Status' },
    { id: 'joinDate', label: 'Join Date' },
    { id: 'nationality', label: 'Nationality' }
  ],
  ATTENDANCE: [
    { id: 'empCode', label: 'Employee Code' },
    { id: 'employeeName', label: 'Employee Name' },
    { id: 'department', label: 'Department' },
    { id: 'date', label: 'Date' },
    { id: 'checkIn', label: 'Check In' },
    { id: 'checkOut', label: 'Check Out' },
    { id: 'regularHours', label: 'Regular Hours' },
    { id: 'overtimeHours', label: 'OT Hours' }
  ]
};

const AdvancedReportBuilder = () => {
  const [activeTab, setActiveTab] = useState<'DATA' | 'CHART' | 'SCHEDULE'>('DATA');
  const [module, setModule] = useState('EMPLOYEES');
  const [rowData, setRowData] = useState<any[]>([]);

  // Drag and Drop state
  const [availableFields, setAvailableFields] = useState<FieldDef[]>(MODULE_FIELDS['EMPLOYEES'].slice(4));
  const [selectedFields, setSelectedFields] = useState<FieldDef[]>(MODULE_FIELDS['EMPLOYEES'].slice(0, 4));

  // Chart configuration
  const [chartConfig, setChartConfig] = useState({ xAxis: 'department', yAxis: 'count' });

  // Saved templates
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
        setSavedTemplates(res.data.data.filter((t: any) => t.module === module));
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
      const key = row[chartConfig.xAxis] || 'Unknown';
      aggregated[key] = (aggregated[key] || 0) + 1;
    });

    return Object.keys(aggregated)
      .map(key => ({
        name: key,
        count: aggregated[key]
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10
  };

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
    }
  };

  const handleSaveTemplate = async () => {
    const name = window.prompt("Enter a name for this report template:");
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
        alert("Template saved successfully! ID: " + res.data.data.id);
      }
    } catch (error) {
      console.error('Failed to save template', error);
      alert('Failed to save template');
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    
    // In a real flow, you'd select an existing template ID from a dropdown. 
    // For now, we mock a templateId or require the user to have saved it first.
    const cronExpression = formData.get('cronExpression') as string;
    const emailRecipients = formData.get('emailRecipients') as string;
    const format = formData.get('format') as string;

    const templateId = window.prompt("Enter the Template ID you wish to schedule (save a template first to get an ID):");
    if (!templateId) return;

    try {
      const res = await api.post('/advanced-reports/schedules', {
        templateId,
        cronExpression,
        emailRecipients: emailRecipients.split(',').map(e => e.trim()),
        format
      });
      if (res.data.success) {
        alert("Report Scheduled Successfully!");
      }
    } catch (error) {
      console.error('Failed to schedule', error);
      alert('Failed to create schedule. Make sure Template ID is valid.');
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-none flex justify-between items-center px-6 py-4 bg-white border-b border-gray-200">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Custom Report Builder</h1>
          <p className="text-sm text-gray-500">Drag fields to configure your report</p>
        </div>
        <div className="flex gap-3">
          <select
            className="border-gray-300 rounded-md shadow-sm text-sm focus:ring-blue-500 focus:border-blue-500 py-1.5 px-3 border"
            value={module}
            onChange={e => setModule(e.target.value)}
          >
            <option value="EMPLOYEES">Employees Data</option>
            <option value="ATTENDANCE">Attendance Data</option>
          </select>
          <select
            className="border-gray-300 rounded-md shadow-sm text-sm focus:ring-blue-500 focus:border-blue-500 py-1.5 px-3 border"
            onChange={e => handleLoadTemplate(e.target.value)}
            defaultValue=""
          >
            <option value="" disabled>Load Saved Template</option>
            {savedTemplates.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <button onClick={handleSaveTemplate} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50">
            <Save className="w-4 h-4" /> Save Template
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-blue-700"
          >
            <Download className="w-4 h-4" /> Export Excel
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Field Selector */}
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="w-64 flex-none bg-white border-r border-gray-200 flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-gray-200 bg-gray-50/50">
              <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <Filter className="w-4 h-4" /> Available Fields
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <Droppable droppableId="available">
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef} className="min-h-full space-y-2">
                    {availableFields.map((field, index) => (
                      <Draggable key={field.id} draggableId={field.id} index={index}>
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={`p-2.5 bg-white border rounded-md shadow-sm flex items-center gap-2 text-sm text-gray-700 ${dragSnapshot.isDragging ? 'border-blue-500 shadow-md ring-1 ring-blue-500' : 'border-gray-200 hover:border-blue-300'}`}
                          >
                            <GripVertical className="w-4 h-4 text-gray-400" />
                            {field.label}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Selected Fields Dropzone (Horizontal) */}
            <div className="flex-none bg-white p-4 border-b border-gray-200">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Selected Columns</h2>
              <Droppable droppableId="selected" direction="horizontal">
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="flex flex-wrap gap-2 min-h-[40px] p-2 bg-gray-50 border border-dashed border-gray-300 rounded-lg"
                  >
                    {selectedFields.map((field, index) => (
                      <Draggable key={field.id} draggableId={field.id} index={index}>
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={`flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border rounded-full text-xs font-medium text-blue-700 ${dragSnapshot.isDragging ? 'border-blue-400 shadow-sm' : 'border-blue-200'}`}
                          >
                            <GripVertical className="w-3 h-3 text-blue-400" />
                            {field.label}
                            <button
                              onClick={() => removeField(index)}
                              className="ml-1 hover:text-blue-900 rounded-full p-0.5 hover:bg-blue-100"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {selectedFields.length === 0 && (
                      <span className="text-sm text-gray-400 p-1">Drag fields here</span>
                    )}
                  </div>
                )}
              </Droppable>
            </div>

            {/* View Tabs */}
            <div className="flex-none flex bg-white border-b border-gray-200">
              <button
                onClick={() => setActiveTab('DATA')}
                className={`flex items-center gap-2 px-6 py-2.5 text-sm font-medium border-b-2 ${activeTab === 'DATA' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                <TableIcon className="w-4 h-4" /> Data Grid
              </button>
              <button
                onClick={() => setActiveTab('CHART')}
                className={`flex items-center gap-2 px-6 py-2.5 text-sm font-medium border-b-2 ${activeTab === 'CHART' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                <BarChart2 className="w-4 h-4" /> Chart View
              </button>
              <button
                onClick={() => setActiveTab('SCHEDULE')}
                className={`flex items-center gap-2 px-6 py-2.5 text-sm font-medium border-b-2 ${activeTab === 'SCHEDULE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                <Calendar className="w-4 h-4" /> Schedule
              </button>
            </div>

            {/* View Content */}
            <div className="flex-1 overflow-hidden bg-white">
              {activeTab === 'DATA' && (
                <div className="ag-theme-alpine w-full h-full">
                  <AgGridReact
                    rowData={rowData}
                    columnDefs={columnDefs}
                    pagination={true}
                    paginationPageSize={50}
                    rowSelection="multiple"
                    animateRows={true}
                  />
                </div>
              )}

              {activeTab === 'CHART' && (
                <div className="w-full h-full p-6 flex flex-col">
                  <div className="flex gap-4 mb-6">
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-600">Group By (X-Axis):</label>
                      <select
                        value={chartConfig.xAxis}
                        onChange={e => setChartConfig({ ...chartConfig, xAxis: e.target.value })}
                        className="border-gray-300 rounded text-sm p-1 border"
                      >
                        {selectedFields.map(f => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: '#6B7280', fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '8px',
                            border: 'none',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                          }}
                        />
                        <Legend />
                        <Bar dataKey="count" name="Count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeTab === 'SCHEDULE' && (
                <div className="w-full h-full p-6 bg-gray-50 overflow-y-auto">
                  <div className="max-w-xl mx-auto bg-white p-8 border border-gray-200 rounded-xl shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-gray-900">Schedule Report</h2>
                        <p className="text-sm text-gray-500">Automate delivery of this report via email</p>
                      </div>
                    </div>

                    <form onSubmit={handleScheduleSubmit} className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Schedule Frequency (CRON)
                        </label>
                        <input
                          type="text"
                          name="cronExpression"
                          defaultValue="0 8 * * 1"
                          className="w-full border-gray-300 rounded-md shadow-sm text-sm p-2 border"
                          required
                        />
                        <p className="text-xs text-gray-500 mt-1">Default: Every Monday at 8:00 AM</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email Recipients (Comma separated)
                        </label>
                        <input
                          type="text"
                          name="emailRecipients"
                          placeholder="manager@company.com, hr@company.com"
                          className="w-full border-gray-300 rounded-md shadow-sm text-sm p-2 border"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Export Format</label>
                        <select name="format" className="w-full border-gray-300 rounded-md shadow-sm text-sm p-2 border">
                          <option value="EXCEL">Excel (.xlsx)</option>
                          <option value="PDF">PDF Document</option>
                          <option value="CSV">CSV File</option>
                        </select>
                      </div>

                      <div className="pt-4 flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                        >
                          Create Schedule
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </DragDropContext>
      </div>
    </div>
  );
};

export default AdvancedReportBuilder;
