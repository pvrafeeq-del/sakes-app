import React, { useState, useEffect } from 'react';
import { Vendor } from '../types';

interface VendorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (vendor: Vendor) => void;
    vendorToEdit: Vendor | null;
}

const INPUT_STYLE = "mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm";

const VendorModal: React.FC<VendorModalProps> = ({ isOpen, onClose, onSave, vendorToEdit }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (vendorToEdit) {
                setName(vendorToEdit.name);
                setEmail(vendorToEdit.email || '');
                setPhone(vendorToEdit.phone || '');
                setAddress(vendorToEdit.address || '');
            } else {
                setName('');
                setEmail('');
                setPhone('');
                setAddress('');
            }
        }
    }, [vendorToEdit, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const vendorData: Vendor = {
            id: vendorToEdit ? vendorToEdit.id : `VEND-${Date.now().toString().slice(-6)}`,
            name,
            email,
            phone,
            address,
        };
        onSave(vendorData);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">
                    {vendorToEdit ? 'Edit Vendor' : 'New Vendor'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="vendor-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Vendor Name</label>
                        <input type="text" id="vendor-name" value={name} onChange={e => setName(e.target.value)} required className={INPUT_STYLE} />
                    </div>
                    <div>
                        <label htmlFor="vendor-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
                        <input type="email" id="vendor-email" value={email} onChange={e => setEmail(e.target.value)} className={INPUT_STYLE} />
                    </div>
                    <div>
                        <label htmlFor="vendor-phone" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone</label>
                        <input type="tel" id="vendor-phone" value={phone} onChange={e => setPhone(e.target.value)} className={INPUT_STYLE} />
                    </div>
                    <div>
                        <label htmlFor="vendor-address" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Address</label>
                        <textarea id="vendor-address" value={address} onChange={e => setAddress(e.target.value)} rows={3} className={INPUT_STYLE}></textarea>
                    </div>
                    <div className="flex justify-end gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-md hover:bg-blue-900 transition">
                            {vendorToEdit ? 'Update Vendor' : 'Save Vendor'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default VendorModal;