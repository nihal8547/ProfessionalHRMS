import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Loader2, Sparkles, Users, Clock, Calendar, CreditCard, Scale, Globe2 } from 'lucide-react';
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

  const categories = [
    { label: 'Employees', icon: <Users size={16} />, query: 'Show me active employees with their basic salary.' },
    { label: 'Overtime', icon: <Clock size={16} />, query: 'Who has worked overtime this month and how many hours?' },
    { label: 'Leaves', icon: <Calendar size={16} />, query: 'Who is currently on annual leave?' },
    { label: 'Payroll', icon: <CreditCard size={16} />, query: 'What is the total basic salary for all active employees?' },
    { label: 'Qatar Law', icon: <Scale size={16} />, query: 'What are the rules for Ramadan working hours?' },
  ];

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 p-4 bg-emerald-600 text-white rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] hover:bg-emerald-700 transition-all duration-300 z-50 flex items-center justify-center transform hover:scale-105",
          isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"
        )}
      >
        <Bot size={28} />
      </button>

      {/* Chat Window */}
      <div
        className={cn(
          "fixed bottom-6 right-6 w-[450px] h-[650px] max-h-[85vh] bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 flex flex-col transition-all duration-300 origin-bottom-right overflow-hidden",
          isOpen ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm z-10 relative">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Bot size={24} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight tracking-tight">HR AI Assistant</h3>
              <div className="flex items-center text-emerald-100 text-xs mt-0.5 font-medium">
                <Globe2 size={12} className="mr-1" /> Supports English, Malayalam & Manglish
              </div>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-2 rounded-full transition-colors active:scale-95">
            <X size={20} />
          </button>
        </div>

        {/* Messages / Welcome Screen */}
        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 scroll-smooth">
          {messages.length === 0 ? (
            <div className="flex flex-col h-full items-center justify-center space-y-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-teal-50 rounded-full flex items-center justify-center shadow-inner border border-emerald-100">
                <Sparkles size={32} className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800 tracking-tight">Welcome to HRMS AI</h2>
                <p className="text-sm text-slate-500 mt-2 max-w-[280px] mx-auto leading-relaxed">
                  Ask me about company data, employee details, or Qatar Labor Law.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full mt-4">
                {categories.slice(0, 4).map((cat, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(cat.query)}
                    className="flex items-center justify-center space-x-2 p-3 bg-white border border-slate-200 rounded-xl hover:border-emerald-500 hover:text-emerald-600 hover:shadow-md transition-all text-sm font-medium text-slate-700 active:scale-[0.98]"
                  >
                    <span className="text-emerald-500">{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => handleSend(categories[4].query)}
                className="flex items-center justify-center space-x-2 p-3 w-full bg-white border border-slate-200 rounded-xl hover:border-emerald-500 hover:text-emerald-600 hover:shadow-md transition-all text-sm font-medium text-slate-700 active:scale-[0.98]"
              >
                <span className="text-emerald-500">{categories[4].icon}</span>
                <span>Ask about Qatar Labor Law</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex max-w-[90%]",
                    msg.role === 'user' ? "ml-auto justify-end" : "mr-auto justify-start"
                  )}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 flex items-center justify-center mr-3 mt-1 flex-shrink-0 shadow-sm border border-emerald-200">
                      <Bot size={16} className="text-emerald-600" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "p-4 rounded-2xl text-sm shadow-sm leading-relaxed",
                      msg.role === 'user'
                        ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-tr-sm"
                        : "bg-white text-slate-800 rounded-tl-sm border border-slate-200 shadow-sm"
                    )}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="prose prose-sm prose-emerald max-w-none">
                        <ReactMarkdown 
                          remarkPlugins={[remarkGfm]}
                          components={{
                            table: ({node, ...props}) => (
                              <div className="overflow-x-auto my-4 border border-slate-200 rounded-xl shadow-sm bg-white">
                                <table className="w-full text-left border-collapse text-sm" {...props} />
                              </div>
                            ),
                            th: ({node, ...props}) => <th className="bg-slate-50/80 font-semibold p-3 border-b border-slate-200 text-slate-700 whitespace-nowrap" {...props} />,
                            td: ({node, ...props}) => <td className="p-3 border-b border-slate-100 text-slate-600" {...props} />,
                            tr: ({node, ...props}) => <tr className="hover:bg-slate-50/50 transition-colors" {...props} />,
                            a: ({node, ...props}) => <a className="text-emerald-600 hover:text-emerald-700 hover:underline font-medium transition-colors" {...props} />,
                            code: ({node, inline, ...props}: any) => 
                              inline 
                                ? <code className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-md font-mono text-xs font-medium border border-emerald-100" {...props} />
                                : <code className="block bg-slate-800 text-slate-50 p-4 rounded-xl overflow-x-auto text-xs my-3 shadow-inner font-mono leading-relaxed" {...props} />
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex mr-auto max-w-[85%] justify-start items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 flex items-center justify-center shadow-sm border border-emerald-200">
                    <Bot size={16} className="text-emerald-600" />
                  </div>
                  <div className="px-5 py-4 bg-white rounded-2xl rounded-tl-sm shadow-sm border border-slate-200 flex items-center space-x-3">
                    <Loader2 className="animate-spin text-emerald-500" size={18} />
                    <span className="text-sm text-slate-500 font-medium">Analyzing database...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.02)] z-10 relative">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="flex space-x-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about HR policies or fetch records..."
              className="flex-1 px-5 py-3 bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm transition-all text-slate-700 placeholder-slate-400 shadow-inner"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-3 bg-emerald-600 text-white rounded-full shadow-md hover:bg-emerald-700 hover:shadow-lg disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed transition-all flex-shrink-0 transform active:scale-95 flex items-center justify-center"
            >
              <Send size={20} className={cn(input.trim() && !isLoading ? "ml-0.5" : "")} />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
