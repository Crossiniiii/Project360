import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useNotificationStore } from '@/shared/store/notificationStore';
import { cn } from '@/shared/utils/formatters';

export interface NavItem {
    path: string;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
}

export interface NavGroup {
    header?: string;
    items: NavItem[];
}

interface SidebarProps {
    groups: NavGroup[];
    title?: string;
    accentColor?: string;
}

export function Sidebar({ groups }: SidebarProps) {
    const [collapsed, setCollapsed] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();
    const { unreadCount } = useNotificationStore();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <aside
            className={cn(
                'flex flex-col h-full bg-white border-r border-surface-200 transition-all duration-300 shrink-0 z-50',
                collapsed ? 'w-20' : 'w-72'
            )}
        >
            {/* Sidebar Top Spacing (minimized) */}
            <div className="h-0 px-6" />

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-4 space-y-10 custom-scrollbar">
                {groups.map((group, gIdx) => (
                    <div key={gIdx} className="space-y-1.5 ">
                        {!collapsed && group.header && (
                            <h3 className="px-5 text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] mb-4 italic">
                                {group.header}
                            </h3>
                        )}
                        <div className="space-y-1">
                            {group.items.map(({ path, label, icon: Icon }) => {
                                const isActive = location.pathname === path || location.pathname.startsWith(path + '/');
                                return (
                                    <Link
                                        key={path}
                                        to={path}
                                        title={collapsed ? label : undefined}
                                        className={cn(
                                            'flex items-center gap-3.5 px-5 py-2.5 text-[13px] font-bold transition-all duration-200 group relative rounded-xl italic tracking-tight',
                                            isActive
                                                ? 'bg-primary-50 text-primary-700 shadow-sm'
                                                : 'text-surface-500 hover:text-surface-900 hover:bg-surface-50'
                                        )}
                                    >
                                        <Icon
                                            size={18}
                                            className={cn(
                                                'shrink-0 transition-colors',
                                                isActive ? 'text-primary-600' : 'text-surface-400 group-hover:text-surface-600'
                                            )}
                                        />
                                        {!collapsed && <span className="truncate">{label}</span>}
                                        {!collapsed && label === 'Notifications' && unreadCount > 0 && (
                                            <span className="ml-auto bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-4 text-center shadow-lg shadow-red-500/20">
                                                {unreadCount > 99 ? '99+' : unreadCount}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {/* User Profile Section */}
            <div className="p-4 border-t border-surface-100 bg-surface-50/30">
                {!collapsed && user && (
                    <div className="flex items-center gap-3 p-3 hover:bg-white hover:shadow-sm border border-transparent hover:border-surface-100 rounded-2xl cursor-pointer transition-all group mb-4">
                        <div className="w-10 h-10 rounded-full bg-primary-100 border border-primary-200 flex items-center justify-center shrink-0 shadow-inner">
                            <span className="text-xs font-black text-primary-700 uppercase italic">{user.full_name.charAt(0)}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-black text-surface-900 truncate uppercase italic leading-none mb-1">{user.full_name}</p>
                            <p className="text-[10px] font-bold text-surface-400 truncate uppercase italic tracking-wider">{user.role}</p>
                        </div>
                        <ChevronRight size={14} className="text-surface-300 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                )}

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-surface-200 text-surface-400 hover:text-surface-900 hover:border-surface-300 transition-all shadow-sm"
                    >
                        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>
                    {!collapsed && (
                        <button
                            onClick={handleLogout}
                            className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl text-xs font-black uppercase tracking-widest italic transition-all bg-white border border-surface-200 text-surface-600 hover:bg-red-50 hover:text-red-600 hover:border-red-100 shadow-sm active:scale-95"
                        >
                            <LogOut size={16} />
                            <span>Sign out</span>
                        </button>
                    )}
                </div>
            </div>
        </aside>
    );
}
