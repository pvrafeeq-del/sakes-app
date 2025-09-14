import React, { useState, useEffect, useMemo } from 'react';
import { PurchaseInvoice, PurchaseInvoiceItem, InventoryItem, Product, Vendor, UnitDefinition } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import AddNewProductModal from './AddNewProductModal';
import AlertModal from './AlertModal';

interface NewPurchaseInvoiceFormProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (invoice: Omit<PurchaseInvoice, 'id'>, newProducts: InventoryItem[]) => void;
    invoiceToEdit: PurchaseInvoice | null;
    inventoryItems: InventoryItem[];
    vendors: Vendor[];
    unitDefinitions: UnitDefinition[];
    onInventoryUpdate: (inventory: InventoryItem[]) => void;
}

const INPUT_STYLE = "mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm";

const NewPurchaseInvoiceForm: React.FC<NewPurchaseInvoiceFormProps> = ({
    isOpen,
    onClose,
    onSave,
    invoiceToEdit,
    inventoryItems,
    vendors,
    unitDefinitions,
    onInventoryUpdate,
}) => {
    const [docNumber, setDocNumber] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [supplierId, setSupplierId] = useState('');
    const [items, setItems] = useState<Partial<PurchaseInvoiceItem>[]>([{ sku: '', itemName: '', quantity: 1, costPrice: 0, sellingPrice: 0, purchaseUnit: '' }]);
    const [alertInfo, setAlertInfo] = useState<{ title: string; message: string } | null>(null);

    // State for handling new product creation within the form
    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);
    const [newProductInfo, setNewProductInfo] = useState<{ sku: string, index: number } | null>(null);
    const [newlyCreatedProducts, setNewlyCreatedProducts] = useState<InventoryItem[]>([]);

    const combinedInventory = useMemo(() => [...inventoryItems, ...newlyCreatedProducts], [inventoryItems, newlyCreatedProducts]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
    };

    useEffect(() => {
        if (isOpen) {
            if (invoiceToEdit) {
                setDocNumber(invoiceToEdit.docNumber);
                setDate(invoiceToEdit.date);
                setSupplierId(invoiceToEdit.supplier.id);
                setItems(invoiceToEdit.items);
            } else {
                setDocNumber('');
                setDate(new Date().toISOString().split('T')[0]);
                setSupplierId(vendors.length > 0 ? vendors[0].id : '');
                setItems([{ sku: '', itemName: '', quantity: 1, costPrice: 0, sellingPrice: 0, purchaseUnit: '' }]);
                setNewlyCreatedProducts([]); // Clear temporary products on new invoice
            }
        }
    }, [invoiceToEdit, isOpen, vendors]);
    
    const handleSaveNewProduct = (product: Product) => {
        // Add to temporary list of new products
        const newProductWithZeroQty = { ...product, quantity: 0 };
        setNewlyCreatedProducts(prev => [...prev, newProductWithZeroQty]);

        // Update the line item in the purchase form
        if (newProductInfo) {
            const newItems = [...items];
            const item = { ...newItems[newProductInfo.index] };
            item.sku = product.sku;
            item.itemName = product.description;
            item.costPrice = product.costPrice;
            item.sellingPrice = product.sellingPrice;
            item.purchaseUnit = product.stockUnit;
            newItems[newProductInfo.index] = item;
            setItems(newItems);
        }

        setIsNewProductModalOpen(false);
        setNewProductInfo(null);
    };

    const handleSkuBlur = (index: number, sku: string) => {
        if (!sku) return;
        // Check if SKU exists in either the main inventory or the temp list of new items
        const itemExists = combinedInventory.some(i => i.sku.toLowerCase() === sku.toLowerCase());
        if (!itemExists) {
            setNewProductInfo({ sku, index });
            setIsNewProductModalOpen(true);
        }
    };

    const handleItemChange = (index: number, field: keyof PurchaseInvoiceItem, value: string | number) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        (item as any)[field] = value;

        if (field === 'sku') {
            const inventoryItem = combinedInventory.find(i => i.sku.toLowerCase() === (value as string).toLowerCase());
            if (inventoryItem) {
                item.itemName = inventoryItem.description;
                item.costPrice = inventoryItem.costPrice;
                item.sellingPrice = inventoryItem.sellingPrice;
                item.purchaseUnit = inventoryItem.stockUnit;
            } else {
                item.itemName = '';
                item.purchaseUnit = '';
            }
        }
        
        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { sku: '', itemName: '', quantity: 1, costPrice: 0, sellingPrice: 0, purchaseUnit: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };
    
    const grandTotal = items.reduce((total, item) => total + (item.quantity || 0) * (item.costPrice || 0), 0);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const finalItems = items.filter(
            item => item.sku && item.itemName && item.quantity && item.quantity > 0 && item.purchaseUnit
        ) as PurchaseInvoiceItem[];

        if (finalItems.length === 0) {
            setAlertInfo({ title: "Invalid Invoice", message: "Please add at least one valid item with a SKU, quantity, and unit." });
            return;
        }

        const selectedSupplier = vendors.find(v => v.id === supplierId);
        if (!selectedSupplier) {
            setAlertInfo({ title: "Invalid Invoice", message: "Please select a valid supplier." });
            return;
        }
        
        const invoiceData = {
            docNumber,
            date,
            supplier: selectedSupplier,
            items: finalItems,
            grandTotal,
        };

        onSave(invoiceData, newlyCreatedProducts);
        onClose();
    };

    if (!isOpen) {
        return null;
    }
    
    return (
        <>
            <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-6xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">
                        {invoiceToEdit ? 'Edit Purchase Invoice' : 'New Purchase Invoice'}
                    </h2>
                    
                    <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto pr-2 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Doc Number</label>
                                <input type="text" value={docNumber} onChange={e => setDocNumber(e.target.value)} required className={INPUT_STYLE} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)} required className={INPUT_STYLE} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Supplier</label>
                                <select value={supplierId} onChange={e => setSupplierId(e.target.value)} required className={INPUT_STYLE}>
                                    {vendors.map(vendor => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 border-t border-slate-200 dark:border-slate-700 pt-4 mt-4">Items</h3>
                        
                        <div className="space-y-3">
                            {items.map((item, index) => {
                                const inventoryItem = combinedInventory.find(i => i.sku.toLowerCase() === item.sku?.toLowerCase());
                                const itemTotal = (item.quantity || 0) * (item.costPrice || 0);
                                const availableUnits = inventoryItem ? [inventoryItem.stockUnit, ...Object.keys(inventoryItem.conversions || {})] : [];

                                return (
                                    <div key={index} className="grid grid-cols-12 gap-x-3 gap-y-2 items-end p-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                        <div className="col-span-6 sm:col-span-2">
                                            <label className="text-xs text-slate-500">SKU</label>
                                            <input type="text" list="inventory-skus" value={item.sku} onChange={e => handleItemChange(index, 'sku', e.target.value)} onBlur={e => handleSkuBlur(index, e.target.value)} className={INPUT_STYLE} placeholder="Type or select" />
                                        </div>
                                        <div className="col-span-6 sm:col-span-3">
                                            <label className="text-xs text-slate-500">Item Name</label>
                                            <input type="text" value={item.itemName} readOnly className={`${INPUT_STYLE} bg-slate-100 dark:bg-slate-900/50 cursor-not-allowed`} />
                                        </div>
                                        <div className="col-span-3 sm:col-span-1">
                                            <label className="text-xs text-slate-500">Qty</label>
                                            <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} min="1" required className={INPUT_STYLE} />
                                        </div>
                                        <div className="col-span-4 sm:col-span-1">
                                            <label className="text-xs text-slate-500">Unit</label>
                                             <select value={item.purchaseUnit} onChange={e => handleItemChange(index, 'purchaseUnit', e.target.value)} required className={INPUT_STYLE} disabled={!inventoryItem}>
                                                <option value="" disabled>Select</option>
                                                {availableUnits.map(u => <option key={u} value={u}>{u}</option>)}
                                            </select>
                                        </div>
                                        <div className="col-span-5 sm:col-span-1">
                                            <label className="text-xs text-slate-500">Cost Price</label>
                                            <input type="number" value={item.costPrice} onChange={e => handleItemChange(index, 'costPrice', e.target.value)} min="0" step="0.01" required className={INPUT_STYLE} />
                                        </div>
                                        <div className="col-span-5 sm:col-span-1">
                                            <label className="text-xs text-slate-500">Sell Price</label>
                                            <input type="number" value={item.sellingPrice} onChange={e => handleItemChange(index, 'sellingPrice', e.target.value)} min="0" step="0.01" required className={INPUT_STYLE} />
                                        </div>
                                        <div className="col-span-6 sm:col-span-2 text-right">
                                            <label className="text-xs text-slate-500 block sm:hidden">Total</label>
                                            <span className="block text-sm font-medium mt-1 text-slate-800 dark:text-slate-200">{formatCurrency(itemTotal)}</span>
                                        </div>
                                        <div className="col-span-1 flex justify-end items-center">
                                            <button type="button" onClick={() => removeItem(index)} disabled={items.length <= 1} className="p-1 text-slate-400 hover:text-red-500 disabled:opacity-50 disabled:cursor-not-allowed">
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <datalist id="inventory-skus">
                            {inventoryItems.map(invItem => (
                                <option key={invItem.sku} value={invItem.sku}>
                                    {invItem.description}
                                </option>
                            ))}
                        </datalist>
                        <button type="button" onClick={addItem} className="flex items-center gap-2 text-sm text-brand-secondary font-medium hover:text-blue-700 mt-2">
                            <PlusIcon className="w-4 h-4" />
                            Add Another Item
                        </button>
                    </form>
                    
                    <div className="border-t border-slate-200 dark:border-slate-700 mt-4 pt-4 flex-shrink-0">
                        <div className="flex justify-end items-center mb-4">
                            <span className="text-lg font-bold text-slate-700 dark:text-slate-200">Grand Total:</span>
                            <span className="text-lg font-bold text-slate-900 dark:text-slate-50 ml-4">{formatCurrency(grandTotal)}</span>
                        </div>
                        <div className="flex justify-end gap-4">
                            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">Cancel</button>
                            <button type="submit" onClick={handleSubmit} className="px-6 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-md hover:bg-blue-900 transition">
                                {invoiceToEdit ? 'Update Invoice' : 'Save Invoice'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <AddNewProductModal
                isOpen={isNewProductModalOpen}
                onClose={() => setIsNewProductModalOpen(false)}
                onSave={handleSaveNewProduct}
                itemToEdit={null} // Always for a new item
                unitDefinitions={unitDefinitions}
                initialSku={newProductInfo?.sku}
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

export default NewPurchaseInvoiceForm;