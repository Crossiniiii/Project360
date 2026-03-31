import { useState, useEffect } from 'react';
import { PositionService } from '@/shared/services/PositionService';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { Modal, ConfirmDialog } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { useAuthStore } from '@/shared/store/authStore';
import { formatDate, DEPARTMENT_OPTIONS } from '@/utils/formatters';
import { useLoading } from '@/components/common/GlobalLoading';
import { Plus, Search, MapPin, Briefcase, Clock, Info, Monitor, Activity, Users, LayoutGrid, MoreVertical, Trash2 } from 'lucide-react';
import { Position } from '@/types';
import { cn } from '@/utils/formatters';
import { supabase } from '@/shared/services/supabase';

const EMPTY_POS = {
    title: '', department: '', description: '', qualifications: '', hiring_quota: 1,
    employment_type: 'Full-time' as const, location: '', work_arrangement: 'Onsite' as const,
};

export function PositionManagement() {
    const { success } = useToast();
    const { user } = useAuthStore();
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<'active' | 'logs'>('active');
    const [modal, setModal] = useState<'create' | 'edit' | null>(null);
    const [_editPos, setEditPos] = useState<Position | null>(null);
    const [form, setForm] = useState({ ...EMPTY_POS });
    const [confirmTarget, setConfirmTarget] = useState<Position | null>(null);
    const [viewPos, setViewPos] = useState<Position | null>(null);
    const [allPositions, setAllPositions] = useState<Position[]>([]);
    const [allApplications, setAllApplications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { withLoading } = useLoading();
    const [pendingDelete, setPendingDelete] = useState<Position | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [fbPos, fbApps] = await Promise.all([
                PositionService.getAll(),
                ApplicationService.getAll()
            ]);
            setAllPositions(fbPos);
            setAllApplications(fbApps);
        } catch (err) {
            console.error('Failed to load data:', err);
            setAllPositions([]);
            setAllApplications([]);
        } finally {
            setLoading(false);
        }
    };

    const positions = allPositions.filter(p => {
        const matchesSearch = !search ||
            p.title.toLowerCase().includes(search.toLowerCase()) ||
            p.department.toLowerCase().includes(search.toLowerCase());
        const matchesTab = activeTab === 'active' ? p.status === 'OPEN' : p.status === 'CLOSED';

        return matchesSearch && matchesTab;
    });

    const handleCreate = async () => {
        await withLoading(async () => {
            let createdBy = null;
            
            // Only use user ID if it's a real database user (not demo user)
            if (user?.id && !user.id.startsWith('demo-') && user.id.length === 36) {
                try {
                    // Verify user exists in database
                    const { data: userCheck } = await supabase
                        .from('users')
                        .select('id')
                        .eq('id', user.id)
                        .single();
                    
                    if (userCheck) {
                        createdBy = user.id;
                    }
                } catch (err) {
                    console.warn('User not found in database, using null for created_by:', err);
                    createdBy = null;
                }
            }
            
            const posData = {
                title: form.title,
                department: form.department,
                description: form.description,
                qualifications: form.qualifications,
                hiring_quota: form.hiring_quota,
                status: 'OPEN' as const,
                employment_type: form.employment_type,
                location: form.location,
                work_arrangement: form.work_arrangement,
                created_by: createdBy,
            };
            try {
                const newPosition = await PositionService.create(posData);
                if (newPosition) {
                    setAllPositions(prev => [...prev, newPosition]);
                    success('Position Created', `${form.title} is now posted.`);
                    setModal(null);
                    setForm({ ...EMPTY_POS });
                }
            } catch (err) {
                console.error('Failed to create position:', err);
                throw err;
            }
        }, 'Posting position...');
    };

    const handleDelete = async (pos: Position) => {
        await withLoading(async () => {
            try {
                await PositionService.delete(pos.id);
                setAllPositions(prev => prev.filter(p => p.id !== pos.id));
                success('Position Deleted', `${pos.title} has been removed.`);
            } catch (err) {
                console.error('Failed to delete position:', err);
                throw err;
            }
        }, 'Deleting position...');
        setPendingDelete(null);
    };

    const toggleClose = async (pos: Position) => {
        const newStatus = pos.status === 'OPEN' ? 'CLOSED' : 'OPEN';
        const closedDate = pos.status === 'OPEN' ? new Date().toISOString() : undefined;
        await withLoading(async () => {
            try {
                await PositionService.update(pos.id, { status: newStatus, closed_date: closedDate || undefined });
                setAllPositions(prev => prev.map(p => p.id === pos.id ? { ...p, status: newStatus as any, closed_date: closedDate } : p));
                success(pos.status === 'OPEN' ? 'Position Closed' : 'Position Reopened', pos.title);
            } catch (err) {
                console.error('Failed to update position status:', err);
                throw err;
            }
        }, newStatus === 'CLOSED' ? 'Archiving position...' : 'Reopening position...');
    };

    const positionApplicants = viewPos
        ? allApplications.filter(app => app.position_id === viewPos.id)
        : [];

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
                <span className="ml-3 text-xs font-bold text-surface-500 uppercase tracking-widest">Loading positions...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Professional Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 mt-2">
                <div>
                    <h1 className="text-[22px] font-extrabold text-surface-900 tracking-tight leading-none mt-2">
                        Job Positions
                    </h1>
                </div>
                <button onClick={() => { setModal('create'); setForm({ ...EMPTY_POS }); }}
                    className="flex items-center gap-2 px-4 py-2 bg-[#0078d4] hover:bg-[#005a9e] text-white font-semibold rounded-[4px] shadow-sm transition-colors text-[13px] tracking-wide">
                    <Plus size={16} /> New Position
                </button>
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div className="flex bg-surface-100 p-1 rounded-sm border border-surface-200 shadow-inner">
                    <button
                        onClick={() => setActiveTab('active')}
                        className={cn(
                            "px-5 py-2 rounded-sm text-[10px] font-bold transition-all flex items-center gap-2 uppercase tracking-widest",
                            activeTab === 'active' ? "bg-white text-primary-700 shadow-sm border border-surface-200" : "text-surface-400 hover:text-surface-700"
                        )}
                    >
                        <LayoutGrid size={12} /> Open Positions
                    </button>
                    <button
                        onClick={() => setActiveTab('logs')}
                        className={cn(
                            "px-5 py-2 rounded-sm text-[10px] font-bold transition-all flex items-center gap-2 uppercase tracking-widest",
                            activeTab === 'logs' ? "bg-white text-primary-700 shadow-sm border border-surface-200" : "text-surface-400 hover:text-surface-700"
                        )}
                    >
                        <Clock size={12} /> Archived
                    </button>
                </div>

                <div className="relative w-full md:w-80 group">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors" />
                    <input
                        type="text"
                        placeholder="Filter positions..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                    />
                </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
                {positions.map(pos => {
                    let priority = 'MEDIUM';
                    let badgeClass = 'bg-[#eff6fc] text-[#0078d4]';
                    if (pos.department.includes('Engineering') || pos.department.includes('Tech')) {
                        priority = 'HIGH';
                        badgeClass = 'bg-[#fdf3e5] text-[#d83b01]';
                    } else if (pos.department.includes('Product') || pos.department.includes('Design')) {
                        priority = 'CRITICAL';
                        badgeClass = 'bg-[#fdeded] text-[#d13438]';
                    } else if (pos.department.includes('Operations') || pos.department.includes('Admin') || pos.department.includes('Support')) {
                        priority = 'LOW';
                        badgeClass = 'bg-surface-100 text-surface-600';
                    }

                    return (
                        <div
                            key={pos.id}
                            className={cn(
                                "bg-white border border-surface-200 rounded-xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow flex flex-col relative",
                                pos.status === 'CLOSED' ? "opacity-75 bg-surface-50" : ""
                            )}
                            onClick={() => setViewPos(pos)}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <span className={cn("px-1.5 py-[3px] rounded text-[9px] font-extrabold uppercase tracking-wider", badgeClass)}>
                                        {priority}
                                    </span>
                                    <span className="text-[11px] font-semibold text-surface-600">{pos.department}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setPendingDelete(pos); }}
                                        className="p-1.5 text-surface-400 hover:text-red-500 transition-colors rounded-full hover:bg-red-50"
                                        title="Delete Position"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                    <button className="text-surface-400 hover:text-surface-700 transition-colors">
                                        <MoreVertical size={16} />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-[15px] font-bold text-surface-900 tracking-tight leading-snug mt-1.5">
                                {pos.title}
                            </h3>

                            <p className="text-[12px] text-surface-600 mt-2.5 line-clamp-2 leading-relaxed font-medium flex-grow">
                                {pos.description}
                            </p>

                            <div className="mt-5 mb-4">
                                <div className="flex justify-between items-end mb-2">
                                    <span className="text-[11px] font-bold text-surface-800 tracking-tight">Hiring Progress</span>
                                    <span className="text-[11px] font-bold text-primary-600">{pos.current_hired}/{pos.hiring_quota}</span>
                                </div>
                                <div className="w-full h-[4px] bg-surface-200 rounded-full overflow-hidden">
                                    <div className="h-full bg-primary-600 rounded-full" style={{ width: `${Math.min(100, (pos.current_hired / Math.max(1, pos.hiring_quota)) * 100)}% ` }} />
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-4 mt-1 mb-5 text-[11px] text-surface-600 font-medium">
                                <span className="flex items-center gap-1.5"><MapPin size={12} className="text-surface-400" /> {pos.location}</span>
                                <span className="flex items-center gap-1.5"><Clock size={12} className="text-surface-400" /> {pos.employment_type}</span>
                                <span className="flex items-center gap-1.5"><Briefcase size={12} className="text-surface-400" /> {pos.work_arrangement}</span>
                            </div>

                            <div className="flex items-center gap-2 mt-auto">
                                {pos.status === 'OPEN' ? (
                                    <button
                                        onClick={e => { e.stopPropagation(); setConfirmTarget(pos); }}
                                        className="flex-1 py-1.5 bg-[#d83b01] hover:bg-[#a52a00] text-white font-semibold rounded-[4px] text-[12px] transition-colors shadow-sm tracking-wide"
                                    >
                                        Close Application
                                    </button>
                                ) : (
                                    <button
                                        onClick={e => { e.stopPropagation(); setConfirmTarget(pos); }}
                                        className="flex-1 py-1.5 bg-surface-100 hover:bg-surface-200 text-surface-700 font-semibold rounded-[4px] text-[12px] transition-colors border border-surface-200 shadow-sm tracking-wide"
                                    >
                                        Reopen Application
                                    </button>
                                )}
                                <button
                                    onClick={e => { e.stopPropagation(); setViewPos(pos); }}
                                    className="p-1.5 border border-surface-200 rounded-[4px] text-surface-500 hover:bg-surface-50 hover:text-surface-700 transition-colors shadow-sm bg-white"
                                >
                                    <Info size={16} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Modal open={modal === 'create'} onClose={() => setModal(null)} title="Create New Position" size="lg">
                <div className="grid sm:grid-cols-2 gap-5">
                    {[
                        { label: 'Job Title *', key: 'title', placeholder: 'Senior Software Engineer' },
                        { label: 'Work Location', key: 'location', placeholder: 'New York, NY / Remote' },
                    ].map(({ label, key, placeholder }) => (
                        <div key={key}>
                            <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">{label}</label>
                            <input value={String(form[key as keyof typeof form])} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                                placeholder={placeholder} className="w-full px-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium" />
                        </div>
                    ))}
                    <div className="grid grid-cols-2 gap-4 sm:col-span-2">
                        <div>
                            <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">Department *</label>
                            <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                                className="w-full px-4 py-2.5 bg-white border border-surface-300 rounded-sm text-xs font-bold text-surface-700 focus:outline-none focus:border-primary-600 transition-all uppercase appearance-none">
                                <option value="">Select Department...</option>
                                {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">Hiring Quota</label>
                            <input type="number" min={1} value={form.hiring_quota} onChange={e => setForm(f => ({ ...f, hiring_quota: Number(e.target.value) }))}
                                className="w-full px-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 focus:outline-none focus:border-primary-600 font-medium" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">Employment Type</label>
                        <select value={form.employment_type} onChange={e => setForm(f => ({ ...f, employment_type: e.target.value as any }))}
                            className="w-full px-4 py-2.5 bg-white border border-surface-300 rounded-sm text-xs font-bold text-surface-700 focus:outline-none focus:border-primary-600 font-medium uppercase min-w-[140px] appearance-none">
                            {['Full-time', 'Part-time', 'Contract'].map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">Work Arrangement</label>
                        <select value={form.work_arrangement} onChange={e => setForm(f => ({ ...f, work_arrangement: e.target.value as any }))}
                            className="w-full px-4 py-2.5 bg-white border border-surface-300 rounded-sm text-xs font-bold text-surface-700 focus:outline-none focus:border-primary-600 font-medium uppercase min-w-[140px] appearance-none">
                            {['Onsite', 'Remote', 'Hybrid'].map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">Job Description *</label>
                        <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                            rows={3} className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium resize-none" />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2">Qualifications</label>
                        <textarea value={form.qualifications} onChange={e => setForm(f => ({ ...f, qualifications: e.target.value }))}
                            rows={2} className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium resize-none" />
                    </div>
                </div>
                <div className="flex justify-end gap-2 mt-6 pt-6 border-t border-surface-100">
                    <button onClick={() => setModal(null)} className="px-4 py-2 text-[10px] font-bold text-surface-500 uppercase tracking-widest hover:text-surface-800 transition-all">Cancel</button>
                    <button
                        onClick={handleCreate}
                        className="premium-btn px-8 py-2.5 rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-md transition-all flex items-center justify-center gap-2 min-w-[140px]"
                    >
                        Post
                    </button>
                </div>
            </Modal>
            <Modal
                open={!!viewPos}
                onClose={() => setViewPos(null)}
                title={viewPos ? viewPos.title : 'Position Details'}
                size="lg"
            >
                {viewPos && (
                    <div className="space-y-8">
                        {/* Header Section */}
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 border-b border-surface-100 pb-6">
                            <div>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-primary-50 text-primary-700 text-[10px] font-black uppercase tracking-widest border border-primary-100 mb-3 italic">
                                    {viewPos.department}
                                </span>
                                <h2 className="text-2xl font-black text-surface-900 tracking-tight italic uppercase">{viewPos.title}</h2>
                                <p className="text-sm text-surface-600 mt-3 leading-relaxed max-w-2xl font-medium">{viewPos.description}</p>
                            </div>
                            <div className="flex flex-col items-end gap-2 shrink-0 bg-surface-50 p-4 rounded-xl border border-surface-200">
                                <div className="text-right">
                                    <p className="text-[10px] font-bold text-surface-500 uppercase tracking-widest leading-none mb-1">Hiring Progress</p>
                                    <p className="text-lg font-black text-primary-600 tabular-nums italic leading-none">
                                        {viewPos.current_hired} <span className="text-surface-400 text-sm">/ {viewPos.hiring_quota}</span>
                                    </p>
                                </div>
                                <div className="w-full h-1.5 bg-surface-200 rounded-full mt-1 overflow-hidden">
                                    <div className="h-full bg-primary-600 rounded-full" style={{ width: `${Math.min(100, (viewPos.current_hired / Math.max(1, viewPos.hiring_quota)) * 100)}% ` }} />
                                </div>
                            </div>
                        </div>

                        {/* Metadata Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="p-4 bg-white border border-surface-200 rounded-xl shadow-sm flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest flex items-center gap-1.5"><MapPin size={12} className="text-primary-500" /> Location</span>
                                <span className="text-sm font-bold text-surface-900">{viewPos.location}</span>
                            </div>
                            <div className="p-4 bg-white border border-surface-200 rounded-xl shadow-sm flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest flex items-center gap-1.5"><Briefcase size={12} className="text-primary-500" /> Job Type</span>
                                <span className="text-sm font-bold text-surface-900">{viewPos.employment_type}</span>
                            </div>
                            <div className="p-4 bg-white border border-surface-200 rounded-xl shadow-sm flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest flex items-center gap-1.5"><Monitor size={12} className="text-primary-500" /> Setup</span>
                                <span className="text-sm font-bold text-surface-900">{viewPos.work_arrangement}</span>
                            </div>
                            <div className="p-4 bg-white border border-surface-200 rounded-xl shadow-sm flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest flex items-center gap-1.5"><Activity size={12} className="text-primary-500" /> Status</span>
                                <span className={cn(
                                    "text-sm font-bold",
                                    viewPos.status === 'OPEN' ? "text-emerald-600" : "text-surface-500"
                                )}>{viewPos.status}</span>
                            </div>
                        </div>

                        {/* Applicants Section */}
                        <div className="space-y-4 pt-2">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-black text-surface-900 uppercase tracking-widest flex items-center gap-2 italic">
                                    <div className="w-6 h-6 rounded-sm bg-primary-100 flex items-center justify-center text-primary-600"><Users size={14} /></div>
                                    Active Applicants
                                </h3>
                                <span className="text-xs font-bold text-surface-500 px-2 py-1 bg-surface-100 rounded-sm">
                                    Total: {positionApplicants.length}
                                </span>
                            </div>

                            {positionApplicants.length === 0 ? (
                                <div className="text-center py-12 bg-surface-50 border border-surface-200 border-dashed rounded-xl">
                                    <p className="text-sm font-medium text-surface-500">No applications received yet.</p>
                                </div>
                            ) : (
                                <div className="max-h-72 overflow-y-auto custom-scrollbar border border-surface-200 rounded-xl divide-y divide-surface-100 bg-white shadow-sm">
                                    {positionApplicants.map(app => (
                                        <div key={app.id} className="px-5 py-4 flex items-center justify-between hover:bg-surface-50 transition-colors group">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-surface-200 flex items-center justify-center text-surface-600 font-bold uppercase shrink-0 border-2 border-white shadow-sm group-hover:border-primary-100 transition-colors">
                                                    {app.applicant_name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-surface-900 text-sm">{app.applicant_name}</p>
                                                    <p className="text-surface-500 text-xs font-medium">{app.applicant_email}</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1.5">
                                                <span className={cn(
                                                    "px-2.5 py-1 rounded-sm text-[10px] font-black uppercase tracking-widest italic border",
                                                    app.current_status === 'HIRED' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                                        app.current_status === 'REJECTED' ? "bg-red-50 text-red-700 border-red-200" :
                                                            "bg-primary-50 text-primary-700 border-primary-200"
                                                )}>
                                                    {app.current_status.replace(/_/g, ' ')}
                                                </span>
                                                <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest">
                                                    <Clock size={10} className="inline mr-1" />
                                                    {formatDate(app.applied_at)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
            <ConfirmDialog
                open={!!confirmTarget}
                onClose={() => setConfirmTarget(null)}
                onConfirm={() => {
                    if (confirmTarget) {
                        toggleClose(confirmTarget);
                        setConfirmTarget(null);
                    }
                }}
                title={confirmTarget?.status === 'OPEN' ? 'Close Application' : 'Reopen Application'}
                message={
                    confirmTarget?.status === 'OPEN'
                        ? 'Are you sure you want to close this job to new applications?'
                        : 'Reopen this job to accept new applications again?'
                }
                confirmText={confirmTarget?.status === 'OPEN' ? 'Yes, Close' : 'Yes, Reopen'}
                confirmClass="bg-[#0078d4] hover:bg-[#005a9e]"
            />
            <ConfirmDialog
                open={!!pendingDelete}
                onClose={() => setPendingDelete(null)}
                onConfirm={() => {
                    if (pendingDelete) {
                        handleDelete(pendingDelete);
                    }
                }}
                title="Delete Position"
                message={`Are you sure you want to permanently delete "${pendingDelete?.title}"? This action cannot be undone.`}
                confirmText="Yes, Delete"
                confirmClass="bg-red-600 hover:bg-red-700"
            />
        </div>
    );
}
