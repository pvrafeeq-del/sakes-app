import React, { useState } from 'react';
import { Vendor, PurchaseInvoice } from '../../types';
import { PlusIcon } from '../icons/PlusIcon';
import { EditIcon } from '../icons/EditIcon';
import { TrashIcon } from '../icons/TrashIcon';
import ConfirmationModal from '../ConfirmationModal';
import VendorModal from '../VendorModal';
import AlertModal from '../AlertModal';

interface VendorsPageProps {
    vendors: Vendor[];
    onSave: (vendor: Vendor) => void;
    onDelete: (vendorId: string) => void;
    purchaseInvoices: PurchaseInvoice[];
}

const VendorsPage: React.FC<VendorsPageProps> = ({ vendors, onSave, onDelete, purchaseInvoices }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [deletingVendor, setDeletingVendor] = useState<Vendor | null>(null);
    const [alertInfo, setAlertInfo] = useState<{ title: string; message: string } | null>(null);
    
    const handleAddNewClick = () => {
        setEditingVendor(null);
        setIsModalOpen(true);
    };

    const handleEditClick = (vendor: Vendor) => {
        setEditingVendor(vendor);
        setIsModalOpen(true);
    };
    
    const handleDeleteClick = (vendor: Vendor) => {
        setDeletingVendor(vendor);
    };

    const handleConfirmDelete = () => {
        if (deletingVendor) {
            const isUsed = purchaseInvoices.some(inv => inv.supplier.id === deletingVendor.id);
            if (isUsed) {
                setAlertInfo({ 
                    title: "Deletion Blocked", 
                    message: "Cannot delete vendor. They are associated with one or more purchase invoices." 
                });
                setDeletingVendor(null); // Close confirmation modal
                return;
            }
            onDelete(deletingVendor.id);
            setDeletingVendor(null);
        }
    };
    
    return (
        <>
            <div className="bg-white dark:bg-slate-800 p-4 md:p-6 rounded-lg shadow-lg">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
                        Vendors
                    </h2>
                    <button onClick={handleAddNewClick} className="w-full md:w-auto flex items-center justify-center gap-2 px-3 py-2 bg-brand-primary text-white text-sm font-semibold rounded-lg hover:bg-blue-900 transition">
                        <PlusIcon className="w-4 h-4" />
                        New Vendor
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                        <thead className="bg-slate-100 dark:bg-slate-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Email</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Phone</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                            {vendors.length > 0 ? vendors.map(vendor => (
                                <tr key={vendor.id}>
                                    <td className="px-6 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">{vendor.name}</td>
                                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{vendor.email || 'N/A'}</td>
                                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{vendor.phone || 'N/A'}</td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex justify-center gap-2">
                                            <button onClick={() => handleEditClick(vendor)} className="p-1 text-slate-500 hover:text-brand-secondary"><EditIcon className="w-4 h-4" /></button>
                                            <button onClick={() => handleDeleteClick(vendor)} className="p-1 text-slate-500 hover:text-red-500"><TrashIcon className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={4} className="px-6 py-4 text-sm text-center text-slate-500 dark:text-slate-400">
                                        No vendors found. Add one to get started.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <VendorModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={onSave}
                vendorToEdit={editingVendor}
            />

            <ConfirmationModal
                isOpen={!!deletingVendor}
                onClose={() => setDeletingVendor(null)}
                onConfirm={handleConfirmDelete}
                title="Delete Vendor"
                message={`Are you sure you want to delete "${deletingVendor?.name}"? This action cannot be undone.`}
                confirmButtonText="Delete"
            />
            
            <AlertModal
                isOpen={!!alertInfo}
                onClose={() => setAlertInfo(null)}
                title={alertInfo?.title || ''}
                message={alertInfo?.message || ''}
            />
        </>
    );
};

export default VendorsPage;