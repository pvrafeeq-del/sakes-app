import React, { useState, useEffect, useMemo } from 'react';
import { InventoryItem, OrderItem } from '../types';
import { ImageIcon } from './icons/ImageIcon';

interface PosAddItemModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddItem: (item: OrderItem) => void;
    item: InventoryItem | null;
}

const VAT_RATE = 0.05;

const PosAddItemModal: React.FC<PosAddItemModalProps> = ({ isOpen, onClose, onAddItem, item }) => {
    const [quantity, setQuantity] = useState(1);
    const [selectedUnit, setSelectedUnit] = useState('');

    const availableUnits = useMemo(() => {
        if (!item) return [];
        return [item.stockUnit, ...(Object.keys(item.conversions || {}))];
    }, [item]);
    
    const conversionFactor = useMemo(() => {
        if (!item || selectedUnit === item.stockUnit) {
            return 1;
        }
        return item.conversions?.[selectedUnit]?.factor || 1;
    }, [item, selectedUnit]);

    const baseUnitPrice = useMemo(() => {
        if (!item) return 0;
        return item.sellingPrice * conversionFactor;
    }, [item, conversionFactor]);

    const unitCostPrice = useMemo(() => {
        if (!item) return 0;
        return item.costPrice * conversionFactor;
    }, [item, conversionFactor]);

    const vatRate = useMemo(() => item?.vatApplicable ? VAT_RATE : 0, [item]);
    const finalUnitPrice = useMemo(() => baseUnitPrice * (1 + vatRate), [baseUnitPrice, vatRate]);

    useEffect(() => {
        if (isOpen && item) {
            setQuantity(1);
            setSelectedUnit(item.stockUnit || 'pcs');
        }
    }, [isOpen, item]);

    if (!isOpen || !item) return null;

    const handleConfirm = () => {
        if (quantity > 0) {
            onAddItem({
                sku: item.sku,
                itemName: item.description,
                quantity: quantity,
                unit: selectedUnit,
                unitPrice: finalUnitPrice,
                baseUnitPrice: baseUnitPrice,
                unitCostPrice: unitCostPrice,
                vatRate: vatRate,
            });
            onClose();
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
    };

    const total = quantity * finalUnitPrice;

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start gap-4">
                    {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.description} className="w-24 h-24 rounded-lg object-cover" />
                    ) : (
                        <div className="w-24 h-24 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-slate-400" />
                        </div>
                    )}
                    <div>
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{item.description}</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">SKU: {item.sku}</p>
                        <p className="text-lg font-bold text-brand-primary mt-2">{formatCurrency(finalUnitPrice)} / {selectedUnit}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 my-6">
                    <div>
                        <label htmlFor="quantity" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Quantity</label>
                        <input
                            type="number"
                            id="quantity"
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            min="1"
                            className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm"
                        />
                    </div>
                    <div>
                        <label htmlFor="unit" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Unit</label>
                        <select
                            id="unit"
                            value={selectedUnit}
                            onChange={(e) => setSelectedUnit(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm"
                        >
                            {availableUnits.map(unit => (
                                <option key={unit} value={unit}>{unit}</option>
                            ))}
                        </select>
                    </div>
                </div>
                
                <div className="text-right mb-6">
                    <span className="text-lg font-bold text-slate-700 dark:text-slate-200">Total: </span>
                    <span className="text-lg font-bold text-slate-900 dark:text-slate-50 ml-2">{formatCurrency(total)}</span>
                </div>

                <div className="flex justify-end gap-4">
                    <button onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">
                        Cancel
                    </button>
                    <button onClick={handleConfirm} className="px-6 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-md hover:bg-blue-900 transition">
                        Add to Order
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PosAddItemModal;