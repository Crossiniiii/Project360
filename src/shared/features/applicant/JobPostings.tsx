import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PositionService } from '@/shared/services/PositionService';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { Boxes, Briefcase, MapPin, Users, ShieldAlert } from 'lucide-react';
import { Modal, ConfirmDialog } from '@/components/common/Modal';
import { useAuthStore } from '@/shared/store/authStore';

export function JobPostings() {
    const { user } = useAuthStore();
    const navigate = useNavigate();
    const [openPositions, setOpenPositions] = useState<any[]>([]);
    const [activeApp, setActiveApp] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const loadData = async () => {
            setLoading(true);
            try {
                const positions = await PositionService.getAll();
                if (mounted) {
                    setOpenPositions(positions.filter(p => p.status === 'OPEN'));
                }

                if (user) {
                    const apps = await ApplicationService.getMyJourney(user.id);
                    if (mounted) {
                        const active = apps.find((a: any) =>
                            !['WITHDRAWN', 'FAILED', 'REJECTED', 'HIRED'].includes(a.current_status)
                        );
                        setActiveApp(active || null);
                    }
                }
            } catch (err) {
                console.error('Error loading job postings data:', err);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadData();
        return () => { mounted = false; };
    }, [user?.id]);

    const [selected, setSelected] = useState<any | null>(null);
    const [showDetails, setShowDetails] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const openDetails = (pos: any) => {
        setSelected(pos);
        setShowDetails(true);
    };

    const startApply = () => {
        if (!selected) return;
        setShowConfirm(true);
    };

    const confirmProceed = () => {
        setShowConfirm(false);
        navigate(`/applicant/apply?position_id=${encodeURIComponent(selected!.id)}`);
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin" />
                    <p className="text-sm font-bold text-surface-400 uppercase tracking-widest">Synchronizing Career Data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-50 border border-primary-100 rounded-sm flex items-center justify-center">
                        <Boxes size={18} className="text-primary-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-surface-900 tracking-tight">Open Career Opportunities</h1>
                        <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mt-0.5">Explore roles and start an application</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {openPositions.length > 0 && (
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-widest rounded-sm">
                            Hiring Active
                        </span>
                    )}
                </div>
            </div>

            {openPositions.length === 0 ? (
                <div className="min-h-[40vh] flex flex-col items-center justify-center p-12 text-center bg-white border border-surface-200 rounded-sm shadow-sm">
                    <div className="w-16 h-16 bg-surface-50 border border-surface-100 rounded-sm flex items-center justify-center mb-6">
                        <Briefcase size={32} className="text-surface-300" />
                    </div>
                    <h2 className="text-xl font-bold text-surface-900 mb-2">No Open Roles</h2>
                    <p className="text-surface-500 max-w-sm text-sm font-medium leading-relaxed">
                        There are currently no open postings. Please check back soon.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {openPositions.map((pos) => (
                        <button
                            key={pos.id}
                            onClick={() => openDetails(pos)}
                            className="text-left bg-white border border-surface-200 rounded-sm p-6 shadow-sm hover:border-primary-400 transition-all w-full"
                        >
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest italic">
                                    {pos.department || 'GENERAL'}
                                </p>
                                {(pos.remaining_slots > 0) && (
                                    <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest italic">
                                        {pos.remaining_slots} slots left
                                    </span>
                                )}
                            </div>
                            <h3 className="text-lg font-black text-surface-900 leading-tight">{pos.title}</h3>
                            <div className="flex items-center gap-3 text-xs text-surface-500 font-semibold mt-2">
                                <MapPin size={14} className="text-surface-400" />
                                <span>{pos.location || 'Remote'}</span>
                                <span className="opacity-40">•</span>
                                <span>{pos.employment_type || 'Full-time'}</span>
                            </div>
                            <p className="text-sm text-surface-600 font-medium leading-relaxed mt-4">
                                {pos.description || 'Join a collaborative team to deliver high-impact outcomes. Design, build, and maintain scalable solutions.'}
                            </p>
                            <div className="flex items-center justify-between mt-6">
                                <div className="flex items-center gap-2 text-[10px] font-bold text-surface-400 uppercase tracking-widest">
                                    <Users size={14} className="text-surface-400" />
                                    <span>{pos.applicant_count || 0} sector applications</span>
                                </div>
                                <span className="px-4 py-2 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest rounded-sm">
                                    View Details
                                </span>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            <Modal
                open={showDetails && !!selected}
                onClose={() => setShowDetails(false)}
                title={selected ? `${selected.title}` : 'Role Details'}
                size="xl"
            >
                {selected && (
                    <div className="space-y-10">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-[10px] font-black text-primary-600 uppercase tracking-widest">{selected.department || 'General'}</p>
                                <h2 className="text-2xl font-black text-surface-900 tracking-tight leading-tight mt-1">{selected.title}</h2>
                                <div className="mt-2 flex items-center gap-3 text-xs text-surface-600 font-semibold">
                                    <MapPin size={14} className="text-surface-400" />
                                    <span>{selected.location || 'Remote'}</span>
                                    <span className="opacity-40">•</span>
                                    <span>{selected.employment_type || selected.type || 'Full-time'}</span>
                                    <span className="opacity-40">•</span>
                                    <span>{selected.work_arrangement || 'Hybrid/Remote'}</span>
                                </div>
                            </div>
                            <button
                                onClick={startApply}
                                className="px-6 py-3 bg-primary-600 text-white text-[11px] font-black uppercase tracking-widest rounded-sm hover:bg-primary-700 transition-all shrink-0"
                            >
                                Apply
                            </button>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 space-y-6">
                                <div className="space-y-2">
                                    <h3 className="text-xs font-black text-surface-900 uppercase tracking-widest">Role Summary</h3>
                                    <p className="text-sm text-surface-700 leading-relaxed">
                                        {selected.description || 'This role contributes to product delivery, collaborating across teams to design, build, and maintain scalable systems.'}
                                    </p>
                                </div>
                                <div className="space-y-3">
                                    <h3 className="text-xs font-black text-surface-900 uppercase tracking-widest">Qualifications</h3>
                                    <ul className="space-y-2">
                                        {(selected.qualifications || '')
                                            .split(',')
                                            .map((q: string) => q.trim())
                                            .filter(Boolean)
                                            .map((q: string, i: number) => (
                                                <li key={i} className="text-sm text-surface-700 leading-relaxed">• {q}</li>
                                            ))
                                        }
                                        {!selected.qualifications && (
                                            <li className="text-sm text-surface-700 leading-relaxed">• Relevant degree and professional experience</li>
                                        )}
                                    </ul>
                                </div>
                            </div>
                            <div className="space-y-4 bg-surface-50 border border-surface-200 p-6 rounded-sm">
                                <div className="flex justify-between">
                                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Department</p>
                                    <p className="text-xs font-bold text-surface-900">{selected.department || 'General'}</p>
                                </div>
                                <div className="flex justify-between">
                                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Employment</p>
                                    <p className="text-xs font-bold text-surface-900">{selected.employment_type || 'Full-time'}</p>
                                </div>
                                <div className="flex justify-between">
                                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Arrangement</p>
                                    <p className="text-xs font-bold text-surface-900">{selected.work_arrangement || 'Hybrid'}</p>
                                </div>
                                <div className="flex justify-between">
                                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Open Slots</p>
                                    <p className="text-xs font-bold text-surface-900">{selected.remaining_slots ?? selected.slots_left ?? 0}</p>
                                </div>
                                <div className="flex items-center gap-2 pt-2">
                                    <Users size={14} className="text-surface-400" />
                                    <span className="text-[10px] font-black text-surface-500 uppercase tracking-widest">
                                        {selected.applicant_count || 0} sector applications
                                    </span>
                                </div>
                            </div>
                        </div>

                        {activeApp && (
                            <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm flex items-start gap-3">
                                <ShieldAlert size={18} className="text-amber-600 shrink-0" />
                                <div>
                                    <p className="text-xs font-bold text-amber-900">Important</p>
                                    <p className="text-xs text-amber-700 font-medium leading-relaxed">
                                        You currently have an ongoing application for <strong>{activeApp.position_title}</strong>. Proceeding may withdraw your existing application.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={showConfirm}
                onClose={() => setShowConfirm(false)}
                onConfirm={confirmProceed}
                title="Proceed with Application?"
                confirmText="Continue"
                confirmClass="bg-primary-600 hover:bg-primary-700"
            >
                {activeApp ? (
                    <div className="space-y-4">
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm flex items-start gap-3">
                            <ShieldAlert size={18} className="text-amber-600 shrink-0" />
                            <div>
                                <p className="text-xs font-bold text-amber-900">Warning</p>
                                <p className="text-xs text-amber-700 font-medium leading-relaxed">
                                    You have an active application for <strong>{activeApp.position_title}</strong>. Continuing will start a new application and may withdraw the current one during submission.
                                </p>
                            </div>
                        </div>
                        <p className="text-xs text-surface-600 italic">
                            Continue to the application form for <strong>{selected?.title}</strong>?
                        </p>
                    </div>
                ) : (
                    <p className="text-xs text-surface-600 italic">
                        Continue to the application form for <strong>{selected?.title}</strong>.
                    </p>
                )}
            </ConfirmDialog>
        </div>
    );
}
