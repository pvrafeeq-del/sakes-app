import React from 'react';
import { LogoutIcon } from './icons/LogoutIcon';
import { User } from '../types';

interface HeaderProps {
  user: User;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  return (
    <header className="bg-white dark:bg-slate-800 shadow-md p-4 flex justify-between items-center sticky top-0 z-20 flex-shrink-0">
      <div className="flex items-center gap-3">
        <svg
          className="w-8 h-8 text-white bg-brand-primary p-1.5 rounded-full"
          xmlns="http://www.w.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.47 2.118v-.092c0-.537.436-1.02.968-1.226 1.489-.612 2.703-1.532 3.582-2.618.524-.69 1.186-1.636 1.186-2.565 0-.928-.662-1.875-1.186-2.565-.88-1.086-2.094-2.006-3.582-2.618A.968.968 0 0 1 2.25 8.172v-.092a2.25 2.25 0 0 1 2.47-2.118 3 3 0 0 0 5.78 1.128 2.25 2.25 0 0 1 4.94 0 3 3 0 0 0 5.78-1.128 2.25 2.25 0 0 1 2.47-2.118v.092c0 .537-.436 1.02-.968 1.226-1.489.612-2.703 1.532-3.582 2.618-.524-.69-1.186 1.636-1.186-2.565 0-.928.662-1.875 1.186-2.565.88-1.086 2.094-2.006 3.582-2.618a.968.968 0 0 1 .968-1.226v.092a2.25 2.25 0 0 1-2.47 2.118 3 3 0 0 0-5.78-1.128 2.25 2.25 0 0 1-4.94 0Z"
          />
        </svg>

        <h1 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-100">
          AI Sales Assistant
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{user.email}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user.role}</p>
        </div>
        <button
            onClick={onLogout}
            className="flex items-center gap-2 px-3 py-2 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 font-semibold rounded-lg hover:bg-red-200 dark:hover:bg-red-900 transition-colors"
            title="Logout"
        >
            <LogoutIcon className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export default Header;
