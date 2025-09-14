import React, { useState } from 'react';
import { SavedOrder, User } from '../types';
import OrderDetailsModal from './OrderDetailsModal';
import { HistoryIcon } from './icons/HistoryIcon';

interface PastOrdersProps {
  orders: SavedOrder[];
  user: User;
  title?: string;
}

const PastOrders: React.FC<PastOrdersProps> = ({ orders, user, title = "Order History" }) => {
  const [selectedOrder, setSelectedOrder] = useState<SavedOrder | null>(null);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
          <HistoryIcon className="w-6 h-6" />
          {title}
        </h2>
        <div className="overflow-x-auto max-h-96">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
            <thead className="bg-slate-100 dark:bg-slate-700 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Order ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Total</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
              {orders.length > 0 ? orders.map(order => (
                <tr key={order.id} onClick={() => setSelectedOrder(order)} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer">
                  <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">{order.id}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{order.timestamp}</td>
                  <td className="px-4 py-4 text-sm text-right font-semibold">{formatCurrency(order.grandTotal)}</td>
                  <td className="px-4 py-4 text-center">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${order.status === 'paid' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-slate-500 dark:text-slate-400">No orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <OrderDetailsModal user={user} order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </>
  );
};

export default PastOrders;