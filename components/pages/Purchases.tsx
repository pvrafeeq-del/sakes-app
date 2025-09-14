import React, { useState } from 'react';
import { PurchaseInvoice, InventoryItem, Vendor, UnitDefinition } from '../../types';
import NewPurchaseInvoiceForm from '../NewPurchaseInvoiceForm';
import { PlusIcon } from '../icons/PlusIcon';
import { EditIcon } from '../icons/EditIcon';
import { TrashIcon } from '../icons/TrashIcon';
import ConfirmationModal from '../ConfirmationModal';

interface PurchasesPageProps {
  invoices: PurchaseInvoice[];
  inventoryItems: InventoryItem[];
  vendors: Vendor[];
  onAddInvoice: (invoice: Omit<PurchaseInvoice, 'id'>, newProducts: InventoryItem[]) => void;
  onUpdateInvoice: (invoice: PurchaseInvoice, newProducts: InventoryItem[]) => void;
  onDeleteInvoice: (id: string) => void;
  onInventoryUpdate: (inventory: InventoryItem[]) => void;
  unitDefinitions: UnitDefinition[];
}

const PurchasesPage: React.FC<PurchasesPageProps> = ({ invoices, inventoryItems, vendors, onAddInvoice, onUpdateInvoice, onDeleteInvoice, onInventoryUpdate, unitDefinitions }) => {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<PurchaseInvoice | null>(null);
    const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(null);

    const handleEditClick = (invoice: PurchaseInvoice) => {
        setEditingInvoice(invoice);
        setIsFormOpen(true);
    };
    
    const handleCloseForm = () => {
        setIsFormOpen(false);
        setEditingInvoice(null);
    };

    const handleSave = (invoiceData: Omit<PurchaseInvoice, 'id'>, newProducts: InventoryItem[]) => {
        if (editingInvoice) {
            onUpdateInvoice({ ...invoiceData, id: editingInvoice.id }, newProducts);
        } else {
            onAddInvoice(invoiceData, newProducts);
        }
    };
    
    const handleDeleteConfirm = () => {
        if (deletingInvoiceId) {
            onDeleteInvoice(deletingInvoiceId);
            setDeletingInvoiceId(null);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
    };

    return (
        <>
            <div className="bg-white dark:bg-slate-800 p-4 md:p-6 rounded-lg shadow-lg">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
                        Purchase Invoices
                    </h2>
                    <button onClick={() => { setEditingInvoice(null); setIsFormOpen(true); }} className="w-full md:w-auto flex items-center justify-center gap-2 px-3 py-2 bg-brand-primary text-white text-sm font-semibold rounded-lg hover:bg-blue-900 transition">
                        <PlusIcon className="w-4 h-4" />
                        New Invoice
                    </button>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3">
                    {invoices.length > 0 ? invoices.map(invoice => (
                        <div key={invoice.id} className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg shadow">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold text-slate-800 dark:text-slate-100">{invoice.supplier.name}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{invoice.id} &bull; {invoice.date}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => handleEditClick(invoice)} className="p-2 text-slate-500 hover:text-brand-secondary"><EditIcon className="w-5 h-5" /></button>
                                    <button onClick={() => setDeletingInvoiceId(invoice.id)} className="p-2 text-slate-500 hover:text-red-500"><TrashIcon className="w-5 h-5" /></button>
                                </div>
                            </div>
                            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-right">
                                <span className="text-sm text-slate-500 dark:text-slate-400">Total: </span>
                                <span className="font-bold text-slate-800 dark:text-slate-100">{formatCurrency(invoice.grandTotal)}</span>
                            </div>
                        </div>
                    )) : (
                         <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                            No purchase invoices found.
                        </div>
                    )}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                        <thead className="bg-slate-100 dark:bg-slate-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Supplier</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Total</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                            {invoices.length > 0 ? invoices.map(invoice => (
                                <tr key={invoice.id}>
                                    <td className="px-6 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">{invoice.id}</td>
                                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{invoice.date}</td>
                                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{invoice.supplier.name}</td>
                                    <td className="px-6 py-4 text-sm text-slate-800 dark:text-slate-200 text-right font-semibold">{formatCurrency(invoice.grandTotal)}</td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex justify-center gap-2">
                                            <button onClick={() => handleEditClick(invoice)} className="p-1 text-slate-500 hover:text-brand-secondary"><EditIcon className="w-4 h-4" /></button>
                                            <button onClick={() => setDeletingInvoiceId(invoice.id)} className="p-1 text-slate-500 hover:text-red-500"><TrashIcon className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={5} className="px-6 py-4 text-sm text-center text-slate-500 dark:text-slate-400">
                                        No purchase invoices found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <NewPurchaseInvoiceForm
                isOpen={isFormOpen}
                onClose={handleCloseForm}
                onSave={handleSave}
                invoiceToEdit={editingInvoice}
                inventoryItems={inventoryItems}
                vendors={vendors}
                unitDefinitions={unitDefinitions}
                onInventoryUpdate={onInventoryUpdate}
            />
            
            <ConfirmationModal
                isOpen={!!deletingInvoiceId}
                onClose={() => setDeletingInvoiceId(null)}
                onConfirm={handleDeleteConfirm}
                title="Delete Purchase Invoice"
                message={`Are you sure you want to delete invoice ${deletingInvoiceId}? This action will adjust inventory levels and cannot be undone.`}
                confirmButtonText="Delete"
            />
        </>
    );
};

export default PurchasesPage;