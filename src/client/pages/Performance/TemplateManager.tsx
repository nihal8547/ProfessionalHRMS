import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/useToast';
import { Plus, Trash2 } from 'lucide-react';
import { Button, EmptyState, Field, IconAction, LoadingState, PageHeader, Panel, Split, inputClass } from '@/components/ui';

const TYPES: Record<string, string> = { rating: 'Rating, 1 to 5', text: 'Written answer', yes_no: 'Yes or no' };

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
  const [openId, setOpenId] = useState<string | null>(null);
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
      toast({ title: 'Template saved', description: 'You can use it in a review now.', type: 'success' });
    },
    onError: (err: any) => {
      toast({ title: 'Not saved', description: err.response?.data?.message || 'Please try again.', type: 'error' });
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
      toast({ title: 'Almost there', description: 'Add a name and at least one question.', type: 'info' });
      return;
    }
    createMutation.mutate(newTemplate);
  };

  if (isLoading) return <LoadingState />;

  const open = templates.find((t) => t.id === openId) || templates[0];

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ label: 'Reviews', to: '/performance/appraisals' }}
        title="Review templates"
        description="A template is the list of questions people answer in a review."
        actions={<Button onClick={() => { setNewTemplate({ questions: [] }); setIsCreating(true); }}><Plus className="h-[1.125rem] w-[1.125rem]" />New template</Button>}
      />
      <Split
        aside={
          <Panel title="Your templates" className="!p-4">
            {templates.length === 0 && <p className="px-3 pb-3 text-sm text-muted-foreground">None yet</p>}
            <div className="space-y-1">
              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  aria-pressed={!isCreating && open?.id === template.id}
                  onClick={() => { setOpenId(template.id); setIsCreating(false); }}
                  className={cn('block w-full rounded-lg px-4 py-3 text-left hover:bg-muted', !isCreating && open?.id === template.id && 'bg-soft text-soft-foreground hover:bg-soft')}
                >
                  <span className="block font-medium">{template.name}</span>
                  <span className="block text-sm text-muted-foreground">{template.department || 'All departments'}, {template.questions.length} {template.questions.length === 1 ? 'question' : 'questions'}</span>
                </button>
              ))}
            </div>
          </Panel>
        }
      >
        {isCreating ? (
          <Panel title="New template">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Template name"><input type="text" className={inputClass} placeholder="Site team" value={newTemplate.name || ''} onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })} /></Field>
              <Field label="Department (optional)"><input type="text" className={inputClass} placeholder="All departments" value={newTemplate.department || ''} onChange={(e) => setNewTemplate({ ...newTemplate, department: e.target.value })} /></Field>
              <Field label="What is it for?" className="sm:col-span-2"><input type="text" className={inputClass} placeholder="Yearly review for people who work on site" value={newTemplate.description || ''} onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })} /></Field>
            </div>
            <div className="mt-6 space-y-2.5">
              {newTemplate.questions?.map((q, index) => (
                <div key={q.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-muted p-3">
                  <span className="w-6 text-center text-muted-foreground">{index + 1}</span>
                  <input type="text" aria-label={`Question ${index + 1}`} placeholder="Type the question" className={inputClass + ' !w-auto flex-[1_1_220px]'} value={q.text} onChange={(e) => handleQuestionChange(q.id, 'text', e.target.value)} />
                  <select aria-label={`Answer type for question ${index + 1}`} className={inputClass + ' !w-auto flex-[0_1_180px]'} value={q.type} onChange={(e) => handleQuestionChange(q.id, 'type', e.target.value as any)}>
                    {Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <IconAction label={`Remove question ${index + 1}`} danger onClick={() => handleRemoveQuestion(q.id)}><Trash2 /></IconAction>
                </div>
              ))}
            </div>
            <Button variant="outline" className="mt-3" onClick={handleAddQuestion}><Plus className="h-[1.125rem] w-[1.125rem]" />Add a question</Button>
            <div className="mt-6 flex gap-2.5">
              <Button onClick={handleSave} isLoading={createMutation.isPending}>Save template</Button>
              <Button variant="ghost" onClick={() => setIsCreating(false)}>Cancel</Button>
            </div>
          </Panel>
        ) : open ? (
          <Panel title={open.name}>
            {open.description && <p className="-mt-2 mb-5 text-muted-foreground">{open.description}</p>}
            <ol className="space-y-2.5">
              {open.questions.map((q, index) => (
                <li key={q.id} className="flex gap-4 rounded-xl bg-muted px-4 py-3.5">
                  <span className="text-muted-foreground">{index + 1}</span>
                  <span><span className="block font-medium">{q.text}</span><span className="block text-sm text-muted-foreground">{TYPES[q.type]}</span></span>
                </li>
              ))}
            </ol>
          </Panel>
        ) : (
          <div className="rounded-2xl bg-card">
            <EmptyState title="Make your first template" action={<Button onClick={() => setIsCreating(true)}>New template</Button>}>Write the questions once, then use them in every review.</EmptyState>
          </div>
        )}
      </Split>
    </div>
  );
}
