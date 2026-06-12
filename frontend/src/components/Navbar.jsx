import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, LogOut, LayoutDashboard, Calendar, UtensilsCrossed, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ThemeToggle from './ThemeToggle';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartItems } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 font-bold text-xl text-amber-500 dark:text-amber-400">
              <span className="text-2xl">🍳</span>
              <span>SmartDine</span>
            </Link>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-4">
              <Link
                to="/restaurants"
                className="text-slate-600 hover:text-amber-500 dark:text-slate-300 dark:hover:text-amber-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Restaurants
              </Link>
              {user && user.role === 'customer' && (
                <Link
                  to="/bookings"
                  className="text-slate-600 hover:text-amber-500 dark:text-slate-300 dark:hover:text-amber-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  My Bookings
                </Link>
              )}
            </div>
          </div>

          {/* Right Hand Actions */}
          <div className="flex items-center gap-4">
            <ThemeToggle />

            {user && (
              <>
                <NotificationBell />

                {/* Pre-order Cart */}
                {user.role === 'customer' && (
                  <Link
                    to="/cart"
                    className="relative p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors"
                  >
                    <ShoppingCart size={20} />
                    {cartItems.length > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                        {cartItems.reduce((acc, curr) => acc + curr.quantity, 0)}
                      </span>
                    )}
                  </Link>
                )}

                {/* Owner/Admin Dashboard Link */}
                {user.role === 'owner' && (
                  <Link
                    to="/owner/dashboard"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-md transition-all"
                  >
                    <LayoutDashboard size={14} />
                    <span>Owner Panel</span>
                  </Link>
                )}

                {user.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md transition-all"
                  >
                    <LayoutDashboard size={14} />
                    <span>Admin Panel</span>
                  </Link>
                )}

                {/* User Dropdown / Profile */}
                <div className="flex items-center gap-2">
                  <Link
                    to="/profile"
                    className="flex items-center gap-1.5 p-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm transition-colors"
                  >
                    <User size={16} />
                    <span className="hidden sm:inline font-medium text-xs max-w-[80px] truncate">{user.name}</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-full text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Log Out"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              </>
            )}

            {!user && (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-slate-700 dark:text-slate-300 hover:text-amber-500 dark:hover:text-amber-400 text-sm font-medium px-3 py-2"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium shadow-sm transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
