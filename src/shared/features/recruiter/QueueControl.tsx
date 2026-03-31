import { useEffect, useState, useMemo } from 'react';
import { useQueueStore } from '@/shared/store/queueStore';
import { useRoomStore } from '@/shared/store/roomStore';
import { useAuthStore } from '@/shared/store/authStore';
import { useToast } from '@/components/common/Toast';
import { ConfirmDialog } from '@/components/common/Modal';
import { formatQueueNumber } from '@/shared/utils/formatters';
import {
    PhoneCall, SkipForward, Monitor, RefreshCw, Clock,
    Users, Timer, CheckCircle2, Trash,
    Layout, Zap, Activity, Globe, Building2, Info, MoreVertical
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/shared/utils/formatters';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { QueueService } from '@/shared/services/QueueService';

export function QueueControl() {
    const { user } = useAuthStore();
    const { queue, currentCalls, callHistory, loadQueue, callNext, skipApplicant, deleteApplicant, clearCurrentCall } = useQueueStore();
    const { rooms, loading: loadingRooms, loadRooms, updateRoom } = useRoomStore();
    const { success, warning } = useToast();
    const [confirmReset, setConfirmReset] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        loadQueue();
        loadRooms();
    }, []);

    // Derive the current active call from the calls record
    const currentCall = useMemo(() => {
        const calls = Object.values(currentCalls);
        return calls.length > 0 ? calls[0] : undefined;
    }, [currentCalls]);

    const initialWaiting = useMemo(() => {
        return queue.filter(e => e.status === 'waiting' && e.queue_type === 'INITIAL');
    }, [queue]);

    const finalWaiting = useMemo(() => {
        return queue.filter(e => e.status === 'waiting' && e.queue_type === 'FINAL');
    }, [queue]);

    // Derived stats for the analytics bar
    const stats = useMemo(() => {
        const served = callHistory.length;
        const totalWaiting = initialWaiting.length + finalWaiting.length;
        return [
            { label: 'Initial Wait', value: initialWaiting.length, icon: Users, color: 'text-primary-600', bg: 'bg-primary-50' },
            { label: 'FI Wait', value: finalWaiting.length, icon: Users, color: 'text-vibrant-pink', bg: 'bg-red-50' },
            { label: 'Served Today', value: served, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Avg. Wait', value: totalWaiting > 0 ? '12 min' : '0 min', icon: Timer, color: 'text-primary-700', bg: 'bg-primary-50' },
        ];
    }, [initialWaiting.length, finalWaiting.length, callHistory.length]);

    const [callPrompt, setCallPrompt] = useState<{ open: boolean, entry?: any, type?: 'INITIAL' | 'FINAL' }>({ open: false });
    const [promptData, setPromptData] = useState({ room: '', interviewer: user?.full_name || '' });

    const handleCallNext = (type: 'INITIAL' | 'FINAL') => {
        const list = type === 'INITIAL' ? initialWaiting : finalWaiting;
        const nextInLine = list[0];
        if (nextInLine) {
            setCallPrompt({ open: true, entry: nextInLine, type });
            setPromptData({ room: '', interviewer: user?.full_name || '' });
        } else {
            warning('Queue Empty', `No applicants are currently waiting in the ${type} queue.`);
        }
    };

    const confirmCall = async () => {
        if (!promptData.room || !promptData.interviewer) {
            warning('Required Fields', 'Please specify both Room and Interviewer.');
            return;
        }

        await callNext(user?.id || '', callPrompt.type || '', promptData.room);
        
        // Find the called entry
        const calledEntry = queue.find(e => e.status === 'calling' && e.assigned_room_name === promptData.room);
        if (calledEntry) {
            // Update room
            const room = rooms.find(r => r.name === promptData.room);
            const roomPatch = {
                status: 'OCCUPIED' as any,
                current_application_id: calledEntry.application_id || null,
                current_applicant_name: calledEntry.applicant_name || null,
                occupied_since: new Date().toISOString()
            };

            if (!room?.id) {
                warning('System Error', 'Could not locate room ID for assignment.');
                return;
            }

            await updateRoom(room.id, roomPatch);

            try {
                await ApplicationService.updateStatus({
                    id: calledEntry.application_id,
                    fromStatus: 'waiting',
                    toStatus: 'INITIAL_INTERVIEW',
                    changedByName: user?.full_name || 'System',
                    reason: `Called to ${promptData.room}`,
                    patch: {
                        assigned_interview_room_name: promptData.room,
                        assigned_recruiter_name: promptData.interviewer,
                        updated_at: new Date().toISOString()
                    }
                });
            } catch (err) {
                console.error('[QueueControl] Failed to update application in DB:', err);
            }

            success('Called!', `${calledEntry.applicant_name} — ${promptData.room}`);
            setCallPrompt({ open: false });

            // Re-load queue to reflect status change
            setTimeout(() => loadQueue(), 500);
        }
    };

    const handleSkip = async (queueId: string, name: string) => {
        try {
            await QueueService.update(queueId, { status: 'waiting' as any });
            skipApplicant(queueId, 'Skipped by recruiter');
            success('Skipped', `${name} has been skipped in the queue.`);
            setRefreshKey(k => k + 1);
        } catch (err) {
            console.error('[QueueControl] Skip failed:', err);
        }
    };

    const handleDelete = async (queueId: string, name: string) => {
        try {
            await QueueService.delete(queueId);
            deleteApplicant(queueId);
            success('Removed', `${name} has been removed from the queue.`);
            setRefreshKey(k => k + 1);
        } catch (err) {
            console.error('[QueueControl] Delete failed:', err);
        }
    };

    const handleReset = async () => {
        if (currentCall) {
            const room = rooms.find(r => r.name === currentCall.room);

            const roomPatch = {
                status: 'AVAILABLE' as any,
                current_application_id: null,
                current_applicant_name: null,
                occupied_since: null
            };

            if (room) await updateRoom(room.id, roomPatch);

            try {
                await QueueService.update(currentCall.id, { status: 'waiting' as any });
            } catch (err) {
                console.error('[QueueControl] Failed to mark queue entry as SERVED:', err);
            }
        }
        clearCurrentCall(currentCall?.id || '');
        setConfirmReset(false);
        success('Session Completed', 'Room released and queue updated.');
        setTimeout(() => loadQueue(), 500);
    };

    return (
        <div key={refreshKey} className="space-y-6 animate-fade-in pb-12">
            {/* Professional Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-surface-200 pb-6">
                <div>
                    <h1 className="text-2xl font-bold text-surface-900 tracking-tight">
                        Queue Management
                    </h1>
                    <p className="text-sm text-surface-500 mt-1 font-medium">Monitor and manage interview queues in real-time.</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => { loadQueue(); loadRooms(); success('Synced', 'Queue data updated.'); }}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-surface-300 text-surface-700 rounded-sm text-xs font-semibold hover:bg-surface-50 transition-colors shadow-sm"
                    >
                        <RefreshCw size={14} className={cn(loadingRooms && "animate-spin")} /> Sync Data
                    </button>
                    <a href="/queue-display" target="_blank"
                        className="flex items-center gap-2 px-4 py-2 bg-[#0078d4] text-white rounded-sm text-xs font-semibold hover:bg-[#005a9e] transition-colors shadow-sm">
                        <Monitor size={14} /> View Display
                    </a>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, i) => (
                    <div key={i} className="bg-white border border-surface-200 p-5 rounded-md shadow-sm group hover:border-[#0078d4] transition-all">
                        <div className="flex items-center gap-3 mb-3">
                            <div className={cn("p-2 rounded-md", stat.bg)}>
                                <stat.icon size={16} className={stat.color} />
                            </div>
                            <span className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">{stat.label}</span>
                        </div>
                        <p className="text-2xl font-bold text-surface-900">{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Main Command Area: Split Monitors */}
            <div className="grid lg:grid-cols-2 gap-8">
                {/* Initial Interview Monitor */}
                <div className="flex flex-col gap-6">
                    <MonitorPanel
                        title="Initial Interview"
                        subtitle="Primary screening and validation"
                        type="INITIAL"
                        count={initialWaiting.length}
                        onCallNext={() => handleCallNext('INITIAL')}
                        activeSession={currentCall?.queue_type === 'INITIAL' ? currentCall : null}
                    >
                        <div className="space-y-3">
                            {initialWaiting.length === 0 ? (
                                <EmptyState message="Ready for incoming intake" />
                            ) : (
                                initialWaiting.map((entry, i) => (
                                    <QueueItemCard
                                        key={entry.id}
                                        entry={entry}
                                        index={i}
                                        onCall={() => handleCallNext('INITIAL')}
                                        onSkip={() => handleSkip(entry.id, entry.applicant_name)}
                                        onDelete={() => handleDelete(entry.id, entry.applicant_name)}
                                    />
                                ))
                            )}
                        </div>
                    </MonitorPanel>
                </div>

                {/* Final Interview Monitor */}
                <div className="flex flex-col gap-6">
                    <MonitorPanel
                        title="Final Interview"
                        subtitle="Final review and decisioning"
                        type="FINAL"
                        count={finalWaiting.length}
                        onCallNext={() => handleCallNext('FINAL')}
                        activeSession={currentCall?.queue_type === 'FINAL' ? currentCall : null}
                        accentColor="text-vibrant-pink"
                        accentBg="bg-red-500"
                    >
                        <div className="space-y-3">
                            {finalWaiting.length === 0 ? (
                                <EmptyState message="Awaiting selection candidates" />
                            ) : (
                                finalWaiting.map((entry, i) => (
                                    <QueueItemCard
                                        key={entry.id}
                                        entry={entry}
                                        index={i}
                                        onCall={() => handleCallNext('FINAL')}
                                        onSkip={() => handleSkip(entry.id, entry.applicant_name)}
                                        onDelete={() => handleDelete(entry.id, entry.applicant_name)}
                                    />
                                ))
                            )}
                        </div>
                    </MonitorPanel>
                </div>
            </div>

            {/* Infrastructure & Intelligence Grid */}
            <div className="grid lg:grid-cols-3 gap-8">
                {/* Stations Matrix */}
                <div className="bg-white border border-surface-200 rounded-md shadow-sm overflow-hidden">
                    <div className="bg-surface-50 p-4 border-b border-surface-200 flex items-center justify-between">
                        <h3 className="text-xs font-bold text-surface-900 uppercase tracking-wider flex items-center gap-2">
                            <Building2 size={16} className="text-[#0078d4]" />
                            Interview Stations
                        </h3>
                        <Activity size={14} className="text-emerald-500 animate-pulse" />
                    </div>
                    <div className="p-6 space-y-3">
                        {loadingRooms ? (
                            <div className="text-center py-10">
                                <RefreshCw size={24} className="text-[#0078d4] animate-spin mx-auto mb-4" />
                                <p className="text-xs font-medium text-surface-500 mt-2">Checking stations...</p>
                            </div>
                        ) : rooms.map(room => (
                            <div key={room.id} className="flex items-center gap-4 p-4 rounded-md bg-white border border-surface-200 transition-all hover:border-[#0078d4] group">
                                <div className={cn(
                                    "w-10 h-10 rounded-md flex items-center justify-center shrink-0 border transition-all shadow-sm",
                                    room.status === 'OCCUPIED' ? "bg-[#0078d4] border-[#0078d4] text-white" :
                                        room.status === 'AVAILABLE' ? "bg-emerald-50 border-emerald-200 text-emerald-600" :
                                            "bg-surface-50 border-surface-200 text-surface-400"
                                )}>
                                    <Building2 size={18} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-bold text-surface-900 truncate">{room.name}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <div className={cn(
                                            "w-2 h-2 rounded-full",
                                            room.status === 'OCCUPIED' ? "bg-[#0078d4]" :
                                                room.status === 'AVAILABLE' ? "bg-emerald-500" : "bg-surface-400"
                                        )} />
                                        <span className="text-[10px] font-medium text-surface-500">
                                            {room.status === 'OCCUPIED' ? "In Session" : room.status}
                                        </span>
                                    </div>
                                </div>
                                {room.status === 'OCCUPIED' && (
                                    <div className="flex flex-col items-end">
                                        <p className="text-[10px] font-bold text-surface-900 truncate max-w-[80px]">
                                            {room.current_applicant_name || '...'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Activity Stream */}
                <div className="lg:col-span-2 bg-white border border-surface-200 rounded-md shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-surface-200 flex items-center justify-between bg-surface-50">
                        <h3 className="text-xs font-bold text-surface-900 uppercase tracking-wider flex items-center gap-2">
                            <Activity size={16} className="text-[#0078d4]" />
                            Recent Activity
                        </h3>
                    </div>

                    <div className="flex-1 p-6">
                        {callHistory.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-center">
                                <Clock size={24} className="text-surface-200 mb-4" />
                                <p className="text-xs font-medium text-surface-500">No recent activity.</p>
                            </div>
                        ) : (
                            <div className="grid md:grid-cols-2 gap-3">
                                {callHistory.slice(0, 6).map((entry, i) => (
                                    <div key={i} className="flex items-center gap-4 p-4 bg-white border border-surface-100 rounded-md hover:border-[#0078d4] transition-all">
                                        <div className="w-10 h-10 rounded-md bg-surface-50 flex items-center justify-center shrink-0 border border-surface-200">
                                            <span className="text-xs font-bold text-surface-700">#{entry.queue_number}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold text-surface-900 truncate mb-1">{entry.applicant_name}</p>
                                            <p className="text-[10px] text-surface-500">
                                                Station: {entry.room} • {new Date(entry.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="p-4 border-t border-surface-200 bg-surface-50 flex justify-end">
                        <button onClick={() => setConfirmReset(true)} className="text-[10px] font-bold text-red-600 hover:text-red-700 px-3 py-1.5 rounded transition-colors uppercase tracking-widest">
                            Emergency Reset
                        </button>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmReset}
                onClose={() => setConfirmReset(false)}
                onConfirm={handleReset}
                title="Reset Queue"
                message="Are you sure you want to reset the queue?"
                confirmText="Reset"
            />

            <ConfirmDialog
                open={callPrompt.open}
                onClose={() => setCallPrompt({ open: false })}
                onConfirm={confirmCall}
                title="Call Applicant"
                confirmText="Initiate Call"
                confirmClass="bg-[#0078d4] hover:bg-[#005a9e]"
            >
                <div className="space-y-4 py-2 text-left">
                    <p className="text-sm font-medium text-surface-600 mb-4">
                        Applicant: <span className="font-bold text-surface-900">{callPrompt.entry?.applicant_name}</span> (Queue #{callPrompt.entry?.queue_number})
                    </p>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-500 uppercase tracking-wider">Interview Station</label>
                        <select
                            value={promptData.room}
                            onChange={e => setPromptData(p => ({ ...p, room: e.target.value }))}
                            className="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-sm text-sm focus:outline-none focus:border-primary-500 font-bold uppercase italic tracking-widest"
                        >
                            <option value="">Select Room...</option>
                            {rooms.filter(r => r.status === 'AVAILABLE' && r.is_active).map(r => (
                                <option key={r.id} value={r.name}>{r.name}</option>
                            ))}
                        </select>
                        {rooms.filter(r => r.status === 'AVAILABLE' && r.is_active).length === 0 && (
                            <p className="text-xs text-red-500 font-semibold mt-1">No stations available.</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-500 uppercase tracking-wider">Assigned Recruiter</label>
                        <input
                            type="text"
                            placeholder="Recruiter Name"
                            value={promptData.interviewer}
                            onChange={e => setPromptData(p => ({ ...p, interviewer: e.target.value }))}
                            className="w-full px-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm focus:outline-none focus:border-[#0078d4] font-medium"
                        />
                    </div>

                    <div className="bg-surface-50 border border-surface-200 p-3 rounded-md">
                        <p className="text-[11px] text-surface-600 font-medium flex items-center gap-2">
                            <Info size={14} className="text-[#0078d4]" /> Station info will be shown on the public display.
                        </p>
                    </div>
                </div>
            </ConfirmDialog>
        </div>
    );
}

// ─── HELPER COMPONENTS ────────────────────────────────────────────────────────

function MonitorPanel({ title, subtitle, count, onCallNext, children, activeSession, accentColor = 'text-[#0078d4]' }: any) {
    return (
        <div className="bg-white border border-surface-200 rounded-md shadow-sm flex flex-col h-full min-h-[600px]">
            <div className="p-5 border-b border-surface-200 flex flex-col gap-1 text-left">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-surface-900 uppercase tracking-wider flex items-center gap-2">
                        <Monitor size={18} className={accentColor} />
                        {title}
                    </h2>
                    <span className="text-[10px] font-bold text-surface-500 bg-surface-100 px-2.5 py-1 rounded-sm uppercase tracking-wider">
                        {count} Waiting
                    </span>
                </div>
                <p className="text-[11px] text-surface-500 font-medium">
                    {subtitle}
                </p>
            </div>

            {/* Active Hub */}
            <div className="p-6 bg-surface-50/50 border-b border-surface-200 min-h-[180px]">
                <AnimatePresence mode="wait">
                    {activeSession ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white border border-[#0078d4] p-5 rounded-md shadow-sm"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-bold text-[#0078d4] flex items-center gap-2">
                                    <Zap size={14} fill="currentColor" /> Active Session
                                </span>
                                <span className="text-xs font-bold text-surface-400">
                                    {activeSession.room}
                                </span>
                            </div>
                            <h3 className="text-3xl font-bold text-surface-900 mb-1">
                                {formatQueueNumber(activeSession.queue_number)}
                            </h3>
                            <p className="text-sm text-surface-500 font-medium truncate mb-5">
                                {activeSession.applicant_name}
                            </p>
                            <div className="flex gap-2">
                                <button
                                    className="flex-1 py-1.5 bg-[#0078d4] text-white text-xs font-bold rounded hover:bg-[#005a9e] transition-colors"
                                >
                                    Current Session
                                </button>
                                <button
                                    onClick={() => {/* no-op */ }}
                                    className="px-3 py-1.5 border border-surface-300 text-xs font-bold rounded text-surface-600 hover:bg-surface-50"
                                >
                                    Report
                                </button>
                            </div>
                        </motion.div>
                    ) : (
                        <div className="h-full min-h-[140px] border border-dashed border-surface-300 rounded-md flex flex-col items-center justify-center text-center px-6 py-8">
                            <Activity size={24} className="text-surface-200 mb-3" />
                            <p className="text-xs font-medium text-surface-400">Awaiting next applicant</p>
                            <button
                                onClick={onCallNext}
                                className={cn("mt-4 text-xs font-bold uppercase tracking-wider hover:opacity-80 transition-opacity", accentColor)}
                            >
                                Call Next Applicant
                            </button>
                        </div>
                    )}
                </AnimatePresence>
            </div>

            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar bg-white">
                {children}
            </div>

            <div className="p-4 bg-surface-50 border-t border-surface-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Globe size={14} className="text-surface-400" />
                    <span className="text-[10px] font-medium text-surface-500">Secure Management Channel</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-[10px] font-bold text-emerald-600 uppercase">Live</span>
                </div>
            </div>
        </div>
    );
}

function EmptyState({ message }: { message: string }) {
    return (
        <div className="py-12 flex flex-col items-center justify-center text-center gap-4 border border-dashed border-surface-200 rounded-md bg-white">
            <Layout size={24} className="text-surface-200" />
            <p className="text-xs font-medium text-surface-400 max-w-[200px] leading-relaxed">
                {message}
            </p>
        </div>
    );
}

function QueueItemCard({ entry, index, onCall, onSkip, onDelete }: { entry: any, index: number, onCall: () => void, onSkip: () => void, onDelete: () => void }) {
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        if (!menuOpen) return;
        const close = () => setMenuOpen(false);
        window.addEventListener('click', close);
        return () => window.removeEventListener('click', close);
    }, [menuOpen]);

    const isFirst = index === 0;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className={cn(
                "p-3.5 flex items-center gap-4 transition-all relative overflow-hidden border rounded-md group text-left",
                isFirst ? "bg-surface-50 border-[#0078d4] shadow-sm" : "bg-white border-surface-200 hover:border-surface-300"
            )}
        >
            <div className={cn(
                "w-9 h-9 flex items-center justify-center shrink-0 rounded-full font-bold text-xs ring-4 ring-white",
                isFirst ? "bg-[#0078d4] text-white" : "bg-surface-100 text-surface-500"
            )}>
                {index + 1}
            </div>

            <div className="flex-1 min-w-0">
                <p className={cn(
                    "text-xs font-bold truncate leading-none mb-1",
                    isFirst ? "text-surface-900" : "text-surface-800"
                )}>
                    {entry.applicant_name}
                </p>
                <div className="flex items-center gap-2">
                    <span className={cn(
                        "text-[10px] font-bold tracking-wider uppercase",
                        "text-[#0078d4]"
                    )}>
                        {formatQueueNumber(entry.queue_number)}
                    </span>
                    <span className="text-[10px] text-surface-400 font-medium">• Est. 15m</span>
                </div>
            </div>

            <div className="flex gap-1.5">
                <button onClick={onCall}
                    className={cn(
                        "w-8 h-8 flex items-center justify-center rounded transition-all active:scale-95",
                        isFirst ? "bg-[#0078d4] text-white hover:bg-[#005a9e]" : "bg-white border border-surface-300 text-surface-600 hover:bg-surface-50"
                    )}>
                    <PhoneCall size={14} />
                </button>
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="w-8 h-8 flex items-center justify-center rounded border border-surface-200 text-surface-400 hover:text-surface-600 hover:bg-surface-50 transition-all shadow-sm"
                    >
                        <MoreVertical size={14} />
                    </button>
                    {menuOpen && (
                        <div className="absolute right-0 bottom-full mb-2 w-44 bg-white border border-surface-200 rounded shadow-xl z-50 py-1.5">
                            <button onClick={() => { onSkip(); setMenuOpen(false); }} className="w-full text-left px-4 py-2 text-xs font-semibold text-surface-700 hover:bg-surface-50 transition-colors flex items-center gap-2">
                                <SkipForward size={14} className="text-surface-400" /> Skip Applicant
                            </button>
                            <button onClick={() => { onDelete(); setMenuOpen(false); }} className="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2">
                                <Trash size={14} className="text-red-500" /> Remove
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

