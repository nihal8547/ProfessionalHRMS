import React, { useState } from 'react';
import { X } from 'lucide-react';

interface ActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  title: string;
  message: string;
  type: 'confirm' | 'prompt';
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
}

export function ActionModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDanger = false
}: ActionModalProps) {
  const [inputValue, setInputValue] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(type === 'prompt' ? inputValue : undefined);
    setInputValue('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-md rounded-xl shadow-xl overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b border-border">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm text-muted-foreground mb-4">{message}</p>
          
          {type === 'prompt' && (
            <textarea
              className="w-full min-h-[100px] p-3 rounded-md border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent resize-y"
              placeholder="Enter details..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              required
              autoFocus
            />
          )}

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
            >
              {cancelText}
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-md font-medium text-primary-foreground transition-colors ${
                isDanger 
                  ? 'bg-destructive hover:bg-destructive/90' 
                  : 'bg-primary hover:bg-primary/90'
              }`}
            >
              {confirmText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
