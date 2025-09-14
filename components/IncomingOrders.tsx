import React, { useState, useEffect } from 'react';
import { SavedOrder, User } from '../types';
import OrderDetailsModal from './OrderDetailsModal';
import { BellIcon } from './icons/BellIcon';
import { BellSolidIcon } from './icons/BellSolidIcon';

interface IncomingOrdersProps {
    orders: SavedOrder[];
    setOrders: React.Dispatch<React.SetStateAction<SavedOrder[]>>;
    user: User;
}

const IncomingOrders: React.FC<IncomingOrdersProps> = ({ orders, setOrders, user }) => {
    const [selectedOrder, setSelectedOrder] = useState<SavedOrder | null>(null);
    const [reminders, setReminders] = useState<string[]>(() => {
        const saved = localStorage.getItem('incomingOrderReminders');
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        localStorage.setItem('incomingOrderReminders', JSON.stringify(reminders));
    }, [reminders]);

    const handleAcknowledge = (orderId: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent row click from opening modal
        setOrders(prevOrders => prevOrders.filter(order => order.id !== orderId));
        // Also remove from reminders if it exists
        setReminders(prev => prev.filter(id => id !== orderId));
    };
    
    const handleToggleReminder = (orderId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setReminders(prev => 
            prev.includes(orderId) 
                ? prev.filter(id => id !== orderId) 
                : [...prev, orderId]
        );
    };

    return (
        <>
            <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Incoming Orders</h2>
                    {orders.length > 0 && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-sm font-bold text-white">
                            {orders.length}
                        </span>
                    )}
                </div>
                <div className="overflow-x-auto max-h-96">
                    {orders.length > 0 ? (
                        <div className="space-y-3">
                            {orders.map(order => {
                                const isReminderSet = reminders.includes(order.id);
                                return (
                                <div 
                                    key={order.id} 
                                    onClick={() => setSelectedOrder(order)} 
                                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                                        isReminderSet 
                                        ? 'bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-900' 
                                        : 'bg-slate-100 dark:bg-slate-700/50 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{order.id}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{order.timestamp}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={(e) => handleToggleReminder(order.id, e)}
                                                className={`p-1.5 rounded-full ${isReminderSet ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'} hover:bg-slate-300/50 dark:hover:bg-slate-600/50`}
                                                title={isReminderSet ? "Clear Reminder" : "Set Reminder"}
                                            >
                                                {isReminderSet ? <BellSolidIcon className="w-5 h-5" /> : <BellIcon className="w-5 h-5" />}
                                            </button>
                                            <button 
                                                onClick={(e) => handleAcknowledge(order.id, e)}
                                                className="px-3 py-1 bg-brand-primary text-white text-xs font-semibold rounded-full hover:bg-blue-900 transition-colors"
                                            >
                                                Acknowledge
                                            </button>
                                        </div>
                                    </div>
                                     <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-600">
                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{order.customerDetails.email}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{order.customerDetails.phoneNumber || 'No phone number'}</p>
                                    </div>
                                </div>
                            )})}
                        </div>
                    ) : (
                        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                            <p>No new incoming orders.</p>
                        </div>
                    )}
                </div>
            </div>
            <OrderDetailsModal user={user} order={selectedOrder} onClose={() => setSelectedOrder(null)} />
        </>
    );
};

export default IncomingOrders;