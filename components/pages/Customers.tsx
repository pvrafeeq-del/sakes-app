import React, { useState, useEffect, useMemo } from 'react';
import { getAllUsers } from '../../services/authService';
import { User, SavedOrder } from '../../types';
import Loader from '../Loader';
import { PrintIcon } from '../icons/PrintIcon';
import { XIcon } from '../icons/XIcon';

// --- Modal Component defined within the same file ---
interface CustomerStatementModalProps {
    isOpen: boolean;
    onClose: () => void;
    customer: User | null;
    orders: SavedOrder[];
}

const CustomerStatementModal: React.FC<CustomerStatementModalProps> = ({ isOpen, onClose, customer, orders }) => {

    const customerStatement = useMemo(() => {
        if (!customer) return null;

        const customerOrders = orders.filter(order => order.customerEmail === customer.email);
        const totalSpent = customerOrders.reduce((sum, order) => sum + order.grandTotal, 0);
        const totalUnpaid = customerOrders
            .filter(order => order.status === 'unpaid')
            .reduce((sum, order) => sum + order.grandTotal, 0);

        return {
            orders: customerOrders.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
            totalSpent,
            totalUnpaid,
            totalOrders: customerOrders.length,
        };
    }, [customer, orders]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
    };

    if (!isOpen || !customer || !customerStatement) {
        return null;
    }

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4 no-print" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-4xl max-h-[90vh] flex flex-col printable-area" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-6 flex-shrink-0">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Customer Statement</h2>
                        <p className="text-slate-600 dark:text-slate-400 font-mono">{customer.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={() => window.print()} className="no-print flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition">
                            <PrintIcon className="w-4 h-4" />
                            Print
                        </button>
                        <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 no-print">
                            <XIcon className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                        </button>
                    </div>
                </div>
                
                <div className="overflow-y-auto pr-2 -mr-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="bg-slate-100 dark:bg-slate-700/50 p-4 rounded-lg">
                            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Spent</h4>
                            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{formatCurrency(customerStatement.totalSpent)}</p>
                        </div>
                        <div className="bg-slate-100 dark:bg-slate-700/50 p-4 rounded-lg">
                            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Outstanding Balance</h4>
                            <p className={`text-2xl font-bold mt-1 ${customerStatement.totalUnpaid > 0 ? 'text-red-500' : 'text-slate-900 dark:text-slate-100'}`}>{formatCurrency(customerStatement.totalUnpaid)}</p>
                        </div>
                        <div className="bg-slate-100 dark:bg-slate-700/50 p-4 rounded-lg">
                            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Orders</h4>
                            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{customerStatement.totalOrders}</p>
                        </div>
                    </div>

                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">Customer Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm bg-slate-100 dark:bg-slate-700/50 p-4 rounded-lg">
                        <div>
                            <span className="font-semibold text-slate-500 dark:text-slate-400">Phone Number:</span>
                            <p className="text-slate-800 dark:text-slate-200">{customer.phoneNumber || 'N/A'}</p>
                        </div>
                        <div>
                            <span className="font-semibold text-slate-500 dark:text-slate-400">TRN:</span>
                            <p className="text-slate-800 dark:text-slate-200">{customer.trn || 'N/A'}</p>
                        </div>
                        <div className="md:col-span-2">
                            <span className="font-semibold text-slate-500 dark:text-slate-400">Trade License:</span>
                            <p className="text-slate-800 dark:text-slate-200">{customer.tradeLicense || 'N/A'}</p>
                        </div>
                        <div className="md:col-span-2">
                            <span className="font-semibold text-slate-500 dark:text-slate-400">Shop Address:</span>
                            <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{customer.shopAddress || 'N/A'}</p>
                        </div>
                    </div>

                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2 mt-6">Order History</h3>
                    <div className="overflow-x-auto">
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
                                {customerStatement.orders.length > 0 ? customerStatement.orders.map(order => (
                                    <tr key={order.id}>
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
                                        <td colSpan={4} className="text-center py-8 text-slate-500 dark:text-slate-400">This customer has no orders.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- Main Page Component ---
interface CustomersPageProps {
  savedOrders: SavedOrder[];
}

const CustomersPage: React.FC<CustomersPageProps> = ({ savedOrders }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<User | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true);
      try {
        const userList = await getAllUsers();
        setUsers(userList);
      } catch (error) {
        console.error("Failed to fetch users:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUsers();
  }, []);

  if (isLoading) {
    return (
        <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg flex justify-center items-center h-64">
            <Loader />
        </div>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4 px-2">
            Customers
        </h2>
        <div className="overflow-y-auto max-h-[calc(100vh-200px)] space-y-1">
          {users.map((user) => (
            <div
              key={user.email}
              onClick={() => setSelectedCustomer(user)}
              className="p-3 rounded-lg cursor-pointer transition-colors hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <div className="flex justify-between items-center">
                <p className="font-medium text-sm text-slate-800 dark:text-slate-100">{user.email}</p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{user.id}</p>
              </div>
              <p className="text-xs capitalize text-slate-500 dark:text-slate-400">{user.role}</p>
            </div>
          ))}
        </div>
      </div>

      <CustomerStatementModal
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        customer={selectedCustomer}
        orders={savedOrders}
      />
    </>
  );
};

export default CustomersPage;