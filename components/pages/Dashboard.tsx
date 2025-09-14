import React from 'react';
import { InventoryItem, SavedOrder, User } from '../../types';
import PastOrders from '../PastOrders';
import IncomingOrders from '../IncomingOrders';

interface DashboardPageProps {
    user: User;
    inventory: InventoryItem[];
    savedOrders: SavedOrder[];
    incomingOrders: SavedOrder[];
    setIncomingOrders: React.Dispatch<React.SetStateAction<SavedOrder[]>>;
}

const DashboardPage: React.FC<DashboardPageProps> = ({ user, inventory, savedOrders, incomingOrders, setIncomingOrders }) => {
    const totalSales = savedOrders.reduce((sum, order) => sum + order.grandTotal, 0);
    const totalProfit = savedOrders.reduce((sum, order) => sum + (order.totalProfit || 0), 0);
    const lowStockItems = inventory.filter(item => item.quantity < 10).length;
    
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Dashboard</h1>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
                    <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Sales</h3>
                    <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">{formatCurrency(totalSales)}</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
                    <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Profit</h3>
                    <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">{formatCurrency(totalProfit)}</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
                    <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Orders</h3>
                    <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">{savedOrders.length}</p>
                </div>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
                    <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Low Stock Alerts</h3>
                    <p className={`text-3xl font-bold mt-2 ${lowStockItems > 0 ? 'text-red-500' : 'text-slate-900 dark:text-slate-100'}`}>{lowStockItems}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <IncomingOrders user={user} orders={incomingOrders} setOrders={setIncomingOrders} />
                 <PastOrders user={user} orders={[...savedOrders].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())} title="Recent Orders" />
            </div>
        </div>
    );
};

export default DashboardPage;