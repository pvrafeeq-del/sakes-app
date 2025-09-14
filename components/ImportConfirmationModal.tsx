import React, { useState } from 'react';
import { ImportMode } from '../../types';

interface ImportConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (mode: ImportMode) => void;
  fileName: string;
}

const ImportConfirmationModal: React.FC<ImportConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  fileName,
}) => {
  const [importMode, setImportMode] = useState<ImportMode>('merge');

  if (!isOpen) return null;

  const handleConfirmClick = () => {
    onConfirm(importMode);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center" onClick={onClose}>
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-11/12 max-w-md" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Confirm Import</h2>
        <p className="text-slate-600 dark:text-slate-400 mb-2">
          You are importing from: <span className="font-mono bg-slate-100 dark:bg-slate-700 p-1 rounded text-sm">{fileName}</span>
        </p>
        
        <div className="my-6 space-y-4">
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-200">Choose Import Mode:</h3>
            <fieldset className="space-y-3">
                 <div className="flex items-start">
                    <div className="flex items-center h-5">
                        <input id="merge" name="import-mode" type="radio" checked={importMode === 'merge'} onChange={() => setImportMode('merge')} className="focus:ring-brand-secondary h-4 w-4 text-brand-primary border-slate-300" />
                    </div>
                    <div className="ml-3 text-sm">
                        <label htmlFor="merge" className="font-medium text-slate-700 dark:text-slate-300">Merge & Update (Recommended)</label>
                        <p className="text-slate-500 dark:text-slate-400">Updates existing products and adds new ones. No data will be deleted.</p>
                    </div>
                </div>
                 <div className="flex items-start">
                    <div className="flex items-center h-5">
                        <input id="replace" name="import-mode" type="radio" checked={importMode === 'replace'} onChange={() => setImportMode('replace')} className="focus:ring-brand-secondary h-4 w-4 text-brand-primary border-slate-300" />
                    </div>
                    <div className="ml-3 text-sm">
                        <label htmlFor="replace" className="font-medium text-slate-700 dark:text-slate-300">Replace All</label>
                        <p className="text-slate-500 dark:text-slate-400">Warning: This will delete all current inventory before importing.</p>
                    </div>
                </div>
            </fieldset>
        </div>

        <div className="flex justify-end gap-4">
          <button onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">
            Cancel
          </button>
          <button onClick={handleConfirmClick} className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-blue-900 font-medium">
            Confirm & Import
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportConfirmationModal;
