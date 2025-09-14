import React, { useState } from 'react';
import { InventoryItem, ImportMode } from '../../types';
import { TrashIcon } from './icons/TrashIcon';

interface AiReviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (mode: ImportMode, items: InventoryItem[]) => void;
    products: InventoryItem[];
}

const AiReviewModal: React.FC<AiReviewModalProps> = ({ isOpen, onClose, onConfirm, products }) => {
    const [importMode, setImportMode] = useState<ImportMode>('merge');
    const [items, setItems] = useState<InventoryItem[]>(products);

    if (!isOpen) return null;

    const handleConfirmClick = () => {
        onConfirm(importMode, items);
    };

    const handleItemChange = (index: number, field: keyof InventoryItem, value: string | number) => {
        const newItems = [...items];
        const item = { ...newItems[index] };
        
        if (field === 'costPrice' || field === 'sellingPrice' || field === 'quantity') {
            (item as any)[field] = Number(value) || 0;
        } else if (field === 'sku' || field === 'description' || field === 'category' || field === 'subcategory' || field === 'stockUnit') {
            (item as any)[field] = String(value);
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const removeItem = (indexToRemove: number) => {
        setItems(items.filter((_, index) => index !== indexToRemove));
    };

    const inputClass = "w-full p-1 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 text-sm focus:ring-1 focus:ring-brand-secondary";

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">Review AI-Generated Products</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                    The AI has extracted the following products. Please review and make any necessary corrections before importing.
                </p>
                
                <div className="flex-grow overflow-y-auto pr-2 border-t border-b border-slate-200 dark:border-slate-700 py-2">
                    <table className="min-w-full">
                        <thead className="sticky top-0 bg-white dark:bg-slate-800 z-10">
                            <tr>
                                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase p-2">SKU</th>
                                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase p-2">Description</th>
                                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase p-2">Category</th>
                                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase p-2 w-24">Cost Price</th>
                                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase p-2 w-24">Sell Price</th>
                                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase p-2 w-24">Quantity</th>
                                <th className="w-10"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, index) => (
                                <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                    <td className="p-1"><input type="text" value={item.sku} onChange={e => handleItemChange(index, 'sku', e.target.value)} className={inputClass} /></td>
                                    <td className="p-1"><input type="text" value={item.description} onChange={e => handleItemChange(index, 'description', e.target.value)} className={inputClass} /></td>
                                    <td className="p-1"><input type="text" value={item.category || ''} onChange={e => handleItemChange(index, 'category', e.target.value)} className={inputClass} /></td>
                                    <td className="p-1"><input type="number" value={item.costPrice} onChange={e => handleItemChange(index, 'costPrice', e.target.value)} className={inputClass} /></td>
                                    <td className="p-1"><input type="number" value={item.sellingPrice} onChange={e => handleItemChange(index, 'sellingPrice', e.target.value)} className={inputClass} /></td>
                                    <td className="p-1"><input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} className={inputClass} /></td>
                                    <td className="p-1 text-center">
                                        <button onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700 p-1"><TrashIcon className="w-4 h-4"/></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 flex-shrink-0">
                    <h3 className="text-sm font-medium text-slate-900 dark:text-slate-200">Choose Import Mode:</h3>
                    <fieldset className="space-y-3 my-3">
                        <div className="flex items-start">
                            <div className="flex items-center h-5">
                                <input id="merge-ai" name="import-mode-ai" type="radio" checked={importMode === 'merge'} onChange={() => setImportMode('merge')} className="focus:ring-brand-secondary h-4 w-4 text-brand-primary border-slate-300" />
                            </div>
                            <div className="ml-3 text-sm">
                                <label htmlFor="merge-ai" className="font-medium text-slate-700 dark:text-slate-300">Merge & Update (Recommended)</label>
                                <p className="text-slate-500 dark:text-slate-400">Updates existing products and adds new ones. No data will be deleted.</p>
                            </div>
                        </div>
                        <div className="flex items-start">
                            <div className="flex items-center h-5">
                                <input id="replace-ai" name="import-mode-ai" type="radio" checked={importMode === 'replace'} onChange={() => setImportMode('replace')} className="focus:ring-brand-secondary h-4 w-4 text-brand-primary border-slate-300" />
                            </div>
                            <div className="ml-3 text-sm">
                                <label htmlFor="replace-ai" className="font-medium text-slate-700 dark:text-slate-300">Replace All</label>
                                <p className="text-slate-500 dark:text-slate-400">Warning: This will delete all current inventory before importing.</p>
                            </div>
                        </div>
                    </fieldset>
                </div>

                <div className="flex justify-end gap-4 pt-4 border-t border-slate-200 dark:border-slate-700 flex-shrink-0">
                    <button onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">
                        Cancel
                    </button>
                    <button onClick={handleConfirmClick} className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-blue-900 font-medium">
                        Confirm & Import ({items.length} items)
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AiReviewModal;
