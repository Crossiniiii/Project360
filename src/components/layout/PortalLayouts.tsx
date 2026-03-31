import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from '@/components/common/Sidebar';
import { Chatbot } from '@/components/common/Chatbot';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import {
    Users, UserCog, Settings, Shield, BarChart3,
    Monitor, BookOpen, Boxes, User, Bell, Search, X,
    Activity, Clock, Trash2, FolderKanban, LayoutDashboard, Building2
} from 'lucide-react';
import { timeAgo, formatDateTime, cn } from '@/utils/formatters';
import { Notification } from '@/types';

// ─── COMPONENT: NOTIFICATION MODAL ───────────────────────────────
function NotificationModal({ notification, onClose }: { notification: Notification; onClose: () => void }) {
    const { markRead } = useNotificationStore();

    useEffect(() => {
        if (!notification.is_read) markRead(notification.id);
    }, [notification.id]);

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-surface-900/40 backdrop-blur-md"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-lg bg-white rounded-2xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] overflow-hidden"
            >
                {/* Header */}
                <div className="px-6 py-4 border-b border-surface-100 flex items-center justify-between bg-surface-50">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600">
                            <Bell size={16} />
                        </div>
                        <h3 className="font-bold text-surface-900 text-sm italic">Notification Details</h3>
                    </div>
                    <button onClick={onClose} className="p-1 text-surface-400 hover:text-surface-600 hover:bg-surface-100 rounded-sm transition-all">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8">
                    <div className="flex items-center gap-2 mb-6">
                        <span className="px-2 py-0.5 bg-primary-50 text-primary-600 text-[10px] font-bold uppercase tracking-wider rounded-sm border border-primary-100 italic">
                            {notification.type.replace(/_/g, ' ')} {/* Changed from notification_type to type */}
                        </span>
                        <span className="text-[10px] text-surface-400 font-medium flex items-center gap-1 italic">
                            <Clock size={10} /> {formatDateTime(notification.created_at)}
                        </span>
                    </div>

                    <h2 className="text-xl font-bold text-surface-900 leading-tight mb-4 italic">
                        {notification.title}
                    </h2>

                    <div className="p-6 bg-surface-50 border border-surface-100 rounded-xl">
                        <p className="text-surface-600 leading-relaxed italic">
                            {notification.message}
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-surface-50 border-t border-surface-100 flex justify-end">
                    <button
                        onClick={onClose}
                        className="premium-btn px-6 py-2 text-xs font-bold uppercase tracking-widest shadow-sm"
                    >
                        Close Details
                    </button>
                </div>
            </motion.div>
        </div>,
        document.body
    );
}

// ─── COMPONENT: GLOBAL HEADER ────────────────────────────────────
function GlobalHeader() {
    const { user } = useAuthStore();
    const { notifications, markAllRead, deleteNotification } = useNotificationStore();
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [selectedNotif, setSelectedNotif] = useState<Notification | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const unreadCount = notifications.filter(n => !n.is_read).length;

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsNotifOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <>
            <header className="h-12 bg-primary-500 text-white flex items-center px-4 shrink-0 z-[60] shadow-sm">
                <div className="flex items-center gap-2.5 w-64 shrink-0 bg-white h-full -ml-4 px-4 border-r border-surface-200">
                    <img src="/contactpoint-logo.png" alt="Logo" className="w-[28px] h-[28px] object-contain" />
                    <span className="text-sm font-bold tracking-tight uppercase whitespace-nowrap italic text-surface-900">RECRUITMENT360</span>
                </div>

                <div className="flex-1 flex justify-center px-8 text-white font-medium">
                    <div className="relative w-full max-w-xl group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 group-focus-within:text-white transition-colors" size={14} />
                        <input
                            type="text"
                            placeholder="Search protocol assets..."
                            className="w-full bg-white/10 border border-white/20 text-white text-[10px] placeholder:text-white/40 py-1.5 pl-10 pr-4 rounded-sm focus:bg-white/20 focus:border-white/40 transition-all outline-none italic uppercase tracking-widest font-black"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setIsNotifOpen(!isNotifOpen)}
                            className={cn(
                                "p-2 hover:bg-white/10 rounded-sm transition-all relative group",
                                isNotifOpen && "bg-white/10"
                            )}
                        >
                            <Bell size={18} className={cn("text-white/80 transition-transform", isNotifOpen ? "scale-110" : "group-hover:rotate-12")} />
                            {unreadCount > 0 && (
                                <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-vibrant-pink border-2 border-primary-500 rounded-full flex items-center justify-center">
                                    <span className="text-[7px] font-black text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
                                </span>
                            )}
                        </button>

                        <AnimatePresence>
                            {isNotifOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    className="absolute right-0 mt-3 w-96 bg-white rounded-xl shadow-[0_20px_40px_-12px_rgba(0,0,0,0.15)] border border-surface-200 overflow-hidden"
                                >
                                    <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between bg-surface-50/50">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-surface-900 text-sm italic">Notifications</h3>
                                            {unreadCount > 0 && (
                                                <span className="px-1.5 py-0.5 bg-primary-100 text-primary-700 text-[10px] font-bold rounded-sm uppercase tracking-tighter italic">
                                                    {unreadCount} Unread
                                                </span>
                                            )}
                                        </div>
                                        <button onClick={() => markAllRead()} className="text-[10px] font-bold text-primary-600 hover:text-primary-700 uppercase tracking-widest hover:underline transition-all italic">
                                            Mark all read
                                        </button>
                                    </div>

                                    <div className="max-h-[420px] overflow-y-auto custom-scrollbar">
                                        {notifications.length === 0 ? (
                                            <div className="py-12 text-center text-surface-400">
                                                <div className="w-12 h-12 bg-surface-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                                    <Bell size={20} className="text-surface-300" />
                                                </div>
                                                <p className="text-xs font-bold uppercase tracking-widest italic">No notifications yet</p>
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-surface-100">
                                                {notifications.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map(n => (
                                                    <div
                                                        key={n.id}
                                                        onClick={() => {
                                                            setSelectedNotif(n);
                                                            setIsNotifOpen(false);
                                                        }}
                                                        className={cn(
                                                            "p-4 hover:bg-surface-50 cursor-pointer transition-all flex gap-3 relative group",
                                                            !n.is_read && "bg-primary-50/30"
                                                        )}
                                                    >
                                                        {!n.is_read && (
                                                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-600" />
                                                        )}
                                                        <div className={cn(
                                                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                                                            n.is_read ? "bg-surface-50 border-surface-200 text-surface-400" : "bg-primary-100 border-primary-200 text-primary-600"
                                                        )}>
                                                            <Bell size={18} />
                                                        </div>
                                                        <div className="flex-1 min-w-0 text-left">
                                                            <div className="flex items-center justify-between mb-0.5">
                                                                <p className={cn("text-xs leading-none uppercase tracking-tight italic", n.is_read ? "text-surface-800 font-semibold" : "text-surface-900 font-black")}>
                                                                    {n.title}
                                                                </p>
                                                                <span className="text-[9px] font-bold text-surface-400 uppercase tracking-tighter shrink-0 italic">{timeAgo(n.created_at)}</span>
                                                            </div>
                                                            <p className="text-[11px] text-surface-500 line-clamp-2 leading-relaxed italic">
                                                                {n.message}
                                                            </p>
                                                        </div>
                                                        <div className="flex flex-col gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); deleteNotification(n.id); }}
                                                                className="p-1 hover:text-red-500 transition-colors"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-3 border-t border-surface-100 bg-surface-50/50 text-center">
                                        <button className="text-[10px] font-bold text-surface-500 hover:text-primary-600 uppercase tracking-widest transition-all italic">
                                            View Archive Center
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <button className="p-1.5 hover:bg-white/10 rounded-sm transition-colors text-white/80">
                        <Settings size={18} />
                    </button>
                    <div className="flex items-center gap-2 pl-2 border-l border-white/20">
                        <div className="w-8 h-8 rounded-full bg-white text-primary-500 flex items-center justify-center text-[10px] font-black shadow-sm ring-2 ring-white/20 italic">
                            {user?.full_name.split(' ').map((n: string) => n[0]).join('')}
                        </div>
                    </div>
                </div>
            </header>

            <AnimatePresence>
                {selectedNotif && (
                    <NotificationModal
                        notification={selectedNotif}
                        onClose={() => setSelectedNotif(null)}
                    />
                )}
            </AnimatePresence>
        </>
    );
}

// ─── COMPONENT: APPLICANT HUB HEADER ─────────────────────────────
// ─── COMPONENT: APPLICANT HUB HEADER ─────────────────────────────
function ApplicantHubHeader() {
    const { user } = useAuthStore();

    return (
        <div className="h-14 bg-brand-red border-b border-brand-red-dark shadow-sm flex items-center pr-8 shrink-0 z-[60] justify-between">
            <div className="flex items-center gap-2.5 w-72 shrink-0 bg-white h-full px-8 border-r border-surface-200">
                <img src="/contactpoint-logo.png" alt="Logo" className="w-[28px] h-[28px] object-contain" />
                <span className="text-sm font-bold tracking-tight uppercase whitespace-nowrap italic text-surface-900">RECRUITMENT360</span>
            </div>

            <div className="flex-1 flex justify-center max-w-xl px-8">
                <div className="hidden md:flex items-center h-9 bg-white/10 border border-white/20 rounded-lg px-4 w-full group focus-within:bg-white/20 focus-within:border-white/40 transition-all shadow-inner">
                    <Search size={14} className="text-white/60 group-focus-within:text-white" />
                    <input
                        type="text"
                        placeholder="Search application assets..."
                        className="bg-transparent border-none text-[13px] text-white placeholder:text-white/40 outline-none w-full font-medium italic uppercase tracking-wider pl-2"
                    />
                </div>
            </div>

            <div className="flex items-center gap-5">
                <button className="relative w-9 h-9 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                    <Bell size={20} />
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-vibrant-pink rounded-full border-2 border-brand-red shadow-sm" />
                </button>
                <div className="h-6 w-px bg-white/20" />
                <div className="flex items-center gap-3 pl-1 group cursor-pointer">
                    <div className="flex flex-col items-end">
                        <span className="text-[11px] font-black text-white leading-none italic uppercase">{user?.full_name}</span>
                        <span className="text-[9px] font-bold text-white/60 mt-1 uppercase tracking-widest italic">Candidate</span>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-white text-brand-red border border-white/20 flex items-center justify-center font-black text-xs shadow-sm transition-transform group-hover:scale-105">
                        {user?.full_name?.charAt(0)}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── APPLICANT LAYOUT ────────────────────────────────────────────
export function ApplicantLayout() {
    const { user } = useAuthStore();
    const { loadNotifications } = useNotificationStore();

    useEffect(() => { if (user?.id) loadNotifications(user.id); }, [user?.id]);

    const groups = [
        {
            header: 'Journey',
            items: [
                { path: '/applicant/applications', label: 'My Applications', icon: FolderKanban },
                { path: '/applicant/tracker', label: 'My Journey', icon: Activity },
            ]
        },
        {
            header: 'System',
            items: [
                { path: '/applicant/queue-monitor', label: 'Que Monitoring', icon: Monitor },
                { path: '/applicant/postings', label: 'Job Postings', icon: Boxes },
            ]
        },
        {
            header: 'Account',
            items: [
                { path: '/applicant/profile', label: 'My Profile', icon: User },
            ]
        },
        {
            header: 'Overview',
            items: [
                { path: '/applicant/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
            ]
        }
    ];

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-surface-50 font-sans">
            <ApplicantHubHeader />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar groups={groups} title="APPLICANT" />
                <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    <main className="flex-1 overflow-auto bg-[#f8f9fa] p-8 lg:p-12">
                        <div className="w-full max-w-7xl mx-auto">
                            <div className="w-full animate-fade-in">
                                <Outlet />
                            </div>
                        </div>
                        <Chatbot />
                    </main>
                </div>
            </div>
        </div>
    );
}

// ─── RECRUITER LAYOUT ────────────────────────────────────────────
export function RecruiterLayout() {
    const { user } = useAuthStore();
    const { loadNotifications } = useNotificationStore();

    useEffect(() => { if (user?.id) loadNotifications(user.id); }, [user?.id]);

    const groups = [
        {
            header: 'Overview',
            items: [
                { path: '/recruiter/dashboard', label: 'Recruiter Hub', icon: LayoutDashboard },
            ]
        },
        {
            header: 'Recruitment',
            items: [
                { path: '/recruiter/applicants', label: 'Applicants', icon: Users },
                { path: '/recruiter/tracking', label: 'Tracking System', icon: Activity },
                { path: '/recruiter/positions', label: 'Job Positions', icon: Boxes },
                { path: '/recruiter/rooms', label: 'Rooms Center', icon: Building2 },
            ]
        },
        {
            header: 'System',
            items: [
                { path: '/recruiter/queue', label: 'Queue Console', icon: Monitor },
                { path: '/recruiter/reports', label: 'Data Analytics', icon: BarChart3 },
                { path: '/recruiter/audit', label: 'Audit Systems', icon: Shield },
            ]
        },
        {
            header: 'Account',
            items: [
                { path: '/recruiter/profile', label: 'Settings', icon: User },
            ]
        }
    ];

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-surface-50 font-sans">
            <GlobalHeader />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar groups={groups} />
                <main className="flex-1 overflow-auto bg-surface-50/50 p-10">
                    <div className="w-full animate-fade-in">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}

// ─── GUEST INTERVIEWER LAYOUT ────────────────────────────────────
export function GuestInterviewerLayout() {
    const { user } = useAuthStore();
    const { loadNotifications } = useNotificationStore();

    useEffect(() => { if (user?.id) loadNotifications(user.id); }, [user?.id]);

    const groups = [
        {
            header: 'Evaluation',
            items: [
                { path: '/final-interview/dashboard', label: 'Interview Desk', icon: LayoutDashboard },
                { path: '/final-interview/history', label: 'Records', icon: BookOpen },
            ]
        },
        {
            header: 'Account',
            items: [
                { path: '/final-interview/profile', label: 'Identity', icon: User },
            ]
        }
    ];

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-surface-50 font-sans">
            <GlobalHeader />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar groups={groups} />
                <main className="flex-1 overflow-auto bg-surface-50/50 p-10">
                    <div className="w-full animate-fade-in">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}

// ─── ADMIN LAYOUT ────────────────────────────────────────────────
export function AdminLayout() {
    const { user } = useAuthStore();
    const { loadNotifications } = useNotificationStore();

    useEffect(() => { if (user?.id) loadNotifications(user.id); }, [user?.id]);

    const groups = [
        {
            header: 'Security',
            items: [
                { path: '/admin/dashboard', label: 'Admin Hub', icon: LayoutDashboard },
            ]
        },
        {
            header: 'Inventory',
            items: [
                { path: '/admin/users', label: 'User Management', icon: UserCog },
                { path: '/admin/positions', label: 'Job Listings', icon: Boxes },
                { path: '/admin/questions', label: 'Assets', icon: BookOpen },
                { path: '/admin/applicants', label: 'Applicants', icon: Users },
            ]
        },
        {
            header: 'Logging',
            items: [
                { path: '/admin/reports', label: 'Analysis', icon: BarChart3 },
                { path: '/admin/audit', label: 'Security Audit', icon: Shield },
            ]
        },
        {
            header: 'Identity',
            items: [
                { path: '/admin/profile', label: 'Account', icon: User },
            ]
        }
    ];

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-surface-50 font-sans">
            <GlobalHeader />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar groups={groups} />
                <main className="flex-1 overflow-auto bg-surface-50/50 p-10">
                    <div className="w-full animate-fade-in">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
