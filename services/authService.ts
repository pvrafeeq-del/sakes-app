import { User } from '../types';

const USERS_KEY = 'app_users';
const SESSION_KEY = 'app_session';

const getMockUsers = (): User[] => {
  const users = localStorage.getItem(USERS_KEY);
  if (users) {
    return JSON.parse(users);
  }
  // Initialize with default users if none exist
  const defaultUsers: User[] = [
    { id: 'CUST-ADMN1', email: 'admin@example.com', role: 'admin', phoneNumber: '555-0100', shopAddress: '123 Admin Ave, Suite 100, Biz Town, 12345', tradeLicense: 'ADMIN-TL-98765', trn: '100-200-300' },
    { id: 'CUST-CUST1', email: 'customer@example.com', role: 'customer', phoneNumber: '555-0101', shopAddress: '456 Customer Dr, Unit B, Market City, 67890', tradeLicense: 'CUST-TL-12345', trn: '100-200-400' },
  ];
  localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
  return defaultUsers;
};

export const getAllUsers = (): Promise<User[]> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(getMockUsers());
        }, 300); // Simulate network delay
    });
};

export const signup = (userData: Partial<User> & { email: string }): Promise<User> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const users = getMockUsers();
            if (users.find(u => u.email === userData.email)) {
                return reject(new Error("An account with this email already exists."));
            }
            const newUser: User = {
                id: `CUST-${Date.now().toString().slice(-6)}`,
                email: userData.email,
                role: 'customer',
                tradeLicense: userData.tradeLicense,
                trn: userData.trn,
                phoneNumber: userData.phoneNumber,
                shopAddress: userData.shopAddress,
            };
            const updatedUsers = [...users, newUser];
            localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
            
            localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
            resolve(newUser);
        }, 500);
    });
};

export const login = (email: string, password_unused: string): Promise<User> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const users = getMockUsers();
      const user = users.find(u => u.email === email);
      if (user) {
        // In a real app, you'd verify the password.
        // Here, we just check if the user exists.
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        resolve(user);
      } else {
        reject(new Error("Invalid email or password."));
      }
    }, 500);
  });
};

export const loginWithProvider = (email: string): Promise<User> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const users = getMockUsers();
            let user = users.find(u => u.email === email);
            if (!user) {
                user = { id: `CUST-${Date.now().toString().slice(-6)}`, email, role: 'customer' };
                const updatedUsers = [...users, user];
                localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
            }
            localStorage.setItem(SESSION_KEY, JSON.stringify(user));
            resolve(user);
        }, 200);
    });
};

export const logout = () => {
  localStorage.removeItem(SESSION_KEY);
};

export const getCurrentUser = (): User | null => {
  const session = localStorage.getItem(SESSION_KEY);
  return session ? JSON.parse(session) : null;
};