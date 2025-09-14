import React, { useMemo } from 'react';
import { User, SavedOrder, Page } from '../../types';
import { ShoppingCartIcon } from '../icons/ShoppingCartIcon';
import { HistoryIcon } from '../icons/HistoryIcon';

interface CustomerDashboardPageProps {
    user: User;
    savedOrders: SavedOrder[];
    setActivePage: (page: Page) => void;
}

const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({ user, savedOrders, setActivePage }) => {
    
    const pendingOrders = useMemo(() => {
        return savedOrders
            .filter(order => order.customerEmail === user.email && order.status === 'unpaid')
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [savedOrders, user.email]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Welcome, {user.email}!</h1>
                <p className="text-slate-600 dark:text-slate-400 mt-1">Here are some quick actions to get you started.</p>
            </div>
            
            {/* Quick Action Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div 
                    onClick={() => setActivePage('point-of-sale')}
                    className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg hover:shadow-xl hover:ring-2 hover:ring-brand-secondary transition-all duration-200 cursor-pointer text-center"
                >
                    <ShoppingCartIcon className="w-12 h-12 mx-auto text-brand-primary" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-4">New Order</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Start creating a new sales order.</p>
                </div>
                <div 
                    onClick={() => setActivePage('my-orders')}
                    className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg hover:shadow-xl hover:ring-2 hover:ring-brand-secondary transition-all duration-200 cursor-pointer text-center"
                >
                    <HistoryIcon className="w-12 h-12 mx-auto text-brand-primary" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-4">My Orders</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">View your complete order history.</p>
                </div>
            </div>

            {/* Pending Orders */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Your Pending Orders</h2>
                <div className="overflow-x-auto max-h-96">
                    {pendingOrders.length > 0 ? (
                        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                             <thead className="bg-slate-100 dark:bg-slate-700 sticky top-0">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Order ID</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Date</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-300 uppercase">Total</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                                {pendingOrders.map(order => (
                                    <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                        <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">{order.id}</td>
                                        <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{order.timestamp}</td>
                                        <td className="px-4 py-4 text-sm text-right font-semibold">{formatCurrency(order.grandTotal)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                            <p>You have no pending orders. Well done!</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CustomerDashboardPage;