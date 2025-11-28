
import { AdminUser } from '../types';

const USERS_KEY = 'luxe_users_db';
const SESSION_KEY = 'luxe_active_session';

export const initAuth = () => {
  const users = getUsers();
  // Ensure Super Admin always exists
  if (!users.find(u => u.role === 'super_admin')) {
    const superAdmin: AdminUser = {
      id: 'super-admin-001',
      username: 'admin',
      password: 'admin', 
      role: 'super_admin'
    };
    // If admin username exists but not super_admin role (edge case), we overwrite or append
    // Just overwrite/prepend to be safe
    const filtered = users.filter(u => u.username !== 'admin');
    localStorage.setItem(USERS_KEY, JSON.stringify([superAdmin, ...filtered]));
  }
};

export const getUsers = (): AdminUser[] => {
  try {
    const stored = localStorage.getItem(USERS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

export const login = (username: string, password: string): boolean => {
  const users = getUsers();
  const user = users.find(u => u.username === username && u.password === password);
  if (user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return true;
  }
  return false;
};

export const logout = () => {
  sessionStorage.removeItem(SESSION_KEY);
};

export const getCurrentUser = (): AdminUser | null => {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const addUser = (username: string, password: string): { success: boolean; message: string } => {
  const users = getUsers();
  if (users.find(u => u.username === username)) {
    return { success: false, message: 'Username already exists' };
  }
  
  const newUser: AdminUser = {
    id: Date.now().toString(),
    username,
    password,
    role: 'admin'
  };
  
  localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
  return { success: true, message: 'Admin added successfully' };
};

export const deleteUser = (id: string): void => {
  const users = getUsers();
  const userToDelete = users.find(u => u.id === id);
  if (userToDelete?.role === 'super_admin') {
    throw new Error("Cannot delete super admin");
  }
  
  const updated = users.filter(u => u.id !== id);
  localStorage.setItem(USERS_KEY, JSON.stringify(updated));
};

export const changePassword = (userId: string, newPass: string): void => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === userId);
  
  if (index !== -1) {
    users[index].password = newPass;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    
    // Update active session if it matches the user being updated
    const current = getCurrentUser();
    if (current && current.id === userId) {
        current.password = newPass;
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(current));
    }
  } else {
    throw new Error("User not found");
  }
};
