import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ApplicationService } from '@/services/ApplicationService';
import { QueueService } from '@/services/QueueService';
import { useRoomStore } from '@/store/roomStore';
import { Modal, ConfirmDialog } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { useLoading } from '@/components/common/GlobalLoading';
import { Building2, Plus, CheckCircle, Power, Timer, ClipboardCheck, XOctagon, Play, RefreshCw, Trash2 } from 'lucide-react';
import { cn, formatDate } from '@/utils/formatters';
import { useAuthStore } from '@/store/authStore';
import { motion, AnimatePresence } from 'framer-motion';

export function InterviewRooms() {
    const { success, error } = useToast();
    const { withLoading } = useLoading();
    const [addModal, setAddModal] = useState(false);
    const [newRoom, setNewRoom] = useState({ room_number: '', name: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [activeSessionRoomId, setActiveSessionRoomId] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const { rooms, loading: loadingRooms, loadRooms, updateRoom, addRoom, deleteRoom } = useRoomStore();
    const [applications, setApplications] = useState<any[]>([]);
    const [loadingApps, setLoadingApps] = useState(true);

    const { user } = useAuthStore();

    useEffect(() => {
        if (!user) return;

        loadData();
        loadRooms();

        // Auto-refresh every 30 seconds for live synchronization
        const interval = setInterval(() => {
            loadData();
            loadRooms();
        }, 30000);

        return () => clearInterval(interval);
    }, [user, refreshKey]);

    const loadData = async () => {
        setLoadingApps(true);
        try {
            const fbApps = await ApplicationService.getAll();
            setApplications(fbApps || []);
        } catch (err) {
            console.error('Failed to load apps:', err);
            setApplications([]);
        } finally {
            setLoadingApps(false);
        }
    };

    const handleAdd = async () => {
        if (!newRoom.room_number) return;
        const roomNum = newRoom.room_number;
        setIsSubmitting(true);
        try {
            await withLoading(async () => {
                const roomData = {
                    room_number: roomNum,
                    name: newRoom.name || `Room ${roomNum}`,
                    status: 'AVAILABLE' as const,
                    is_active: true,
                };
                await addRoom(roomData);
            }, 'Provisioning facility...');
            setAddModal(false);
            success('Room Added', `Room ${roomNum} has been added.`);
            setNewRoom({ room_number: '', name: '' });
        } catch (err: any) {
            error('Provisioning Failed', err.message || 'Check permissions or rules.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const toggleActive = async (roomId: string) => {
        const room = rooms.find(r => r.id === roomId);
        if (!room) return;
        const newActive = !room.is_active;
        await withLoading(async () => {
            await updateRoom(roomId, { is_active: newActive });
        }, newActive ? 'Deploying facility...' : 'Retiring facility...');
    };

    const freeRoom = async (roomId: string) => {
        const room = rooms.find(r => r.id === roomId);
        const patch = { status: 'AVAILABLE' as const, current_application_id: null, current_applicant_name: null, occupied_since: null };

        try {
            await withLoading(async () => {
                if (room?.current_application_id) {
                    const qEntries = await QueueService.getTodaysQueue();
                    const entry = qEntries.find((e: any) => e.application_id === room.current_application_id);
                    if (entry) {
                        try {
                            await QueueService.delete(entry.id);
                        } catch (qErr) {
                            console.error('Failed to delete queue entry:', qErr);
                        }
                    } else {
                        console.warn('No queue entry found for applicant, proceeding to free room.');
                    }
                }
                await updateRoom(roomId, patch);
            }, 'Releasing facility...');
            success('Room Freed', 'Room released and queue updated.');
        } catch (error: any) {
            console.error('Error releasing room:', error);
            // Fallback: forcefully update room if the above fails
            await updateRoom(roomId, patch);
            success('Room Force-Freed', 'Room released forcefully.');
        }
    };

    const handleDeleteRoom = async (roomId: string) => {
        const room = rooms.find(r => r.id === roomId);
        if (!room) return;

        // Check if room is occupied
        if (room.status === 'OCCUPIED') {
            error('Cannot Delete', 'Cannot delete a room that is currently occupied.');
            return;
        }

        try {
            await withLoading(async () => {
                await deleteRoom(roomId);
            }, 'Removing facility...');
            success('Room Deleted', `${room.name || room.room_number} has been permanently removed.`);
            setConfirmDelete(null);
        } catch (err: any) {
            console.error('[InterviewRooms] Failed to delete room:', err);
            error('Deletion Failed', err.message || 'Unable to delete room. Check permissions or try again.');
        }
    };

    const statusColor = {
        AVAILABLE: 'text-emerald-700 border-emerald-200 bg-emerald-50',
        OCCUPIED: 'text-orange-700 border-orange-200 bg-orange-50',
        INACTIVE: 'text-surface-600 border-surface-300 bg-surface-100'
    };

    if (loadingRooms || loadingApps) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
                <span className="ml-3 text-xs font-bold text-surface-500 uppercase tracking-widest">Loading facilities...</span>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-6 animate-fade-in">
                {/* Header section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-surface-200">
                    <div>
                        <div className="flex items-center gap-2 text-primary-600 text-[10px] font-bold uppercase tracking-widest mb-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary-600 animate-pulse" />
                            Facility Management
                        </div>
                        <h1 className="text-2xl font-bold text-surface-800 tracking-tight flex items-center gap-2">
                            <Building2 size={24} className="text-primary-600" />
                            Interview Room Management
                        </h1>
                        <p className="text-surface-500 text-xs mt-1 uppercase tracking-widest font-bold">
                            {rooms.filter(r => r.status === 'AVAILABLE' && r.is_active).length} Online Capacity ·{' '}
                            {rooms.filter(r => r.status === 'OCCUPIED').length} Active Sessions
                        </p>
                    </div>
                    <div className="flex gap-3 items-center">
                        <button
                            onClick={() => { setRefreshKey(k => k + 1); loadRooms(); success('Refreshed', 'Facility data updated.'); }}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-surface-300 rounded-sm text-[10px] font-bold text-surface-500 hover:text-primary-700 hover:border-primary-400 transition-all uppercase tracking-tight"
                        >
                            <RefreshCw size={14} className={cn((loadingRooms || loadingApps) && "animate-spin")} /> Refresh
                        </button>
                        <button onClick={() => setAddModal(true)}
                            className="premium-btn flex items-center gap-2 px-6 py-2.5 rounded-sm shadow-sm">
                            <Plus size={16} /> Add New Room
                        </button>
                    </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {rooms.map(room => (
                        <div key={room.id} className={cn(
                            "bg-white border border-surface-300 rounded-sm p-6 shadow-sm transition-all group relative overflow-hidden",
                            !room.is_active && "opacity-60 grayscale bg-surface-50"
                        )}>
                            <div className="flex items-start justify-between mb-8">
                                <div className="flex items-center gap-4">
                                    <div className={cn("w-12 h-12 rounded-sm flex items-center justify-center border transition-all", statusColor[room.status as keyof typeof statusColor])}>
                                        <Building2 size={22} className="group-hover:translate-y-[-2px] transition-transform" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-surface-900 uppercase tracking-tight leading-none group-hover:text-primary-700 transition-colors">
                                            {room.name || `Room ${room.room_number}`}
                                        </h3>
                                        <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest mt-2">Room ID: {room.room_number}</p>
                                    </div>
                                </div>
                                <span className={cn("px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-widest border", statusColor[room.status as keyof typeof statusColor])}>
                                    {room.status}
                                </span>
                            </div>

                            {room.status === 'OCCUPIED' && room.current_applicant_name && (
                                <div className="mb-8 p-4 bg-orange-50 border border-orange-100 rounded-sm relative group/item">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-orange-500 animate-pulse" />
                                    <p className="text-[9px] text-orange-700 font-bold uppercase tracking-widest mb-1 shadow-sm">Live Evaluation</p>
                                    <p className="text-xs font-bold text-surface-900 group-hover/item:text-orange-800 transition-colors uppercase truncate tracking-tight">
                                        {room.current_applicant_name}
                                    </p>
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-4 border-t border-surface-100">
                                {room.status === 'OCCUPIED' && (
                                    <button
                                        onClick={() => setActiveSessionRoomId(room.id)}
                                        className="w-full px-4 py-3 bg-primary-600 text-white rounded-sm text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary-500/20 hover:bg-primary-700 transition-all flex items-center justify-center gap-2 mb-1 italic"
                                    >
                                        <Play size={14} fill="currentColor" /> Enter Room
                                    </button>
                                )}
                                <div className="flex gap-2">
                                    {room.status === 'OCCUPIED' && (
                                        <button onClick={() => freeRoom(room.id)}
                                            className="flex-1 px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-sm text-[10px] font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center gap-2 uppercase tracking-tight">
                                            <CheckCircle size={14} /> Release
                                        </button>
                                    )}
                                    <button onClick={() => toggleActive(room.id)}
                                        className="flex-1 px-4 py-2 bg-white border border-surface-300 rounded-sm text-[10px] font-bold text-surface-500 hover:text-primary-700 hover:border-primary-400 transition-all flex items-center justify-center gap-2 uppercase tracking-tight">
                                        <Power size={14} /> {room.is_active ? 'Retire' : 'Deploy'}
                                    </button>
                                    {room.status !== 'OCCUPIED' && (
                                        <button onClick={() => setConfirmDelete(room.id)}
                                            className="px-4 py-2 bg-red-50 border border-red-200 rounded-sm text-[10px] font-bold text-red-700 hover:bg-red-600 hover:text-white transition-all flex items-center justify-center gap-2 uppercase tracking-tight">
                                            <Trash2 size={14} /> Delete
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <AnimatePresence>
                    {activeSessionRoomId && (
                        <InterviewSession
                            roomId={activeSessionRoomId}
                            rooms={rooms}
                            applications={applications}
                            onClose={() => setActiveSessionRoomId(null)}
                            onComplete={() => {
                                setActiveSessionRoomId(null);
                                setRefreshKey(k => k + 1);
                                loadRooms();
                            }}
                        />
                    )}
                </AnimatePresence>

                <Modal open={addModal} onClose={() => !isSubmitting && setAddModal(false)} title="Add New Interview Room" size="sm">
                    <div className="relative overflow-hidden pt-2">
                        {/* Progress Bar */}
                        <AnimatePresence>
                            {isSubmitting && (
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: '100%' }}
                                    transition={{ duration: 1.5, ease: "easeInOut" }}
                                    className="absolute top-0 left-0 h-1 bg-primary-600 z-10"
                                />
                            )}
                        </AnimatePresence>

                        <div className={cn("space-y-6 transition-all", isSubmitting && "opacity-50 pointer-events-none")}>
                            <div>
                                <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">Room Identifier *</label>
                                <input
                                    value={newRoom.room_number}
                                    onChange={e => setNewRoom(r => ({ ...r, room_number: e.target.value }))}
                                    disabled={isSubmitting}
                                    placeholder="e.g. ALPHA-01"
                                    className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">Designated Name</label>
                                <input
                                    value={newRoom.name}
                                    onChange={e => setNewRoom(r => ({ ...r, name: e.target.value }))}
                                    disabled={isSubmitting}
                                    placeholder="e.g. Executive Suite"
                                    className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                                />
                            </div>
                            <div className="flex gap-2 pt-4">
                                <button
                                    onClick={() => setAddModal(false)}
                                    disabled={isSubmitting}
                                    className="flex-1 px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest hover:text-surface-800 transition-all disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAdd}
                                    disabled={isSubmitting}
                                    className="premium-btn flex-1 px-6 py-4 text-[10px] font-bold uppercase tracking-widest rounded-sm shadow-sm flex items-center justify-center gap-2"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <RefreshCw size={14} className="animate-spin" />
                                            Adding...
                                        </>
                                    ) : 'Add Room'}
                                </button>
                            </div>
                        </div>
                    </div>
                </Modal>
            </div>

            <ConfirmDialog
                open={!!confirmDelete}
                onClose={() => setConfirmDelete(null)}
                onConfirm={() => confirmDelete && handleDeleteRoom(confirmDelete)}
                title="Delete Interview Room"
                message={`Are you sure you want to permanently delete "${rooms.find(r => r.id === confirmDelete)?.name || rooms.find(r => r.id === confirmDelete)?.room_number || 'this room'}"? This action cannot be undone.`}
                confirmText="Delete"
                confirmClass="bg-red-600 hover:bg-red-500"
            />
        </>
    );
}

function InterviewSession({ roomId, rooms, applications, onClose, onComplete }: { roomId: string, rooms: any[], applications: any[], onClose: () => void, onComplete: () => void }) {
    const { success, error } = useToast();
    const room = rooms.find(r => r.id === roomId);
    let application = applications.find(a => a.id === room?.current_application_id);

    const questions = [
        {
            id: 'q1',
            is_active: true,
            question_type: 'initial',
            question_text: 'Overall Communication Skills',
            answer_type: 'rating',
            is_required: true,
        },
        {
            id: 'q2',
            is_active: true,
            question_type: 'initial',
            question_text: 'Technical Competence',
            answer_type: 'rating',
            is_required: true,
        },
        {
            id: 'q3',
            is_active: true,
            question_type: 'initial',
            question_text: 'Cultural Fit',
            answer_type: 'multiple_choice',
            options: ['Excellent', 'Good', 'Fair', 'Poor'],
            is_required: true,
        },
        {
            id: 'q4',
            is_active: true,
            question_type: 'initial',
            question_text: 'Eligible for Next Phase?',
            answer_type: 'yes_no',
            is_required: true,
        }
    ].filter(q => q.is_active && q.question_type === 'initial');

    const [isStarted, setIsStarted] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [scores, setScores] = useState<Record<string, any>>({});
    const [observations, setObservations] = useState<Record<string, string>>({});
    const { withLoading } = useLoading();

    React.useEffect(() => {
        let interval: any;
        if (isStarted) {
            interval = setInterval(() => {
                setSeconds(s => s + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isStarted]);

    const formatTime = (s: number) => {
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handleInitialize = () => {
        setIsStarted(true);
        success('Session Initialized', 'Timer started. Interview protocol is now live.');
    };

    const handleNoShow = async () => {
        await withLoading(async () => {
            const roomPatch = { status: 'AVAILABLE' as const, current_application_id: null, current_applicant_name: null, occupied_since: null };
            if (application) {
                const qEntries = await QueueService.getTodaysQueue();
                const entry = qEntries.find(e => e.application_id === application.id);
                if (entry) await QueueService.delete(entry.id);

                await ApplicationService.updateStatus({
                    id: application.id,
                    fromStatus: application.current_status,
                    toStatus: 'REJECTED',
                    changedByName: 'System',
                    reason: 'Applicant No-Show at Interview'
                });
            }
            await useRoomStore.getState().updateRoom(roomId, roomPatch);
            success('Applicant No-Show', 'Protocol terminated. Room released and queue updated.');
            onComplete();
        }, 'Recording no-show...');
    };

    const handleComplete = async () => {
        if (!isStarted) {
            error('Protocol Error', 'Session must be initialized before completion.');
            return;
        }

        await withLoading(async () => {
            const roomPatch = { status: 'AVAILABLE' as const, current_application_id: null as any, current_applicant_name: null as any, occupied_since: null as any };
            if (application) {
                const qEntries = await QueueService.getTodaysQueue();
                const entry = qEntries.find(e => e.application_id === application.id);
                if (entry) await QueueService.delete(entry.id);

                await ApplicationService.updateStatus({
                    id: application.id,
                    fromStatus: application.current_status,
                    toStatus: 'ASSESSMENT',
                    changedByName: 'Interviewer',
                    reason: 'Interview session completed',
                    patch: {
                        interview_grading: { ...scores },
                        interview_room: room?.name,
                    }
                });
            }
            await useRoomStore.getState().updateRoom(roomId, roomPatch);
            success('Interview Completed', 'Dossier updated and promoted to Assessment. Queue entry marked as served.');
            onComplete();
        }, 'Finalizing session...');
    };

    if (!room || !application) return null;

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-surface-900/40 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
        >
            <div className="w-full max-w-6xl h-full max-h-[85vh] bg-white rounded-xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col border border-surface-200 animate-fade-in">
                {/* Session Header */}
                <div className="h-20 shrink-0 bg-surface-50 border-b border-surface-200 flex items-center justify-between px-10">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary-600 rounded-sm flex items-center justify-center text-white shadow-lg">
                                <Building2 size={20} />
                            </div>
                            <div>
                                <h2 className="text-surface-900 text-sm font-black uppercase tracking-tighter italic leading-none">{room.name}</h2>
                                <p className="text-surface-500 text-[10px] font-bold uppercase tracking-widest mt-1.5">Active Session Control</p>
                            </div>
                        </div>
                        <div className="h-10 w-[1px] bg-surface-200" />
                        <div className="flex items-center gap-4">
                            <div className={cn(
                                "px-4 py-2 rounded-sm border flex items-center gap-3 transition-all",
                                isStarted ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-surface-100 border-surface-200 text-surface-500"
                            )}>
                                <Timer size={18} className={cn(isStarted && "animate-pulse")} />
                                <span className="text-xl font-black tracking-tighter tabular-nums italic leading-none">
                                    {formatTime(seconds)}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {!isStarted ? (
                            <button
                                onClick={handleInitialize}
                                className="px-8 py-3 bg-primary-600 text-white text-[10px] font-black uppercase tracking-[0.2em] italic rounded-sm hover:bg-primary-700 transition-all flex items-center gap-3 shadow-sm"
                            >
                                <Play size={14} fill="currentColor" /> Initialize Interview
                            </button>
                        ) : (
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleNoShow}
                                    className="px-6 py-3 bg-white text-red-600 border border-red-200 text-[10px] font-black uppercase tracking-[0.2em] italic rounded-sm hover:bg-red-50 transition-all flex items-center gap-3 shadow-sm"
                                >
                                    <XOctagon size={14} /> No Show
                                </button>
                                <button
                                    onClick={handleComplete}
                                    className="px-10 py-3 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-[0.2em] italic rounded-sm hover:bg-emerald-700 transition-all flex items-center gap-3 shadow-sm"
                                >
                                    <ClipboardCheck size={14} />
                                    Complete Session
                                </button>
                            </div>
                        )}
                        <button onClick={onClose} className="p-3 text-surface-400 hover:text-surface-700 transition-colors">
                            <XOctagon size={24} />
                        </button>
                    </div>
                </div>

                {/* Main Session Content */}
                <div className="flex-1 overflow-hidden flex">
                    {/* Left Panel: Dossier */}
                    <div className="w-[400px] border-r border-surface-200 bg-surface-50 p-10 overflow-y-auto custom-scrollbar">
                        <div className="space-y-10">
                            <div className="flex items-center gap-6 p-6 bg-white border border-surface-200 shadow-sm rounded-sm">
                                <div className="w-20 h-20 bg-primary-600 rounded-sm flex items-center justify-center text-3xl font-black italic text-white shadow-sm">
                                    {application.applicant_name.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-surface-900 uppercase tracking-tight">{application.applicant_name}</h3>
                                    <p className="text-[10px] text-surface-500 font-bold uppercase tracking-widest mt-1">{application.position_title}</p>
                                    <p className="text-xs text-surface-400 font-medium mt-2">{application.applicant_email}</p>
                                </div>
                            </div>

                            <div className="bg-white border border-surface-200 shadow-sm rounded-sm p-6">
                                <h4 className="text-[10px] font-black text-surface-500 uppercase tracking-widest mb-4">Application Details</h4>
                                <dl className="space-y-3">
                                    <div>
                                        <dt className="text-[9px] text-surface-400 font-bold uppercase tracking-widest">Position</dt>
                                        <dd className="text-sm font-bold text-surface-900 uppercase tracking-tight">{application.position_title}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[9px] text-surface-400 font-bold uppercase tracking-widest">Department</dt>
                                        <dd className="text-sm font-bold text-surface-900 uppercase tracking-tight">{application.department}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[9px] text-surface-400 font-bold uppercase tracking-widest">Applied</dt>
                                        <dd className="text-sm font-bold text-surface-900 uppercase tracking-tight">{formatDate(application.applied_at)}</dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="bg-white border border-surface-200 shadow-sm rounded-sm p-6">
                                <h4 className="text-[10px] font-black text-surface-500 uppercase tracking-widest mb-4">Evaluation Progress</h4>
                                <div className="space-y-3">
                                    {questions.map((q, idx) => (
                                        <div key={q.id} className="flex items-center gap-3">
                                            <div className={cn(
                                                "w-8 h-8 rounded-sm flex items-center justify-center text-[10px] font-black border transition-all",
                                                scores[q.id] ? "bg-primary-600 border-primary-600 text-white" : "bg-surface-100 border-surface-300 text-surface-400"
                                            )}>
                                                {idx + 1}
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-xs font-bold text-surface-900 uppercase tracking-tight">{q.question_text}</p>
                                                <p className="text-[9px] text-surface-400 font-bold uppercase tracking-widest">{q.answer_type}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Panel: Questions */}
                    <div className="flex-1 bg-white p-10 overflow-y-auto custom-scrollbar">
                        <div className="max-w-4xl mx-auto space-y-12">
                            {questions.map((q, idx) => (
                                <motion.div
                                    key={q.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                    className="bg-surface-50 border border-surface-200 rounded-sm p-8"
                                >
                                    <div className="flex items-start gap-6 mb-8">
                                        <div className={cn(
                                            "w-12 h-12 rounded-sm flex items-center justify-center text-[14px] font-black border transition-all",
                                            scores[q.id] ? "bg-primary-600 border-primary-600 text-white" : "bg-surface-200 border-surface-300 text-surface-500"
                                        )}>
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-black text-surface-900 uppercase tracking-tight mb-2">{q.question_text}</h3>
                                            <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest">{q.answer_type}</p>
                                        </div>
                                    </div>

                                    {q.answer_type === 'rating' && (
                                        <div className="flex gap-2">
                                            {[1, 2, 3, 4, 5].map(rating => (
                                                <button
                                                    key={rating}
                                                    onClick={() => setScores(s => ({ ...s, [q.id]: rating }))}
                                                    className={cn(
                                                        "w-16 h-16 rounded-sm border text-sm font-bold transition-all",
                                                        scores[q.id] === rating
                                                            ? "bg-primary-600 border-primary-600 text-white shadow-md"
                                                            : "bg-white border-surface-300 text-surface-600 hover:bg-surface-50"
                                                    )}
                                                >
                                                    {rating}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {q.answer_type === 'multiple_choice' && (
                                        <div className="space-y-2">
                                            {q.options?.map((opt: string) => (
                                                <button
                                                    key={opt}
                                                    onClick={() => setScores(s => ({ ...s, [q.id]: opt }))}
                                                    className={cn(
                                                        "w-full px-6 py-4 rounded-sm border text-left text-sm font-bold transition-all",
                                                        scores[q.id] === opt
                                                            ? "bg-primary-600 border-primary-600 text-white shadow-md"
                                                            : "bg-white border-surface-300 text-surface-600 hover:bg-surface-50"
                                                    )}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {q.answer_type === 'yes_no' && (
                                        <div className="flex gap-3">
                                            {['YES', 'NO'].map(opt => (
                                                <button
                                                    key={opt}
                                                    onClick={() => setScores(s => ({ ...s, [q.id]: opt }))}
                                                    className={cn(
                                                        "px-8 py-3 rounded-sm border text-[10px] font-black uppercase tracking-widest italic transition-all",
                                                        scores[q.id] === opt ? "bg-primary-600 border-primary-600 text-white shadow-md" : "bg-white border-surface-300 text-surface-600 hover:bg-surface-50"
                                                    )}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    <div className="space-y-3">
                                        <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest italic">Observations / Evidence Log</label>
                                        <textarea
                                            value={observations[q.id] || ''}
                                            onChange={(e) => setObservations(obs => ({ ...obs, [q.id]: e.target.value }))}
                                            placeholder="Input tactical observations..."
                                            className="w-full h-24 bg-white border border-surface-300 rounded-sm p-4 text-xs text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none transition-all resize-none italic font-bold shadow-sm"
                                        />
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>,
        document.body
    );
}
