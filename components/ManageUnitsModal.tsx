import React, { useState, useEffect } from 'react';
import { UnitDefinition, InventoryItem } from '../types';
import { TrashIcon } from './icons/TrashIcon';
import AlertModal from './AlertModal';

interface ManageUnitsModalProps {
    isOpen: boolean;
    onClose: () => void;
    units: UnitDefinition[];
    onSave: (units: UnitDefinition[]) => void;
    inventory: InventoryItem[];
}

const ManageUnitsModal: React.FC<ManageUnitsModalProps> = ({ isOpen, onClose, units, onSave, inventory }) => {
    const [editableUnits, setEditableUnits] = useState<UnitDefinition[]>([]);
    const [newUnitName, setNewUnitName] = useState('');
    const [newUnitCode, setNewUnitCode] = useState('');
    const [alertInfo, setAlertInfo] = useState<{ title: string; message: string } | null>(null);

    useEffect(() => {
        if (isOpen) {
            setEditableUnits([...units]);
        }
    }, [isOpen, units]);

    if (!isOpen) return null;

    const handleAddUnit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedName = newUnitName.trim();
        const trimmedCode = newUnitCode.trim().toUpperCase();
        if (trimmedName && trimmedCode && !editableUnits.some(u => u.name.toLowerCase() === trimmedName.toLowerCase() || u.code.toLowerCase() === trimmedCode.toLowerCase())) {
            setEditableUnits([...editableUnits, { name: trimmedName, code: trimmedCode }]);
            setNewUnitName('');
            setNewUnitCode('');
        } else if (!trimmedName || !trimmedCode) {
            setAlertInfo({ title: "Missing Information", message: "Both Unit Name and Unit Code are required." });
        } else {
            setAlertInfo({ title: "Duplicate Entry", message: "A unit with that name or code already exists." });
        }
    };

    const handleRemoveUnit = (unitToRemove: UnitDefinition) => {
        const isUnitInUse = inventory.some(item => 
            item.stockUnit === unitToRemove.name || 
            (item.conversions && Object.keys(item.conversions).includes(unitToRemove.name))
        );

        if (isUnitInUse) {
            setAlertInfo({
                title: "Deletion Blocked",
                message: `Cannot delete the unit "${unitToRemove.name}". It is currently being used by at least one product either as a stocking unit or in its conversions. Please remove its usage from all products before deleting.`
            });
            return;
        }
        
        setEditableUnits(editableUnits.filter(unit => unit.name !== unitToRemove.name));
    };

    const handleSave = () => {
        onSave(editableUnits);
        onClose();
    };

    return (
        <>
            <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4 flex-shrink-0">
                        Manage Predefined Units
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 flex-shrink-0">
                        Add or remove units that will appear as suggestions when creating product conversions.
                    </p>
                    
                    <form onSubmit={handleAddUnit} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end flex-shrink-0">
                        <div className="sm:col-span-2">
                            <label className="text-xs text-slate-500">Unit Name</label>
                            <input
                                type="text"
                                value={newUnitName}
                                onChange={e => setNewUnitName(e.target.value)}
                                placeholder="e.g., Box"
                                className="w-full mt-1 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="text-xs text-slate-500">Unit Code</label>
                            <input
                                type="text"
                                value={newUnitCode}
                                onChange={e => setNewUnitCode(e.target.value)}
                                placeholder="e.g., BX"
                                className="w-full mt-1 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm"
                            />
                        </div>
                        <button type="submit" className="sm:col-span-1 h-10 w-full px-4 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-sm hover:bg-blue-900 transition">
                            Add
                        </button>
                    </form>

                    <div className="flex-grow overflow-y-auto pr-2 -mr-2 space-y-2 border-t border-b py-4 my-4 dark:border-slate-700">
                        <div className="grid grid-cols-5 gap-2 px-2 py-1 font-bold text-xs text-slate-500 dark:text-slate-400 uppercase">
                            <div className="col-span-2">Name</div>
                            <div className="col-span-2">Code</div>
                            <div className="col-span-1 text-right">Action</div>
                        </div>
                        {editableUnits.map(unit => (
                            <div key={unit.name} className="grid grid-cols-5 gap-2 items-center p-2 rounded-md bg-slate-100 dark:bg-slate-700/50">
                                <span className="col-span-2 text-sm font-medium text-slate-800 dark:text-slate-200">{unit.name}</span>
                                <span className="col-span-2 text-sm font-mono text-slate-600 dark:text-slate-300">{unit.code}</span>
                                <div className="col-span-1 text-right">
                                    <button onClick={() => handleRemoveUnit(unit)} className="p-1 text-slate-400 hover:text-red-500">
                                        <TrashIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {editableUnits.length === 0 && (
                            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                                No units defined.
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-4 pt-4 border-t border-slate-200 dark:border-slate-700 flex-shrink-0">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">Cancel</button>
                        <button type="button" onClick={handleSave} className="px-6 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-md hover:bg-blue-900 transition">
                            Save Changes
                        </button>
                    </div>
                </div>
            </div>
             <AlertModal
                isOpen={!!alertInfo}
                onClose={() => setAlertInfo(null)}
                title={alertInfo?.title || ''}
                message={alertInfo?.message || ''}
            />
        </>
    );
};

export default ManageUnitsModal;