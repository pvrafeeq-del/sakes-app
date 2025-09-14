import React from 'react';
import { SavedOrder, User } from '../types';
import { XIcon } from './icons/XIcon';
import { PrintIcon } from './icons/PrintIcon';
import { CreditCardIcon } from './icons/CreditCardIcon';

interface OrderDetailsModalProps {
    order: SavedOrder | null;
    user: User; // User is now required to check role
    onClose: () => void;
}

const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({ order, user, onClose }) => {
    if (!order) return null;

    const handlePrint = () => {
        window.print();
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    };

    const isAdmin = user.role === 'admin';

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] flex flex-col printable-area" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4 flex-shrink-0">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Order Details</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">ID: {order.id}</p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 no-print">
                        <XIcon className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                    </button>
                </div>

                <div className="overflow-y-auto pr-2 -mr-2">
                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                        <div>
                            <p className="font-semibold text-slate-600 dark:text-slate-300">Date:</p>
                            <p>{order.timestamp}</p>
                        </div>
                         <div>
                            <p className="font-semibold text-slate-600 dark:text-slate-300">Status:</p>
                             <span className={`px-2 py-1 text-xs font-semibold rounded-full ${order.status === 'paid' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                                {order.status}
                            </span>
                        </div>
                    </div>
                    
                    {order.customerDetails && (
                        <div className="mb-4">
                             <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2 border-t pt-4 dark:border-slate-700">Customer Details</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                                <div>
                                    <span className="font-semibold text-slate-500 dark:text-slate-400">Email:</span>
                                    <p className="text-slate-800 dark:text-slate-200">{order.customerDetails.email}</p>
                                </div>
                                 <div>
                                    <span className="font-semibold text-slate-500 dark:text-slate-400">Phone:</span>
                                    <p className="text-slate-800 dark:text-slate-200">{order.customerDetails.phoneNumber || 'N/A'}</p>
                                </div>
                                <div className="md:col-span-2">
                                    <span className="font-semibold text-slate-500 dark:text-slate-400">Shop Address:</span>
                                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{order.customerDetails.shopAddress || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2 border-t pt-4 dark:border-slate-700">Order Items</h3>
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                        <thead className="bg-slate-100 dark:bg-slate-700">
                            <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Item</th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Qty</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Unit</th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Unit Price</th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Total</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                            {order.items.map((item, index) => (
                                <tr key={`${item.sku}-${index}`}>
                                    <td className="px-4 py-3 text-sm">{item.itemName}</td>
                                    <td className="px-4 py-3 text-sm text-right">{item.quantity}</td>
                                    <td className="px-4 py-3 text-sm text-left">{item.unit}</td>
                                    <td className="px-4 py-3 text-sm text-right">{formatCurrency(item.unitPrice)}</td>
                                    <td className="px-4 py-3 text-sm text-right font-semibold">{formatCurrency(item.quantity * item.unitPrice)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-slate-100 dark:bg-slate-700">
                            <tr>
                                <td colSpan={4} className="px-4 py-2 text-right font-medium text-slate-600 dark:text-slate-300">Subtotal</td>
                                <td className="px-4 py-2 text-right font-medium text-slate-800 dark:text-slate-200">{formatCurrency(order.subTotal)}</td>
                            </tr>
                            {isAdmin && (
                                <>
                                    <tr>
                                        <td colSpan={4} className="px-4 py-2 text-right font-medium text-slate-600 dark:text-slate-300">Total Cost</td>
                                        <td className="px-4 py-2 text-right font-medium text-slate-800 dark:text-slate-200">({formatCurrency(order.totalCost)})</td>
                                    </tr>
                                    <tr>
                                        <td colSpan={4} className="px-4 py-2 text-right font-medium text-slate-600 dark:text-slate-300">Total Profit</td>
                                        <td className="px-4 py-2 text-right font-medium text-green-600 dark:text-green-400">{formatCurrency(order.totalProfit)}</td>
                                    </tr>
                                </>
                            )}
                            <tr>
                                <td colSpan={4} className="px-4 py-2 text-right font-medium text-slate-600 dark:text-slate-300">VAT (5%)</td>
                                <td className="px-4 py-2 text-right font-medium text-slate-800 dark:text-slate-200">{formatCurrency(order.totalVat)}</td>
                            </tr>
                            <tr className="border-t-2 border-slate-300 dark:border-slate-600">
                                <td colSpan={4} className="px-4 py-3 text-right font-bold text-slate-800 dark:text-slate-100">Grand Total</td>
                                <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-50">{formatCurrency(order.grandTotal)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex-shrink-0 no-print">
                     {order.status === 'unpaid' && (
                        <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition">
                            <CreditCardIcon className="w-5 h-5" />
                            Mark as Paid
                        </button>
                    )}
                    <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-slate-200 dark:bg-slate-600 text-sm font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 transition">
                        <PrintIcon className="w-5 h-5" />
                        Print
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OrderDetailsModal;