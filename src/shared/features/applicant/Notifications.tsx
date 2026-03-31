import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { timeAgo } from '@/utils/formatters';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';

export function ApplicantNotifications() {
    const { user } = useAuthStore();
    const { notifications, loadNotifications, markRead, markAllRead, deleteNotification } = useNotificationStore();

    useEffect(() => { if (user?.id) loadNotifications(user.id); }, [user?.id]);

    return (
        <div className="p-8 max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Notifications</h1>
                    <p className="text-gray-400 mt-1">{notifications.filter(n => !n.is_read).length} unread</p>
                </div>
                <button onClick={markAllRead} className="flex items-center gap-2 px-4 py-2 glass-light rounded-xl text-sm text-gray-300 hover:text-white transition-all">
                    <CheckCheck size={16} /> Mark all read
                </button>
            </div>

            {notifications.length === 0 ? (
                <div className="card text-center py-16">
                    <Bell size={48} className="text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-500">No notifications yet</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {notifications.map(n => (
                        <div key={n.id} className={`flex gap-4 p-4 rounded-xl border transition-all animate-fade-in ${!n.is_read ? 'border-blue-500/30 bg-blue-500/05' : 'border-white/06 glass'}`}>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${!n.is_read ? 'bg-blue-500/20' : 'bg-white/08'}`}>
                                <Bell size={16} className={!n.is_read ? 'text-blue-400' : 'text-gray-500'} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                    <p className={`text-sm font-semibold ${!n.is_read ? 'text-white' : 'text-gray-300'}`}>{n.title}</p>
                                    <span className="text-xs text-gray-600 shrink-0">{timeAgo(n.created_at)}</span>
                                </div>
                                <p className="text-sm text-gray-400 mt-0.5">{n.message}</p>
                            </div>
                            <div className="flex flex-col gap-1">
                                {!n.is_read && (
                                    <button onClick={() => markRead(n.id)} title="Mark as read" className="text-gray-600 hover:text-blue-400 transition-colors">
                                        <Check size={14} />
                                    </button>
                                )}
                                <button onClick={() => deleteNotification(n.id)} title="Delete" className="text-gray-600 hover:text-red-400 transition-colors">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
