import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { NotificationService } from '@/shared/services/NotificationService';
import { timeAgo, formatQueueNumber } from '@/shared/utils/formatters';
import { FileText, Clock, Monitor, Bell, ArrowRight, CheckCircle2, Shield, Target, Zap, Activity, Search, History, Settings, ChevronRight, Info } from 'lucide-react';
import { cn } from '@/shared/utils/formatters';

export function ApplicantDashboard() {
    const { user } = useAuthStore();
    const [firestoreApps, setFirestoreApps] = useState<any[]>([]);
    const [firestoreNotifs, setFirestoreNotifs] = useState<any[]>([]);

    useEffect(() => {
        if (!user) return;
        ApplicationService.getMyJourney(user.id).then((apps: any) => {
            setFirestoreApps(apps);
        }).catch(console.error);

        NotificationService.getByUserId(user.id).then(notifs => {
            setFirestoreNotifs(notifs);
        }).catch(console.error);
    }, [user?.id]);

    const myApps = firestoreApps;
    const latestApp = myApps[0];
    const queuedApp = myApps.find(a => a.current_status === 'QUEUE_ASSIGNED');
    const notifications = firestoreNotifs.filter(n => !n.is_read);

    return (
        <div className="space-y-10 animate-fade-in pb-12 w-full max-w-7xl mx-auto px-6">
            {/* SaaS Header Section */}
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                    <h1 className="text-3xl font-bold text-surface-950 tracking-tight">Mission Control</h1>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-semibold rounded-full">
                        Verified Account
                    </span>
                </div>
                <p className="text-surface-500 text-sm font-medium">
                    Welcome back, {user?.full_name}. Here's an overview of your application status.
                </p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Total Applications', value: myApps.length, icon: FileText, color: 'text-surface-500', bg: 'bg-white' },
                    { label: 'Active Progress', value: myApps.filter(a => !['FAILED', 'REJECTED', 'WITHDRAWN', 'HIRED'].includes(a.current_status)).length, icon: Target, color: 'text-primary-600', bg: 'bg-white' },
                    { label: 'Current Queue', value: queuedApp ? `#${queuedApp.queue_number}` : 'None', icon: Monitor, color: 'text-primary-600', bg: 'bg-white' },
                    { label: 'Notifications', value: notifications.length, icon: Bell, color: 'text-rose-600', bg: 'bg-white' },
                ].map(({ label, value, icon: Icon, color, bg }) => (
                    <div key={label} className={cn(bg, "border border-surface-200 p-6 rounded-xl flex items-center gap-5 shadow-sm hover:shadow-md hover:border-surface-300 transition-all group")}>
                        <div className="w-11 h-11 rounded-lg bg-surface-50 flex items-center justify-center shrink-0 border border-surface-100 group-hover:bg-primary-50 group-hover:border-primary-100 transition-colors">
                            <Icon size={20} className={cn(color, "group-hover:text-primary-600 transition-colors")} />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider mb-0.5">{label}</p>
                            <p className="text-2xl font-bold text-surface-950 tracking-tight">{value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-12 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-8 space-y-8">
                    <div className="bg-white border border-surface-200 rounded-xl shadow-sm overflow-hidden">
                        <div className="px-8 py-6 border-b border-surface-100 flex items-center justify-between bg-surface-50/30">
                            <h2 className="text-lg font-semibold text-surface-900 flex items-center gap-2.5">
                                <Activity size={18} className="text-primary-600" />
                                Recent Activity
                            </h2>
                            {latestApp && (
                                <Link to="/applicant/applications" className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1.5 transition-colors">
                                    View Journey <ArrowRight size={14} />
                                </Link>
                            )}
                        </div>

                        <div className="p-8">
                            {latestApp ? (
                                <div className="space-y-8">
                                    {/* Application Card */}
                                    <div className="p-6 bg-white border border-surface-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-md hover:border-primary-200 transition-all group">
                                        <div className="flex items-center gap-5">
                                            <div className="w-14 h-14 rounded-lg bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600 font-bold text-2xl group-hover:bg-primary-600 group-hover:text-white transition-all">
                                                {latestApp.position_title.charAt(0)}
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-bold text-surface-900 tracking-tight mb-1">{latestApp.position_title}</h3>
                                                <div className="flex items-center gap-3 text-xs font-medium text-surface-500">
                                                    <span>{latestApp.department}</span>
                                                    <span className="text-surface-300">•</span>
                                                    <span className="text-primary-600">ID: {latestApp.id.slice(0, 6).toUpperCase()}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col md:items-end gap-2 shrink-0">
                                            <div className="px-3 py-1 bg-surface-50 border border-surface-200 rounded-full text-[10px] font-bold text-surface-600 uppercase tracking-widest shadow-sm">
                                                {latestApp.current_status.replace(/_/g, ' ')}
                                            </div>
                                            <p className="text-[10px] font-medium text-surface-400 uppercase tracking-wider flex items-center gap-1.5">
                                                <Clock size={11} /> Updated {timeAgo(latestApp.applied_at)}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Progress Stepper */}
                                    <div className="py-6 px-4">
                                        <div className="relative flex justify-between items-center">
                                            <div className="absolute top-5 left-0 right-0 h-0.5 bg-surface-100 -z-10" />
                                            {[
                                                { id: 'APPLIED', label: 'Applied' },
                                                { id: 'INITIAL_INTERVIEW', label: 'Interview' },
                                                { id: 'ASSESSMENT', label: 'Assessment' },
                                                { id: 'FINAL_INTERVIEW', label: 'Revision' },
                                                { id: 'DECISION', label: 'Decision' }
                                            ].map((stage, idx) => {
                                                const stages = ['APPLIED', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'HIRED', 'REJECTED'];
                                                const currentIdx = stages.indexOf(latestApp.current_status === 'QUEUE_ASSIGNED' ? 'INITIAL_INTERVIEW' : latestApp.current_status);
                                                const isActive = idx === currentIdx;
                                                const isCompleted = currentIdx > idx;

                                                return (
                                                    <div key={stage.id} className="flex flex-col items-center gap-3 bg-white px-2">
                                                        <div className={cn(
                                                            "w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all",
                                                            isActive ? "bg-primary-600 border-primary-600 text-white shadow-lg ring-4 ring-primary-50" :
                                                                isCompleted ? "bg-emerald-500 border-emerald-500 text-white" : "bg-white border-surface-200 text-surface-400"
                                                        )}>
                                                            {isCompleted ? <CheckCircle2 size={18} /> : <span>{idx + 1}</span>}
                                                        </div>
                                                        <span className={cn("text-[10px] font-bold uppercase tracking-wider", isActive ? "text-primary-700" : "text-surface-400")}>
                                                            {stage.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Action Banner */}
                                    {latestApp.queue_number && (
                                        <div className="p-6 bg-primary-600 rounded-xl text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_15px_30px_-10px_rgba(37,99,235,0.4)] relative overflow-hidden group">
                                            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                                                <Monitor size={120} />
                                            </div>
                                            <div className="space-y-1 relative z-10">
                                                <p className="text-[10px] font-bold text-primary-100 uppercase tracking-[0.2em]">Queue Synchronized</p>
                                                <div className="flex items-baseline gap-4">
                                                    <h3 className="text-4xl font-bold tracking-tighter italic">Q{formatQueueNumber(latestApp.queue_number).replace('#', '')}</h3>
                                                    <span className="text-xs font-semibold px-2.5 py-1 bg-white/20 rounded-lg backdrop-blur-sm border border-white/10 uppercase">
                                                        {latestApp.assigned_interview_room_name || 'Room Alpha'}
                                                    </span>
                                                </div>
                                            </div>
                                            <Link to="/applicant/tracker" className="px-6 py-3 bg-white text-primary-600 rounded-lg text-sm font-bold shadow-xl hover:bg-primary-50 transition-all active:scale-95 flex items-center gap-2 group relative z-10">
                                                Track Progress <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center py-16 px-4">
                                    <div className="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-surface-100 shadow-inner">
                                        <Zap size={24} className="text-surface-300" />
                                    </div>
                                    <h3 className="text-xl font-bold text-surface-900 mb-2">Initialize Your Journey</h3>
                                    <p className="text-surface-500 text-sm mb-10 max-w-sm mx-auto leading-relaxed">Browse open positions and start your first application protocol.</p>
                                    <Link to="/applicant/apply" className="px-8 py-3.5 bg-primary-600 text-white rounded-lg text-sm font-bold shadow-lg hover:bg-primary-700 transition-all shadow-primary-500/20 active:scale-95 inline-flex items-center gap-2">
                                        Launch New Protocol <ArrowRight size={18} />
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="lg:col-span-4 space-y-8">
                    {/* Identity Widget */}
                    <div className="bg-white border border-surface-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-14 h-14 rounded-xl bg-surface-50 border border-surface-200 flex items-center justify-center text-primary-600 font-bold text-2xl shadow-inner">
                                {user?.full_name.charAt(0)}
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-surface-900 tracking-tight leading-tight">{user?.full_name}</h4>
                                <p className="text-[11px] font-medium text-surface-400 mt-0.5">{user?.email}</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between p-4 bg-surface-50 rounded-lg">
                                <span className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">Access ID</span>
                                <span className="text-xs font-bold text-surface-900 font-mono">#{user?.id.slice(0, 8).toUpperCase()}</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Security Profile</span>
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-700">
                                    <Shield size={12} />
                                    <span>ENCRYPTED</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Hub */}
                    <div className="bg-white border border-surface-200 rounded-xl p-6 shadow-sm">
                        <p className="text-[11px] font-bold text-surface-400 uppercase tracking-[0.1em] mb-4 px-2">Navigation Hub</p>
                        <div className="grid grid-cols-1 gap-2">
                            {[
                                { to: '/applicant/apply', label: 'Browse Roles', icon: Search },
                                { to: '/applicant/applications', label: 'Journey History', icon: History },
                                { to: '/applicant/tracker', label: 'Active Status', icon: Activity },
                                { to: '/applicant/profile', label: 'Hub Settings', icon: Settings },
                            ].map(({ to, label, icon: Icon }) => (
                                <Link key={to} to={to} className="flex items-center justify-between p-3.5 rounded-lg border border-transparent hover:border-surface-200 hover:bg-surface-50 transition-all group">
                                    <div className="flex items-center gap-3.5">
                                        <div className="p-2 rounded-md bg-surface-50 text-surface-400 group-hover:bg-white group-hover:text-primary-600 transition-colors shadow-sm">
                                            <Icon size={16} />
                                        </div>
                                        <span className="text-sm font-semibold text-surface-700 group-hover:text-surface-950 transition-colors">{label}</span>
                                    </div>
                                    <ChevronRight size={14} className="text-surface-300 group-hover:text-primary-600 transition-all group-hover:translate-x-1" />
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* System Advisory */}
                    <div className="p-6 bg-surface-900 rounded-xl text-white shadow-xl relative overflow-hidden group">
                        <div className="absolute right-[-20%] bottom-[-20%] opacity-10 rotate-12 transition-transform duration-700 group-hover:rotate-0">
                            <Shield size={140} />
                        </div>
                        <div className="relative z-10 space-y-4">
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary-400">
                                <Info size={14} /> System Advisory
                            </div>
                            <p className="text-xs font-medium leading-relaxed text-surface-300">
                                For protocol synchronization issues or stagnant dossiers, contact your assigned curator manager immediately.
                            </p>
                            <button className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all backdrop-blur-md border border-white/10">
                                Security Policy
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
