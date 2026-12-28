import React, { useState, useRef, useEffect } from 'react';
import {
  X, Send, Loader2, Users, Clock, Calendar,
  CreditCard, Scale, RotateCcw, Copy, Check, ShieldAlert
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../../lib/utils';
import api from '../../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const OPEN_EVENT = 'assistant:open';

/** Opens the HR assistant from anywhere in the app. */
export const openAssistant = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen, isLoading]);

  const handleSend = async (text: string) => {
    const userMessage = text.trim();
    if (!userMessage || isLoading) return;

    // Guard: ensure a real token exists before calling the protected endpoint
    const token = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
    if (!token || token === 'fake-jwt-token-for-dev') {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '🔒 **Session expired or not authenticated.** Please log out and log in again to use the AI Assistant.'
      }]);
      return;
    }

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await api.post('/ai/chat', {
        message: userMessage,
        history: messages
      });

      const aiResponse = response.data.reply || response.data.data?.response;
      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
    } catch (error: any) {
      const status = error.response?.status;
      let errorMsg = 'Failed to communicate with AI. Please try again.';
      if (status === 401) {
        errorMsg = '🔒 **Session expired.** Please log out and log in again.';
      } else if (status === 429) {
        errorMsg = '⏳ **Rate limit reached.** Please wait a moment and try again.';
      } else if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }
      setMessages(prev => [...prev, { role: 'assistant', content: errorMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const categories = [
    { label: 'Employees', sub: 'Active staff & salaries', icon: <Users size={15} />, query: 'Show me active employees with their designations and basic salary.' },
    { label: 'Overtime', sub: 'Monthly OT hours', icon: <Clock size={15} />, query: 'Who worked overtime this month and what are their total hours?' },
    { label: 'Sick Leave', sub: 'Qatar Labor Law rules', icon: <Scale size={15} />, query: 'What are the sick leave salary rules under Qatar Labor Law?' },
    { label: 'QID Expiry', sub: 'Expiring IDs & visas', icon: <ShieldAlert size={15} />, query: 'Show all employees whose Qatar ID (QID) or Passport is expiring soon.' },
    { label: 'Payroll', sub: 'Total salary summary', icon: <CreditCard size={15} />, query: 'What is the total basic salary and gross salary for our active workforce?' },
    { label: 'Gratuity', sub: 'End-of-service formula', icon: <Calendar size={15} />, query: 'How is End of Service Gratuity calculated under Qatar Labor Law?' },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-sidebar/60" onClick={() => setIsOpen(false)}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="HR assistant"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full flex-col bg-background text-foreground sm:max-w-[560px]"
      >
        <div className="flex items-start justify-between gap-3 bg-card px-5 py-4">
          <div>
            <h2 className="text-xl font-medium">Ask HR assistant</h2>
            <p className="text-sm text-muted-foreground">Answers from your HR records and Qatar labour law. Check important numbers before you act.</p>
          </div>
          <div className="flex shrink-0">
            {messages.length > 0 && (
              <button type="button" onClick={handleClearChat} title="Start again" aria-label="Start again" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                <RotateCcw className="h-[1.125rem] w-[1.125rem]" />
              </button>
            )}
            <button type="button" onClick={() => setIsOpen(false)} title="Close" aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div>
              <h3 className="mb-3 text-base font-medium">Try one of these</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {categories.map((cat) => (
                  <button key={cat.label} type="button" onClick={() => handleSend(cat.query)} className="flex items-start gap-3 rounded-xl bg-card p-4 text-left hover:bg-soft">
                    <span className="mt-0.5 text-primary">{cat.icon}</span>
                    <span>
                      <span className="block text-sm font-medium">{cat.label}</span>
                      <span className="block text-xs text-muted-foreground">{cat.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg, idx) => (
                <div key={idx} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn('max-w-[92%] rounded-2xl px-4 py-3 text-sm', msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card')}>
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <>
                        <div className="prose prose-sm max-w-none text-foreground dark:prose-invert">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({ node, ...props }) => (
                                <div className="my-3 overflow-x-auto">
                                  <table className="w-full border-collapse text-left text-sm" {...props} />
                                </div>
                              ),
                              th: ({ node, ...props }) => <th className="whitespace-nowrap border-b border-border p-2.5 font-medium" {...props} />,
                              td: ({ node, ...props }) => <td className="border-b border-border p-2.5" {...props} />,
                              a: ({ node, ...props }) => <a className="font-medium text-primary underline" target="_blank" rel="noreferrer" {...props} />,
                              code: ({ node, inline, ...props }: any) =>
                                inline
                                  ? <code className="rounded bg-muted px-1 py-0.5 text-sm" {...props} />
                                  : <code className="my-2 block overflow-x-auto rounded-lg bg-muted p-3 text-sm" {...props} />
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                        <button type="button" onClick={() => handleCopy(msg.content, idx)} className="-ml-2 mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:bg-muted">
                          {copiedIdx === idx ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                          {copiedIdx === idx ? 'Copied' : 'Copy'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div role="status" className="inline-flex items-center gap-2.5 rounded-2xl bg-card px-4 py-3 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Looking through your records…
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="flex items-center gap-2.5 bg-card p-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Your question"
            placeholder="Ask about people, pay or labour law"
            className="h-12 min-w-0 flex-1 rounded-lg border border-input bg-card px-3.5 text-sm"
            disabled={isLoading}
          />
          <button type="submit" disabled={!input.trim() || isLoading} title="Send" aria-label="Send" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground disabled:opacity-50">
            <Send className="h-[1.125rem] w-[1.125rem]" />
          </button>
        </form>
      </section>
    </div>
  );
}
