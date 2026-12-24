import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, X, Send, Loader2, Sparkles, Users, Clock, Calendar, 
  CreditCard, Scale, Globe2, RotateCcw, Copy, Check, ShieldAlert
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../../lib/utils';
import api from '../../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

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

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-20 md:bottom-6 right-4 md:right-6 p-3.5 sm:p-4 bg-gradient-to-br from-[#F7931E] to-[#E07A0B] text-white rounded-full shadow-[0_8px_30px_rgba(247,147,30,0.35)] hover:shadow-[0_10px_35px_rgba(247,147,30,0.45)] hover:scale-105 active:scale-95 transition-all duration-300 z-40 flex items-center justify-center cursor-pointer group",
          isOpen ? "scale-0 opacity-0 pointer-events-none" : "scale-100 opacity-100"
        )}
        title="Open HR AI Assistant"
      >
        <Bot size={26} className="transition-transform group-hover:rotate-6" />
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border border-white"></span>
        </span>
      </button>

      {/* Chat Window */}
      <div
        className={cn(
          "fixed bottom-20 md:bottom-6 right-2 sm:right-6 w-[calc(100vw-16px)] sm:w-[460px] h-[600px] max-h-[80vh] sm:max-h-[85vh] bg-card border border-border rounded-2xl shadow-2xl z-50 flex flex-col transition-all duration-300 origin-bottom-right overflow-hidden",
          isOpen ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 bg-[#1F1F1F] text-white shadow-sm z-10 relative border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[#F7931E]/20 rounded-xl border border-[#F7931E]/40">
              <Bot size={22} className="text-[#F7931E]" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg leading-tight tracking-tight flex items-center gap-1.5">
                HR AI Assistant
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                  Online
                </span>
              </h3>
              <div className="flex items-center text-white/70 text-[11px] mt-0.5 font-medium">
                <Globe2 size={11} className="mr-1 shrink-0 text-[#F7931E]" /> HR Database &amp; Qatar Labor Law
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            {messages.length > 0 && (
              <button 
                onClick={handleClearChat} 
                className="hover:bg-white/10 p-2 rounded-xl transition-colors text-white/70 hover:text-white" 
                title="Clear Conversation"
              >
                <RotateCcw size={16} />
              </button>
            )}
            <button 
              onClick={() => setIsOpen(false)} 
              className="hover:bg-white/10 p-2 rounded-xl transition-colors active:scale-95 text-white/70 hover:text-white"
              title="Close"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Messages / Welcome Screen */}
        <div className="flex-1 overflow-y-auto bg-muted/20 p-3 sm:p-4 scroll-smooth">
          {messages.length === 0 ? (
            <div className="flex flex-col h-full items-center justify-center space-y-4 text-center p-2 animate-in fade-in duration-300">
              <div className="w-14 h-14 bg-[#F7931E]/12 border border-[#F7931E]/25 rounded-2xl flex items-center justify-center">
                <Sparkles size={28} className="text-[#F7931E]" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                  Welcome to Alfa HRMS AI
                </h2>
                <p className="text-xs text-muted-foreground mt-1 max-w-[300px] mx-auto leading-relaxed">
                  Ask anything about your employees, payroll, attendance, document expiries, or Qatar Labor Law.
                </p>
              </div>

              {/* Quick Prompt Cards */}
              <div className="grid grid-cols-2 gap-2 w-full mt-2">
                {categories.map((cat, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(cat.query)}
                    className="flex flex-col items-start p-2.5 bg-card hover:bg-[#F7931E]/5 border border-border hover:border-[#F7931E]/40 rounded-xl transition-all text-left shadow-xs group cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground group-hover:text-[#F7931E] transition-colors">
                      <span className="text-[#F7931E]">{cat.icon}</span>
                      <span>{cat.label}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{cat.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex max-w-[92%]",
                    msg.role === 'user' ? "ml-auto justify-end" : "mr-auto justify-start"
                  )}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mr-2 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400">
                      <Bot size={15} />
                    </div>
                  )}
                  <div
                    className={cn(
                      "p-3.5 rounded-2xl text-xs sm:text-sm shadow-xs leading-relaxed relative group",
                      msg.role === 'user'
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-tr-xs"
                        : "bg-card text-foreground rounded-tl-xs border border-border"
                    )}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <>
                        <div className="prose prose-xs sm:prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown 
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({node, ...props}) => (
                                <div className="overflow-x-auto my-3 border border-border rounded-xl shadow-xs bg-card">
                                  <table className="w-full text-left border-collapse text-xs" {...props} />
                                </div>
                              ),
                              th: ({node, ...props}) => <th className="bg-muted/50 font-semibold p-2.5 border-b border-border text-foreground whitespace-nowrap" {...props} />,
                              td: ({node, ...props}) => <td className="p-2.5 border-b border-border/50 text-muted-foreground" {...props} />,
                              tr: ({node, ...props}) => <tr className="hover:bg-muted/20 transition-colors" {...props} />,
                              a: ({node, ...props}) => <a className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium transition-colors" target="_blank" rel="noreferrer" {...props} />,
                              code: ({node, inline, ...props}: any) => 
                                inline 
                                  ? <code className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1 py-0.5 rounded font-mono text-[11px] font-medium border border-emerald-500/20" {...props} />
                                  : <code className="block bg-slate-900 text-slate-100 p-3 rounded-xl overflow-x-auto text-[11px] my-2 font-mono leading-relaxed" {...props} />
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>

                        {/* Copy button */}
                        <div className="mt-2 pt-2 border-t border-border/50 flex justify-end">
                          <button
                            onClick={() => handleCopy(msg.content, idx)}
                            className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors px-1.5 py-0.5 rounded hover:bg-muted"
                            title="Copy response"
                          >
                            {copiedIdx === idx ? (
                              <>
                                <Check size={12} className="text-emerald-600" />
                                <span className="text-emerald-600 font-medium">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex mr-auto max-w-[85%] justify-start items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#F7931E]/12 border border-[#F7931E]/25 flex items-center justify-center text-[#F7931E] shrink-0">
                    <Bot size={15} />
                  </div>
                  <div className="px-4 py-3 bg-card rounded-2xl rounded-tl-xs shadow-xs border border-border flex items-center space-x-2.5">
                    <Loader2 className="animate-spin text-[#F7931E]" size={16} />
                    <span className="text-xs text-muted-foreground font-medium">Searching HR database & Qatar Labor Law...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Footer */}
        <div className="p-3 bg-card border-t border-border z-10 relative">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about employees, payroll, or Qatar Labor Law..."
              className="flex-1 px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:bg-card focus:outline-none focus:ring-2 focus:ring-[#F7931E]/20 focus:border-[#F7931E] text-xs sm:text-sm text-foreground placeholder:text-muted-foreground transition-all"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 bg-[#1F1F1F] dark:bg-[#F7931E] text-white rounded-xl shadow-sm hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
              title="Send"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

