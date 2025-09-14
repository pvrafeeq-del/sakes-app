import React from 'react';
import { AlertIcon } from './icons/AlertIcon';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
}

const AlertModal: React.FC<AlertModalProps> = ({ isOpen, onClose, title, message }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[60] flex justify-center items-center"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-11/12 max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
            <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900/50">
                <AlertIcon className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div className="flex-grow">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
                <p className="text-slate-600 dark:text-slate-400 mt-2" style={{ whiteSpace: 'pre-wrap' }}>{message}</p>
            </div>
        </div>
        <div className="flex justify-end gap-4 mt-6">
          <button 
            onClick={onClose} 
            className="px-6 py-2 bg-brand-primary text-white rounded-lg hover:bg-blue-900 font-medium"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlertModal;