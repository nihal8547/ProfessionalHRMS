import React from 'react';
import { Dialog } from '@/components/ui';
import { SystemHealth } from './SystemHealth';

interface DeveloperDiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeveloperDiagnosticsModal: React.FC<DeveloperDiagnosticsModalProps> = ({ isOpen, onClose }) => (
  <Dialog open={isOpen} onClose={onClose} title="System health" description="The server, the database and the latest logs." wide>
    <SystemHealth />
  </Dialog>
);
