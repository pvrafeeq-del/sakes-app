import React, { useState, useEffect, useRef, useMemo } from 'react';
import { InventoryItem, Product, UnitConversionValue, UnitDefinition } from '../../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ImageIcon } from './icons/ImageIcon';

interface AddNewProductModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (product: Product) => void;
    itemToEdit: InventoryItem | null;
    unitDefinitions: UnitDefinition[];
    initialSku?: string; // New prop to pre-fill SKU for new items from purchases
}

type ConversionEntry = { id: number; name: string; code: string; factor: string };

// This component is now defined outside the main component to prevent it from being
// re-created on every render, which was causing the input fields to lose focus.
const InputField: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input {...props} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm disabled:bg-slate-200 dark:disabled:bg-slate-600" />
);

const AddNewProductModal: React.FC<AddNewProductModalProps> = ({ isOpen, onClose, onSave, itemToEdit, unitDefinitions, initialSku }) => {
    const [sku, setSku] = useState('');
    const [description, setDescription] = useState('');
    const [costPrice, setCostPrice] = useState('');
    const [sellingPrice, setSellingPrice] = useState('');
    const [quantity, setQuantity] = useState('');
    const [stockUnit, setStockUnit] = useState('pcs');
    const [category, setCategory] = useState('');
    const [subcategory, setSubcategory] = useState('');
    const [conversions, setConversions] = useState<ConversionEntry[]>([]);
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [barcode, setBarcode] = useState('');
    const [vatApplicable, setVatApplicable] = useState(false);

    const nextId = useRef(0);

    const isEditing = !!itemToEdit;

    useEffect(() => {
        if (isOpen) {
            nextId.current = 0; // Reset ID counter when modal opens
            if (itemToEdit) {
                setSku(itemToEdit.sku);
                setDescription(itemToEdit.description);
                setCostPrice(String(itemToEdit.costPrice));
                setSellingPrice(String(itemToEdit.sellingPrice));
                setQuantity(String(itemToEdit.quantity));
                setStockUnit(itemToEdit.stockUnit || 'pcs');
                setCategory(itemToEdit.category || '');
                setSubcategory(itemToEdit.subcategory || '');
                setImageUrl(itemToEdit.imageUrl || null);
                setBarcode(itemToEdit.barcode || '');
                setVatApplicable(itemToEdit.vatApplicable || false);
                if (itemToEdit.conversions) {
                    setConversions(
                        Object.entries(itemToEdit.conversions).map(([name, { factor, code }]) => ({
                            id: nextId.current++,
                            name,
                            factor: String(factor),
                            code,
                        }))
                    );
                } else {
                    setConversions([]);
                }
            } else {
                // Reset form for new product, potentially with a pre-filled SKU
                setSku(initialSku || '');
                setDescription('');
                setCostPrice('');
                setSellingPrice('');
                setQuantity(initialSku ? '0' : ''); // Default quantity to 0 if creating from purchase
                setStockUnit('pcs');
                setCategory('');
                setSubcategory('');
                setConversions([]);
                setImageUrl(null);
                setBarcode('');
                setVatApplicable(false);
            }
        }
    }, [itemToEdit, isOpen, initialSku]);
    
    const stockUnitOptions = useMemo(() => {
        const options = new Set(unitDefinitions.map(u => u.name));
        if (stockUnit) { // stockUnit from state
            options.add(stockUnit);
        }
        return Array.from(options).sort();
    }, [unitDefinitions, stockUnit]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImageUrl(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const conversionsObj = conversions.reduce((acc, conv) => {
            const factorNum = parseFloat(conv.factor);
            if (conv.name.trim() && !isNaN(factorNum) && factorNum > 0) {
                acc[conv.name.trim()] = { factor: factorNum, code: conv.code.trim() };
            }
            return acc;
        }, {} as {[key: string]: UnitConversionValue});

        const productData: Product = {
            sku,
            description,
            costPrice: parseFloat(costPrice) || 0,
            sellingPrice: parseFloat(sellingPrice) || 0,
            quantity: parseInt(quantity, 10) || 0,
            stockUnit: stockUnit.trim() || 'pcs',
            category: category.trim(),
            subcategory: subcategory.trim(),
            conversions: conversionsObj,
            imageUrl: imageUrl || '',
            barcode: barcode,
            vatApplicable: vatApplicable,
        };
        onSave(productData);
        onClose();
    };
    
    const handleConversionChange = (id: number, field: keyof Omit<ConversionEntry, 'id'>, value: string) => {
        setConversions(currentConversions =>
            currentConversions.map(conv => {
                if (conv.id === id) {
                    const updatedConv = { ...conv, [field]: value };
                    // If the name changed, automatically update the code from the global definitions.
                    if (field === 'name') {
                        const unitDef = unitDefinitions.find(u => u.name === value);
                        updatedConv.code = unitDef ? unitDef.code : '';
                    }
                    return updatedConv;
                }
                return conv;
            })
        );
    };

    const addConversion = () => {
        setConversions([...conversions, { id: nextId.current++, name: '', code: '', factor: '' }]);
    };
    
    const removeConversion = (id: number) => {
        setConversions(conversions.filter(c => c.id !== id));
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4 flex-shrink-0">
                    {isEditing ? 'Edit Product' : 'Add New Product'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-2">
                     <datalist id="unit-names-list">
                        {unitDefinitions.map(unit => <option key={unit.name} value={unit.name} />)}
                    </datalist>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Product Image</label>
                            <div className="mt-1 flex flex-col items-center p-4 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-md">
                                {imageUrl ? (
                                    <img src={imageUrl} alt="Product Preview" className="w-32 h-32 object-cover rounded-md mb-2" />
                                ) : (
                                    <div className="w-32 h-32 bg-slate-100 dark:bg-slate-700 flex items-center justify-center rounded-md mb-2">
                                        <ImageIcon className="w-12 h-12 text-slate-400" />
                                    </div>
                                )}
                                <input type="file" id="imageUpload" accept="image/*" onChange={handleImageUpload} className="hidden" />
                                <label htmlFor="imageUpload" className="cursor-pointer text-sm font-medium text-brand-secondary hover:text-blue-700">
                                    {imageUrl ? 'Change Image' : 'Upload Image'}
                                </label>
                            </div>
                        </div>
                        <div className="md:col-span-2 space-y-4">
                            <div>
                                <label htmlFor="sku" className="block text-sm font-medium text-slate-700 dark:text-slate-300">SKU (Stock Keeping Unit)</label>
                                <InputField type="text" id="sku" value={sku} onChange={(e) => setSku(e.target.value)} required disabled={isEditing || !!initialSku} />
                            </div>
                            <div>
                                <label htmlFor="description" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Product Description</label>
                                <InputField type="text" id="description" value={description} onChange={(e) => setDescription(e.target.value)} required />
                            </div>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="category" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Category</label>
                                    <InputField type="text" id="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Beverages" />
                                </div>
                                <div>
                                    <label htmlFor="subcategory" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Sub-category</label>
                                    <InputField type="text" id="subcategory" value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="e.g., Coffee" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="barcode" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Barcode (UPC, EAN)</label>
                                <InputField type="text" id="barcode" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div>
                            <label htmlFor="costPrice" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Cost Price</label>
                            <InputField type="number" id="costPrice" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} required min="0" step="0.01" />
                        </div>
                        <div>
                            <label htmlFor="sellingPrice" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Selling Price (per {stockUnit || 'Unit'})</label>
                            <InputField type="number" id="sellingPrice" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} required min="0" step="0.01" />
                        </div>
                        <div>
                            <label htmlFor="quantity" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Quantity on Hand</label>
                            <InputField type="number" id="quantity" value={quantity} onChange={(e) => setQuantity(e.target.value)} required min="0" disabled={!!initialSku} />
                        </div>
                         <div>
                            <label htmlFor="stockUnit" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Stocking Unit</label>
                            <select
                                id="stockUnit"
                                value={stockUnit}
                                onChange={(e) => setStockUnit(e.target.value)}
                                required
                                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm"
                            >
                                {stockUnitOptions.map(unitName => (
                                    <option key={unitName} value={unitName}>{unitName}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-4">
                            <input
                                type="checkbox"
                                id="vatApplicable"
                                checked={vatApplicable}
                                onChange={(e) => setVatApplicable(e.target.checked)}
                                className="h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-secondary"
                            />
                            <label htmlFor="vatApplicable" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                VAT Applicable (5%)
                            </label>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex justify-between items-center">
                             <h3 className="text-lg font-medium text-slate-800 dark:text-slate-100">Unit Conversions</h3>
                            <button type="button" onClick={addConversion} className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition">
                                <PlusIcon className="w-4 h-4" />
                                Add
                            </button>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Define other units of measure based on the stocking unit.</p>
                        <div className="mt-3 space-y-2">
                            {conversions.map((conv) => (
                                <div key={conv.id} className="grid grid-cols-12 gap-2 items-center">
                                    <div className="col-span-6">
                                        <label className="text-xs text-slate-500">Unit Name</label>
                                        <select
                                            value={conv.name}
                                            onChange={(e) => handleConversionChange(conv.id, 'name', e.target.value)}
                                            className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm"
                                        >
                                            <option value="">Select Unit</option>
                                            {unitDefinitions.map(u => <option key={u.name} value={u.name}>{u.name} ({u.code})</option>)}
                                        </select>
                                    </div>
                                    <div className="col-span-1 text-center font-medium">=</div>
                                    <div className="col-span-4">
                                        <label className="text-xs text-slate-500">{stockUnit || 'Base Units'}</label>
                                        <InputField type="number" placeholder="e.g., 12" value={conv.factor} onChange={(e) => handleConversionChange(conv.id, 'factor', e.target.value)} />
                                    </div>
                                    <div className="col-span-1">
                                         <button type="button" onClick={() => removeConversion(conv.id)} className="p-1 text-red-500 hover:text-red-700 mt-4"><TrashIcon className="w-5 h-5"/></button>
                                    </div>
                                </div>
                            ))}
                            {conversions.length === 0 && (
                                <div className="text-center py-4 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                                    <p className="text-sm text-slate-500 dark:text-slate-400">No conversions defined for this product.</p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">Click "Add" to create one.</p>
                                </div>
                            )}
                        </div>
                    </div>

                </form>
                <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-slate-200 dark:border-slate-700 flex-shrink-0">
                    <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium">Cancel</button>
                    <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-md hover:bg-blue-900 transition">
                        {isEditing ? 'Update Product' : 'Save Product'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddNewProductModal;