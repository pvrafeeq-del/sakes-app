import React from 'react';
import { OrderItem, InventoryItem } from '../types';
import Loader from './Loader';
import { TrashIcon } from './icons/TrashIcon';

interface SalesOrderProps {
  items: OrderItem[];
  inventory: InventoryItem[];
  isProcessing: boolean;
  error: string | null;
  clearOrder: () => void;
  onConfirmOrder: () => void;
  isOrderConfirmed: boolean;
  onUpdateOrderItem: (index: number, newQuantity: number, newUnit: string) => void;
  onRemoveOrderItem: (index: number) => void;
}

const SalesOrder: React.FC<SalesOrderProps> = ({ items, inventory, isProcessing, error, clearOrder, onConfirmOrder, isOrderConfirmed, onUpdateOrderItem, onRemoveOrderItem }) => {
  const hasItems = items.length > 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
  };

  const subTotal = items.reduce((total, item) => total + (item.quantity * item.baseUnitPrice), 0);
  const totalVat = items.reduce((total, item) => total + (item.quantity * (item.unitPrice - item.baseUnitPrice)), 0);
  const grandTotal = subTotal + totalVat;

  return (
    <div className="bg-white dark:bg-slate-800 p-4 md:p-6 rounded-lg shadow-lg flex-grow flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
          Generated Sales Order
        </h2>
      </div>
      
      <div className="flex-grow flex flex-col bg-slate-50 dark:bg-slate-900/50 rounded-lg min-h-[300px]">
        {isProcessing && hasItems && <div className="text-sm text-slate-500 m-4">Waiting for AI response...</div> }
        
        {(!hasItems || error) ? (
          <div className="flex-grow flex justify-center items-center p-4">
            {isProcessing && !hasItems && <Loader />}
            {!isProcessing && error && (
              <div className="text-center text-red-500">
                <h3 className="font-bold mb-2">Processing Error</h3>
                <p className="text-sm">{error}</p>
              </div>
            )}
            {!isProcessing && !error && !hasItems && (
              <div className="text-center text-slate-500 dark:text-slate-400">
                <h3 className="font-semibold text-lg">Waiting for Order</h3>
                <p className="text-sm">Use the chat to add items to the order.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col">
            {/* Mobile Card View */}
            <div className="md:hidden flex-grow overflow-auto p-2 space-y-2">
              {items.map((item, index) => {
                 const inventoryItem = inventory.find(inv => inv.sku === item.sku);
                 let availableUnits: string[];
                 if (inventoryItem) {
                     const stockUnit = inventoryItem.stockUnit || 'pcs';
                     const conversionUnits = Object.keys(inventoryItem.conversions || {});
                     const allUnits = new Set([stockUnit, ...conversionUnits]);
                     if (item.unit) allUnits.add(item.unit);
                     availableUnits = Array.from(allUnits).filter(Boolean);
                 } else {
                     availableUnits = item.unit ? [item.unit] : ['pcs'];
                 }
                 if (availableUnits.length === 0) availableUnits = ['pcs'];

                 return (
                  <div key={`${item.sku}-${index}`} className="bg-white dark:bg-slate-800 rounded-lg shadow p-3 space-y-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{item.itemName}</p>
                      <p className="text-xs text-slate-400">{item.sku}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="text-xs font-medium text-slate-500">Qty</label>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => onUpdateOrderItem(index, parseInt(e.target.value, 10) || 0, item.unit)}
                          className="w-full text-center p-1 border rounded-md dark:bg-slate-700 dark:border-slate-600 disabled:opacity-70 mt-1"
                          disabled={isOrderConfirmed}
                          min="1"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-500">Unit</label>
                        <select
                           value={item.unit}
                           onChange={(e) => onUpdateOrderItem(index, item.quantity, e.target.value)}
                           className="w-full p-1 border rounded-md dark:bg-slate-700 dark:border-slate-600 disabled:opacity-70 mt-1"
                           disabled={isOrderConfirmed || availableUnits.length <= 1}
                        >
                           {availableUnits.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </div>
                      <div className="text-right">
                         <p className="text-sm text-slate-600 dark:text-slate-300">{formatCurrency(item.unitPrice)}</p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center border-t dark:border-slate-700 pt-2">
                       <button
                         onClick={() => onRemoveOrderItem(index)}
                         className="text-slate-400 hover:text-red-500 disabled:opacity-50"
                         disabled={isOrderConfirmed}
                         aria-label={`Remove ${item.itemName}`}
                       >
                         <TrashIcon className="w-5 h-5" />
                       </button>
                       <p className="font-semibold text-slate-800 dark:text-slate-100">{formatCurrency(item.quantity * item.unitPrice)}</p>
                    </div>
                  </div>
                 )
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block flex-grow overflow-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-100 dark:bg-slate-700 sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">Item Name</th>
                    <th scope="col" className="px-4 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-28">Qty</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-32">Unit</th>
                    <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-32">Unit Price</th>
                    <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-32">Total</th>
                    <th scope="col" className="px-4 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                  {items.map((item, index) => {
                    const inventoryItem = inventory.find(inv => inv.sku === item.sku);
                    let availableUnits: string[];
                    if (inventoryItem) {
                        const stockUnit = inventoryItem.stockUnit || 'pcs';
                        const conversionUnits = Object.keys(inventoryItem.conversions || {});
                        const allUnits = new Set([stockUnit, ...conversionUnits]);
                        if (item.unit) allUnits.add(item.unit);
                        availableUnits = Array.from(allUnits).filter(Boolean);
                    } else {
                        availableUnits = item.unit ? [item.unit] : ['pcs'];
                    }
                    if (availableUnits.length === 0) availableUnits = ['pcs'];

                    return (
                      <tr key={`${item.sku}-${index}`}>
                        <td className="px-6 py-4 whitespace-normal text-sm text-slate-600 dark:text-slate-300">
                          <p className="font-medium text-slate-800 dark:text-slate-100">{item.itemName}</p>
                          <p className="text-xs text-slate-400">{item.sku}</p>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 text-center">
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => onUpdateOrderItem(index, parseInt(e.target.value, 10) || 0, item.unit)}
                            className="w-20 text-center p-1 border rounded-md dark:bg-slate-700 dark:border-slate-600 disabled:opacity-70"
                            disabled={isOrderConfirmed}
                            min="1"
                          />
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                           <select
                              value={item.unit}
                              onChange={(e) => onUpdateOrderItem(index, item.quantity, e.target.value)}
                              className="w-full p-1 border rounded-md dark:bg-slate-700 dark:border-slate-600 disabled:opacity-70"
                              disabled={isOrderConfirmed || availableUnits.length <= 1}
                           >
                              {availableUnits.map(u => <option key={u} value={u}>{u}</option>)}
                           </select>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300 text-right">{formatCurrency(item.unitPrice)}</td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-800 dark:text-slate-200 text-right font-semibold">{formatCurrency(item.quantity * item.unitPrice)}</td>
                        <td className="px-4 py-4 text-center">
                          <button
                            onClick={() => onRemoveOrderItem(index)}
                            className="text-slate-400 hover:text-red-500 disabled:opacity-50"
                            disabled={isOrderConfirmed}
                            aria-label={`Remove ${item.itemName}`}
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex-shrink-0 p-4 bg-slate-100 dark:bg-slate-700/50 border-t border-slate-200 dark:border-slate-700 rounded-b-lg">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                   <button 
                      onClick={clearOrder}
                      className="w-full md:w-auto px-4 py-2 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-300 font-semibold rounded-lg shadow-sm hover:bg-red-200 dark:hover:bg-red-900 transition disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed"
                      disabled={isOrderConfirmed || items.length === 0}
                    >
                        Delete Order
                    </button>
                  <div className="text-right w-full md:w-auto space-y-1 text-sm">
                        <div className="flex justify-between items-center gap-4">
                            <span className="text-slate-600 dark:text-slate-300">Subtotal:</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">{formatCurrency(subTotal)}</span>
                        </div>
                         <div className="flex justify-between items-center gap-4">
                            <span className="text-slate-600 dark:text-slate-300">VAT (5%):</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">{formatCurrency(totalVat)}</span>
                        </div>
                        <div className="flex justify-between items-center gap-4 border-t border-slate-300 dark:border-slate-600 pt-1 mt-1">
                            <span className="text-lg font-bold text-slate-700 dark:text-slate-200 uppercase">Grand Total</span>
                            <span className="text-lg font-bold text-slate-900 dark:text-slate-50">{formatCurrency(grandTotal)}</span>
                        </div>
                  </div>
                </div>
                <div className="flex justify-end mt-4">
                    <button 
                      onClick={onConfirmOrder}
                      className="w-full md:w-auto px-6 py-2 bg-brand-primary text-white font-semibold rounded-lg shadow-md hover:bg-blue-900 transition duration-200 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed"
                      disabled={isProcessing || isOrderConfirmed || items.length === 0}
                    >
                        {isOrderConfirmed ? 'Order Confirmed' : 'Confirm & Bill'}
                    </button>
                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SalesOrder;