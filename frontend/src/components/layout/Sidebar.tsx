/**
 * Sidebar navigation — icon + label, collapsible on mobile.
 */

import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  History,
  BarChart3,
  FileText,
  Menu,
  X,
  TrendingUp,
  LogOut,
  WatchIcon,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../store/AuthContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', shortcut: 'D' },
  { to: '/watchlist', icon: WatchIcon, label: 'Watchlist', shortcut: 'W' },
  { to: '/add-trade', icon: PlusCircle, label: 'Add Trade', shortcut: 'N' },
  { to: '/history', icon: History, label: 'History', shortcut: 'H' },
  { to: '/ticker-pnl', icon: TrendingUp, label: 'Ticker P&L', shortcut: 'T' },
  { to: '/reports', icon: FileText, label: 'Reports', shortcut: 'R' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { logout, email } = useAuth();

  return (
    <>
      {/* Mobile toggle button */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-surface p-2 rounded-lg border border-border"
        onClick={() => setCollapsed(!collapsed)}
        aria-label="Toggle menu"
      >
        {collapsed ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 h-full bg-surface border-r border-border z-40 transition-all duration-300 flex flex-col',
          'md:relative md:translate-x-0',
          collapsed ? 'translate-x-0 w-64' : '-translate-x-full w-64 md:w-64 md:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <BarChart3 className="text-blue" size={28} />
            <span className="text-lg font-bold text-text-primary">TradeTracker</span>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setCollapsed(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue/10 text-blue'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                )
              }
            >
              <item.icon size={20} />
              <span>{item.label}</span>
              <kbd className="ml-auto text-xs text-text-muted bg-background px-1.5 py-0.5 rounded hidden md:inline-block">
                {item.shortcut}
              </kbd>
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-4 py-2">
            <div className="w-8 h-8 rounded-full bg-blue/20 flex items-center justify-center text-blue text-sm font-bold">
              {email?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text-primary truncate">{email || 'User'}</p>
            </div>
            <button
              onClick={logout}
              className="text-text-muted hover:text-red transition-colors"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {collapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setCollapsed(false)}
        />
      )}
    </>
  );
}
