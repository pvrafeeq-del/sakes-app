import React, { useMemo } from 'react';
import { User, SavedOrder } from '../../types';
import PastOrders from '../PastOrders';

interface MyOrdersPageProps {
    user: User;
    savedOrders: SavedOrder[];
}

const MyOrdersPage: React.FC<MyOrdersPageProps> = ({ user, savedOrders }) => {
    
    const myOrders = useMemo(() => {
        return savedOrders
            .filter(order => order.customerEmail === user.email)
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [savedOrders, user.email]);

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">My Orders</h1>
            <PastOrders user={user} orders={myOrders} title="Your complete order history" />
        </div>
    );
};

export default MyOrdersPage;