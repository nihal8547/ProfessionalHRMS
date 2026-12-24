import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Plus, Trash2, Edit2, Save } from 'lucide-react';

interface Question {
  id: string;
  text: string;
  type: 'rating' | 'text' | 'yes_no';
}

interface Template {
  id: string;
  name: string;
  description?: string;
  department?: string;
  questions: Question[];
}

export default function TemplateManager() {
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [newTemplate, setNewTemplate] = useState<Partial<Template>>({ questions: [] });

  const { data: templates = [], isLoading } = useQuery<Template[]>({
    queryKey: ['performance-templates'],
    queryFn: async () => {
      const res = await api.get('/performance/templates');
      return res.data.data;
    }
  });

  const createMutation = useMutation({
    mutationFn: async (template: Partial<Template>) => {
      const res = await api.post('/performance/templates', template);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performance-templates'] });
      setIsCreating(false);
      setNewTemplate({ questions: [] });
      toast({ title: 'Success', description: 'Template created successfully', type: 'success' });
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to create template', type: 'error' });
    }
  });

  const handleAddQuestion = () => {
    setNewTemplate(prev => ({
      ...prev,
      questions: [
        ...(prev.questions || []),
        { id: Math.random().toString(36).substring(7), text: '', type: 'rating' }
      ]
    }));
  };

  const handleQuestionChange = (id: string, field: keyof Question, value: string) => {
    setNewTemplate(prev => ({
      ...prev,
      questions: prev.questions?.map(q => q.id === id ? { ...q, [field]: value } : q)
    }));
  };

  const handleRemoveQuestion = (id: string) => {
    setNewTemplate(prev => ({
      ...prev,
      questions: prev.questions?.filter(q => q.id !== id)
    }));
  };

  const handleSave = () => {
    if (!newTemplate.name || !newTemplate.questions?.length) {
      toast({ title: 'Validation Warning', description: 'Please provide a template name and at least one question.', type: 'info' });
      return;
    }
    createMutation.mutate(newTemplate);
  };

  if (isLoading) return <div>Loading templates...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Evaluation Templates</h1>
        <button 
          onClick={() => setIsCreating(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus size={20} />
          Create Template
        </button>
      </div>

      {isCreating && (
        <div className="bg-white p-6 rounded-lg shadow-sm border mb-6">
          <h2 className="text-xl font-medium mb-4">New Template</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input 
                type="text" 
                className="w-full border rounded-md p-2"
                value={newTemplate.name || ''}
                onChange={e => setNewTemplate({...newTemplate, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department (Optional)</label>
              <input 
                type="text" 
                className="w-full border rounded-md p-2"
                value={newTemplate.department || ''}
                onChange={e => setNewTemplate({...newTemplate, department: e.target.value})}
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea 
              className="w-full border rounded-md p-2"
              value={newTemplate.description || ''}
              onChange={e => setNewTemplate({...newTemplate, description: e.target.value})}
            />
          </div>

          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-medium">Questions</h3>
              <button 
                onClick={handleAddQuestion}
                className="text-sm text-blue-600 flex items-center gap-1 hover:underline"
              >
                <Plus size={16} /> Add Question
              </button>
            </div>
            {newTemplate.questions?.map((q, index) => (
              <div key={q.id} className="flex gap-4 items-center bg-gray-50 p-3 rounded-md mb-2">
                <span className="text-gray-500">{index + 1}.</span>
                <input 
                  type="text" 
                  placeholder="Question text"
                  className="flex-1 border rounded-md p-2"
                  value={q.text}
                  onChange={e => handleQuestionChange(q.id, 'text', e.target.value)}
                />
                <select 
                  className="border rounded-md p-2"
                  value={q.type}
                  onChange={e => handleQuestionChange(q.id, 'type', e.target.value as any)}
                >
                  <option value="rating">1-5 Rating</option>
                  <option value="text">Text Response</option>
                  <option value="yes_no">Yes / No</option>
                </select>
                <button 
                  onClick={() => handleRemoveQuestion(q.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <button 
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button 
              onClick={handleSave}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Save size={20} />
              Save Template
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map(template => (
          <div key={template.id} className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="font-semibold text-lg">{template.name}</h3>
            {template.department && (
              <span className="inline-block px-2 py-1 bg-gray-100 text-xs rounded mt-1">
                {template.department}
              </span>
            )}
            <p className="text-gray-600 mt-2 text-sm line-clamp-2">
              {template.description || 'No description'}
            </p>
            <div className="mt-4 pt-4 border-t text-sm text-gray-500">
              {template.questions.length} Questions
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
