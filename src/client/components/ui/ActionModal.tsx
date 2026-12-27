import React, { useState } from 'react';
import { Button } from './Button';
import { Dialog } from './page';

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
    <Dialog onClose={onClose} title={title} description={message}>
      <form onSubmit={handleSubmit}>
        {type === 'prompt' && (
          <textarea
            className="min-h-[6.875rem] w-full resize-y rounded-lg border border-input bg-card p-3.5 text-sm"
            aria-label={title}
            placeholder="Write a short reason"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            required
            autoFocus
          />
        )}
        <div className="mt-5 flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={onClose}>{cancelText}</Button>
          <Button type="submit" className={isDanger ? 'bg-destructive text-destructive-foreground' : ''}>{confirmText}</Button>
        </div>
      </form>
    </Dialog>
  );
}
