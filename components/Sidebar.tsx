import React from 'react';
import { Page } from '../types';
import { DashboardIcon } from './icons/DashboardIcon';
import { InventoryIcon } from './icons/InventoryIcon';
import { PurchaseIcon } from './icons/PurchaseIcon';
import { HistoryIcon } from './icons/HistoryIcon';
import { CustomerIcon } from './icons/CustomerIcon';
import { ShoppingCartIcon } from './icons/ShoppingCartIcon';
import { VendorIcon } from './icons/VendorIcon';

interface SidebarProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
  userRole: 'admin' | 'customer';
  incomingOrderCount: number;
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  page: Page;
  activePage: Page;
  onClick: (page: Page) => void;
  notificationCount?: number;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, page, activePage, onClick, notificationCount = 0 }) => {
  const isActive = activePage === page;
  return (
    <button
      onClick={() => onClick(page)}
      className={`flex flex-col items-center justify-center flex-grow p-1 text-xs font-medium transition-colors duration-200 h-full relative ${
        isActive
          ? 'bg-brand-primary text-white'
          : 'text-slate-300 hover:bg-slate-700 hover:text-white'
      }`}
    >
      <span className="relative">
        {icon}
        {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                {notificationCount}
            </span>
        )}
      </span>
      <span className="mt-1">{label}</span>
    </button>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage, userRole, incomingOrderCount }) => {
  const navItems = [
    { icon: <DashboardIcon className="w-5 h-5" />, label: 'Dashboard', page: 'dashboard' as Page, notificationKey: 'incoming', adminOnly: true },
    { icon: <DashboardIcon className="w-5 h-5" />, label: 'Home', page: 'customer-dashboard' as Page, customerOnly: true },
    { icon: <ShoppingCartIcon className="w-5 h-5" />, label: 'New Order', page: 'point-of-sale' as Page, customerOnly: true },
    { icon: <HistoryIcon className="w-5 h-5" />, label: 'My Orders', page: 'my-orders' as Page, customerOnly: true },
    { icon: <InventoryIcon className="w-5 h-5" />, label: 'Inventory', page: 'inventory' as Page, adminOnly: true },
    { icon: <PurchaseIcon className="w-5 h-5" />, label: 'Purchases', page: 'purchases' as Page, adminOnly: true },
    { icon: <VendorIcon className="w-5 h-5" />, label: 'Vendors', page: 'vendors' as Page, adminOnly: true },
    { icon: <CustomerIcon className="w-5 h-5" />, label: 'Customers', page: 'customers' as Page, adminOnly: true },
  ];

  return (
    <aside className="bg-slate-800 text-white w-full flex-shrink-0 shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.1)] z-20">
      <nav className="flex justify-around items-stretch h-16">
        {navItems.map((item: any) => {
            if (item.adminOnly && userRole !== 'admin') {
                return null;
            }
            if (item.customerOnly && userRole !== 'customer') {
                return null;
            }
            
            const notificationCount = (item.notificationKey === 'incoming' && userRole === 'admin') ? incomingOrderCount : 0;

            return (
                <NavItem
                    key={item.page}
                    icon={item.icon}
                    label={item.label}
                    page={item.page}
                    activePage={activePage}
                    onClick={setActivePage}
                    notificationCount={notificationCount}
                />
            );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;