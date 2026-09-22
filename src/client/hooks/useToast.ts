import { useState, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

let memoryState: ToastMessage[] = [];
let listeners: Function[] = [];

export const toast = (options: Omit<ToastMessage, 'id'>) => {
  const id = Math.random().toString(36).substring(2, 9);
  const newToast = { id, ...options };
  memoryState = [...memoryState, newToast];
  listeners.forEach((listener) => listener(memoryState));

  setTimeout(() => {
    memoryState = memoryState.filter((t) => t.id !== id);
    listeners.forEach((listener) => listener(memoryState));
  }, 5000);
};

export const useToast = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>(memoryState);

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  return { toast, toasts };
};
