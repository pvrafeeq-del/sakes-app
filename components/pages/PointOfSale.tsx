import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { InventoryItem, OrderItem, ChatMessage, ChatAiResponse } from '../../types';
import * as geminiService from '../../services/geminiService';
import InteractionPanel from '../InteractionPanel';
import SalesOrder from '../SalesOrder';
import PosAddItemModal from '../PosAddItemModal';
import BarcodeScannerModal from '../BarcodeScannerModal';
import { ImageIcon } from '../icons/ImageIcon';
import { XCircleIcon } from '../icons/XCircleIcon';
import { GridIcon } from '../icons/GridIcon';
import { ListIcon } from '../icons/ListIcon';

declare const Papa: any;

const VAT_RATE = 0.05;

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
};

interface PointOfSalePageProps {
    inventory: InventoryItem[];
    onConfirmOrder: (items: OrderItem[]) => void;
    currentOrderItems: OrderItem[];
    // FIX: Updated the type for onCurrentOrderUpdate to correctly reflect that it's a React state setter,
    // which can accept either a new value or an updater function. This resolves type errors where the
    // updater function was being used.
    onCurrentOrderUpdate: React.Dispatch<React.SetStateAction<OrderItem[]>>;
}

// --- Sub-components for UI ---
const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; notificationCount?: number }> = ({ active, onClick, children, notificationCount }) => (
    <button
        onClick={onClick}
        className={`relative px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            active
                ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-t border-l border-r'
                : 'bg-slate-100 dark:bg-slate-900/50 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
        }`}
    >
        {children}
        {!!notificationCount && notificationCount > 0 && (
             <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white ring-2 ring-white dark:ring-slate-800">
                {notificationCount}
            </span>
        )}
    </button>
);

interface ProductDisplayProps {
    item: InventoryItem;
    onClick: (item: InventoryItem) => void;
}
const ProductCard: React.FC<ProductDisplayProps> = React.memo(({ item, onClick }) => {
    const handleClick = () => onClick(item);
    const priceWithVat = item.vatApplicable ? (item.sellingPrice || 0) * (1 + VAT_RATE) : (item.sellingPrice || 0);

    return (
        <div
            onClick={handleClick}
            className="bg-white dark:bg-slate-900/50 rounded-lg shadow-md hover:shadow-xl hover:ring-2 hover:ring-brand-secondary transition-all duration-200 cursor-pointer flex flex-col overflow-hidden"
        >
            <div className="h-40 w-full flex items-center justify-center bg-slate-100 dark:bg-slate-700 overflow-hidden">
                {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.description} className="h-full w-full object-cover" />
                ) : (
                    <ImageIcon className="w-16 h-16 text-slate-400" />
                )}
            </div>
            <div className="p-3 flex-grow flex flex-col">
                <p className="font-semibold text-sm text-slate-800 dark:text-slate-100 flex-grow">{item.description}</p>
                <div className="flex justify-between items-center mt-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.quantity} in stock
                    </p>
                    <p className="text-lg font-bold text-brand-primary">
                        {formatCurrency(priceWithVat)}
                    </p>
                </div>
            </div>
        </div>
    );
});

const ProductListItem: React.FC<ProductDisplayProps> = React.memo(({ item, onClick }) => {
    const handleClick = () => onClick(item);
    const priceWithVat = item.vatApplicable ? (item.sellingPrice || 0) * (1 + VAT_RATE) : (item.sellingPrice || 0);

    return (
        <div
            onClick={handleClick}
            className="flex items-center gap-4 p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
        >
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.description} className="h-full w-full object-cover rounded-lg" />
                ) : (
                    <ImageIcon className="w-6 h-6 text-slate-400" />
                )}
            </div>
            <div className="flex-grow">
                <p className="font-semibold text-sm text-slate-800 dark:text-slate-100">{item.description}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{item.sku}</p>
            </div>
            <div className="text-right flex-shrink-0 w-28">
                <p className="text-base font-bold text-brand-primary">
                    {formatCurrency(priceWithVat)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.quantity} in stock
                </p>
            </div>
        </div>
    );
});


const PointOfSalePage: React.FC<PointOfSalePageProps> = ({ inventory, onConfirmOrder, currentOrderItems, onCurrentOrderUpdate }) => {
    const [activeTab, setActiveTab] = useState<'ai' | 'grid' | 'order'>('ai');

    // State for the order is now managed by the parent component (App.tsx)
    const [isOrderConfirmed, setIsOrderConfirmed] = useState(false);

    // AI Mode state
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Grid Mode state
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
    const [productViewMode, setProductViewMode] = useState<'grid' | 'list'>('grid');
    
    // Scanner state
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [scanError, setScanError] = useState<string | null>(null);

    // --- AI Logic ---
    useEffect(() => {
        setMessages([{ role: 'model', text: "Hello! How can I help you build an order today?" }]);
    }, []);

    const inventoryToText = useMemo(() => {
        return inventory
            .map(item =>
                `SKU: ${item.sku}, Description: ${item.description}, CostPrice: ${item.costPrice}, SellingPrice: ${item.sellingPrice} per ${item.stockUnit}, Stock: ${item.quantity}, Conversions: ${JSON.stringify(item.conversions || {})}`
            )
            .join('\n');
    }, [inventory]);

    // FIX: Add missing handlers and component JSX return
    const addOrUpdateItemInOrder = useCallback((itemToAdd: OrderItem) => {
        onCurrentOrderUpdate(prev => {
            const existingItemIndex = prev.findIndex(
                item => item.sku === itemToAdd.sku && item.unit === itemToAdd.unit
            );
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                updatedItems[existingItemIndex].quantity += itemToAdd.quantity;
                return updatedItems;
            }
            return [...prev, itemToAdd];
        });
    }, [onCurrentOrderUpdate]);

    const handleAiResponse = useCallback((response: ChatAiResponse) => {
        setMessages(prev => [...prev, { role: 'model', text: response.responseText }]);

        switch (response.action) {
            case 'add_items':
                 if (response.itemsToAdd && Array.isArray(response.itemsToAdd)) {
                    response.itemsToAdd.forEach(itemFromAi => {
                        const inventoryItem = inventory.find(inv => inv.sku === itemFromAi.sku);
                        if (inventoryItem) {
                            const vatRate = inventoryItem.vatApplicable ? VAT_RATE : 0;
                            // The AI calculates price based on conversions from base price.
                            // We treat the AI's `unitPrice` as the base selling price after conversion.
                            const baseUnitPrice = itemFromAi.unitPrice; 
                            const finalUnitPrice = baseUnitPrice * (1 + vatRate);

                            // Calculate cost price with conversion
                            let conversionFactor = 1;
                            if (itemFromAi.unit !== inventoryItem.stockUnit && inventoryItem.conversions?.[itemFromAi.unit]) {
                                conversionFactor = inventoryItem.conversions[itemFromAi.unit].factor;
                            }
                            const unitCostPrice = (inventoryItem.costPrice || 0) * conversionFactor;

                            const newItem: OrderItem = {
                                sku: itemFromAi.sku,
                                itemName: itemFromAi.itemName,
                                quantity: itemFromAi.quantity,
                                unit: itemFromAi.unit,
                                unitPrice: finalUnitPrice,
                                baseUnitPrice: baseUnitPrice,
                                vatRate: vatRate,
                                unitCostPrice: unitCostPrice,
                            };
                            addOrUpdateItemInOrder(newItem);
                        }
                    });
                }
                break;
            case 'confirm_order':
                setActiveTab('order'); // Switch to order tab for confirmation
                break;
            case 'error':
                 setError(response.responseText);
                 break;
            case 'answer':
            case 'clarify_item':
            default:
                break; // Just display the message
        }
    }, [inventory, addOrUpdateItemInOrder]);
    
    const handleSendMessage = async (message: string) => {
        if (isProcessing || isOrderConfirmed) return;
        setError(null);
        const newUserMessage: ChatMessage = { role: 'user', text: message };
        const currentHistory = [...messages, newUserMessage];
        setMessages(currentHistory);
        setIsProcessing(true);

        try {
            const response = await geminiService.processChatQuery(message, currentHistory, inventoryToText, currentOrderItems);
            handleAiResponse(response);
        } catch (e: any) {
            const errorMessage = "I'm sorry, I encountered a technical issue. Please try again.";
            setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
            setError(errorMessage);
            console.error(e);
        } finally {
            setIsProcessing(false);
        }
    };
    
    const handleFileUpload = (file: File) => {
        if (isProcessing || isOrderConfirmed) return;
        
        setError(null);
        setMessages(prev => [...prev, {role: 'user', text: `Processing ${file.name}...`}]);
        setIsProcessing(true);

        const fileType = file.type;
        const fileName = file.name.toLowerCase();
        const reader = new FileReader();
        const genericErrorHandler = () => {
             const errorMessage = "I'm sorry, there was an error reading your file.";
             setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
             setError(errorMessage);
             setIsProcessing(false);
        }

        // Handle Images and PDFs (multimodal)
        if (fileType.startsWith('image/') || fileType === 'application/pdf') {
            reader.onload = async (e) => {
                const fileDataUrl = e.target?.result as string;
                const base64Data = fileDataUrl.split(',')[1];
                
                try {
                    const response = await geminiService.processOrderFromFile({
                        mimeType: file.type,
                        data: base64Data
                    }, inventoryToText);
                    handleAiResponse(response);
                } catch (err: any) {
                    const errorMessage = "I'm sorry, I encountered an issue processing your file. Please try again.";
                    setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
                    setError(errorMessage);
                    console.error(err);
                } finally {
                    setIsProcessing(false);
                }
            };
            reader.onerror = genericErrorHandler;
            reader.readAsDataURL(file);
        } 
        // Handle Text and CSV
        else if (fileType === 'text/plain' || fileType === 'text/csv' || fileName.endsWith('.csv')) {
            reader.onload = async (e) => {
                const textContent = e.target?.result as string;
                let processedText = textContent;

                // Use PapaParse for CSV files for better structure
                if (fileType === 'text/csv' || fileName.endsWith('.csv')) {
                    try {
                        const parsed = Papa.parse(textContent, { header: true });
                        // Filter out empty rows before stringifying
                        const nonEmptyRows = parsed.data.filter((row: any) => Object.values(row).some(val => val !== null && val !== ''));
                        processedText = JSON.stringify(nonEmptyRows, null, 2);
                    } catch (parseError) {
                        console.error("CSV parsing error:", parseError);
                        // Fallback to using raw text if parsing fails
                    }
                }

                try {
                    const response = await geminiService.processOrderFromText(processedText, inventoryToText);
                    handleAiResponse(response);
                } catch (err: any) {
                     const errorMessage = "I'm sorry, I encountered an issue processing your text. Please try again.";
                     setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
                     setError(errorMessage);
                     console.error(err);
                } finally {
                    setIsProcessing(false);
                }
            };
            reader.onerror = genericErrorHandler;
            reader.readAsText(file);
        }
        // Handle unsupported types
        else {
            const errorMessage = `Sorry, file type "${fileType || 'unknown'}" is not supported. Please upload an image, PDF, CSV, or TXT file.`;
            setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
            setError(errorMessage);
            setIsProcessing(false);
        }
    };
    
    const handleScan = useCallback((barcode: string) => {
        setScanError(null);
        setIsScannerOpen(false);
        const item = inventory.find(i => i.barcode === barcode);
        if (item) {
            setSelectedItem(item);
        } else {
            const errorMessage = `No product found with barcode: ${barcode}`;
            setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
            setError(errorMessage);
            setScanError(errorMessage);
        }
    }, [inventory]);

    const uniqueCategories = useMemo(() => ['all', ...Array.from(new Set(inventory.map(item => item.category).filter((c): c is string => !!c)))], [inventory]);

    const filteredInventory = useMemo(() => {
        return inventory.filter(item => {
            const lowercasedTerm = searchTerm.toLowerCase();
            const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
            const matchesSearch = searchTerm === '' ||
                item.description.toLowerCase().includes(lowercasedTerm) ||
                item.sku.toLowerCase().includes(lowercasedTerm) ||
                item.barcode?.toLowerCase().includes(lowercasedTerm);
            return matchesCategory && matchesSearch;
        });
    }, [inventory, searchTerm, categoryFilter]);
    
    const clearOrder = useCallback(() => {
        if (isOrderConfirmed) {
            setMessages([{ role: 'model', text: "Starting a new order. How can I help?" }]);
            setError(null);
        }
        onCurrentOrderUpdate([]);
        setIsOrderConfirmed(false);
    }, [isOrderConfirmed, onCurrentOrderUpdate]);

    const handleConfirm = useCallback(() => {
        if (currentOrderItems.length > 0) {
            onConfirmOrder(currentOrderItems);
            setIsOrderConfirmed(true);
            setMessages(prev => [...prev, { role: 'model', text: "Order confirmed successfully. You can start a new order by clearing this one." }]);
        }
    }, [currentOrderItems, onConfirmOrder]);

    const handleUpdateOrderItem = useCallback((index: number, newQuantity: number, newUnit: string) => {
        onCurrentOrderUpdate(prev => {
            const updatedItems = [...prev];
            const itemToUpdate = { ...updatedItems[index] };
            const inventoryItem = inventory.find(inv => inv.sku === itemToUpdate.sku);

            if (!inventoryItem) return prev; 

            if (newQuantity >= 0) {
                itemToUpdate.quantity = newQuantity;
            }

            if (newUnit !== itemToUpdate.unit) {
                itemToUpdate.unit = newUnit;
                const conversionFactor = newUnit === inventoryItem.stockUnit 
                    ? 1 
                    : inventoryItem.conversions?.[newUnit]?.factor || 1;
                
                itemToUpdate.baseUnitPrice = inventoryItem.sellingPrice * conversionFactor;
                itemToUpdate.unitCostPrice = inventoryItem.costPrice * conversionFactor;
                itemToUpdate.unitPrice = itemToUpdate.baseUnitPrice * (1 + itemToUpdate.vatRate);
            }
            
            updatedItems[index] = itemToUpdate;
            return updatedItems.filter(item => item.quantity > 0);
        });
    }, [inventory, onCurrentOrderUpdate]);
    
    const handleRemoveOrderItem = useCallback((indexToRemove: number) => {
        onCurrentOrderUpdate(prev => prev.filter((_, index) => index !== indexToRemove));
    }, [onCurrentOrderUpdate]);

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 h-full min-h-[calc(100vh-120px)]">
                {/* Left Panel: Either AI or Grid/List View */}
                <div className="lg:col-span-3 flex flex-col bg-slate-50 dark:bg-slate-800/50 rounded-lg shadow-inner">
                    <div className="flex-shrink-0 border-b border-slate-200 dark:border-slate-700 px-4">
                        <nav className="-mb-px flex space-x-2">
                            <TabButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')}>AI Assistant</TabButton>
                            <TabButton active={activeTab === 'grid'} onClick={() => setActiveTab('grid')}>Product Catalog</TabButton>
                            <TabButton active={activeTab === 'order'} onClick={() => setActiveTab('order')} notificationCount={currentOrderItems.length}>
                                <span className="lg:hidden">Order</span>
                                <span className="hidden lg:inline">Current Order</span>
                            </TabButton>
                        </nav>
                    </div>
    
                    <div className="flex-grow overflow-hidden">
                        {activeTab === 'ai' && (
                            <InteractionPanel
                                messages={messages}
                                isProcessing={isProcessing}
                                onSendMessage={handleSendMessage}
                                onFileUpload={handleFileUpload}
                                onScanClick={() => setIsScannerOpen(true)}
                                isDisabled={inventory.length === 0 || isOrderConfirmed}
                                isOrderConfirmed={isOrderConfirmed}
                            />
                        )}
                        {activeTab === 'grid' && (
                            <div className="bg-white dark:bg-slate-800 rounded-b-lg flex flex-col h-full">
                               <div className="p-4 border-b border-slate-200 dark:border-slate-700 space-y-3">
                                    <input
                                        type="text"
                                        placeholder="Search products..."
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-full bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-brand-secondary"
                                    />
                                    <div className="flex items-center justify-between">
                                        <select
                                            value={categoryFilter}
                                            onChange={e => setCategoryFilter(e.target.value)}
                                            className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700 text-sm"
                                        >
                                            {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat}</option>)}
                                        </select>
                                        <div className="flex items-center gap-1 p-0.5 bg-slate-200 dark:bg-slate-700 rounded-lg">
                                            <button onClick={() => setProductViewMode('grid')} className={`p-1.5 rounded-md ${productViewMode === 'grid' ? 'bg-white dark:bg-slate-600 shadow' : ''}`}><GridIcon className="w-5 h-5"/></button>
                                            <button onClick={() => setProductViewMode('list')} className={`p-1.5 rounded-md ${productViewMode === 'list' ? 'bg-white dark:bg-slate-600 shadow' : ''}`}><ListIcon className="w-5 h-5"/></button>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex-grow overflow-y-auto p-4">
                                    {productViewMode === 'grid' ? (
                                         <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                                            {filteredInventory.map(item => <ProductCard key={item.sku} item={item} onClick={setSelectedItem} />)}
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-200 dark:divide-slate-700">
                                            {filteredInventory.map(item => <ProductListItem key={item.sku} item={item} onClick={setSelectedItem} />)}
                                        </div>
                                    )}
                                    {filteredInventory.length === 0 && (
                                        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                                            <p>No products match your search.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {activeTab === 'order' && (
                            <div className="p-4 lg:hidden h-full overflow-y-auto"> 
                                 <SalesOrder
                                    items={currentOrderItems}
                                    inventory={inventory}
                                    isProcessing={isProcessing}
                                    error={error}
                                    clearOrder={clearOrder}
                                    onConfirmOrder={handleConfirm}
                                    isOrderConfirmed={isOrderConfirmed}
                                    onUpdateOrderItem={handleUpdateOrderItem}
                                    onRemoveOrderItem={handleRemoveOrderItem}
                                />
                            </div>
                        )}
                    </div>
                </div>
        
                {/* Right Panel: Sales Order */}
                <div className="lg:col-span-2 hidden lg:flex flex-col">
                    <SalesOrder
                        items={currentOrderItems}
                        inventory={inventory}
                        isProcessing={isProcessing}
                        error={error}
                        clearOrder={clearOrder}
                        onConfirmOrder={handleConfirm}
                        isOrderConfirmed={isOrderConfirmed}
                        onUpdateOrderItem={handleUpdateOrderItem}
                        onRemoveOrderItem={handleRemoveOrderItem}
                    />
                </div>
            </div>

            <PosAddItemModal
                isOpen={!!selectedItem}
                onClose={() => setSelectedItem(null)}
                onAddItem={addOrUpdateItemInOrder}
                item={selectedItem}
            />

            <BarcodeScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScan={handleScan}
            />
        </>
    );
};

export default PointOfSalePage;
