import { useEffect, useMemo, useState } from 'react';
import { Users, ClipboardList, Clock9, CheckCircle2 } from 'lucide-react';
import { ApplicationService } from '@/shared/services/ApplicationService';
import type { Application } from '@/shared/types/application';
import { ApplicantManagement } from '@/shared/features/recruiter/ApplicantManagement';

export function AdminApplicants() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const data = await ApplicationService.getAll();
                if (mounted) setApplications(data);
            } catch (err) {
                console.error('[AdminApplicants] failed to load applicants', err);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

    const metrics = useMemo(() => {
        const total = applications.length;
        const pending = applications.filter(a => a.current_status === 'APPLIED').length;
        const inPipeline = applications.filter(a => ['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED', 'ASSESSMENT', 'FINAL_INTERVIEW'].includes(a.current_status)).length;
        const hired = applications.filter(a => ['PASSED', 'HIRED'].includes(a.current_status)).length;
        return {
            total,
            pending,
            inPipeline,
            hired,
        };
    }, [applications]);

    const cards = [
        {
            label: 'Total Applicants',
            value: loading ? '—' : metrics.total.toLocaleString(),
            icon: Users,
            accent: 'text-primary-600',
        },
        {
            label: 'Requests For Approval',
            value: loading ? '—' : metrics.pending.toLocaleString(),
            icon: ClipboardList,
            accent: 'text-amber-600',
        },
        {
            label: 'In Pipeline',
            value: loading ? '—' : metrics.inPipeline.toLocaleString(),
            icon: Clock9,
            accent: 'text-sky-600',
        },
        {
            label: 'Hired / Passed',
            value: loading ? '—' : metrics.hired.toLocaleString(),
            icon: CheckCircle2,
            accent: 'text-emerald-600',
        },
    ];

    return (
        <div className="space-y-8 p-8">
            <div className="flex flex-col gap-4">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-surface-400">Applicant Intelligence</p>
                    <h1 className="text-3xl font-black text-surface-900 tracking-tight">Applicants</h1>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {cards.map(({ label, value, icon: Icon, accent }) => (
                        <div key={label} className="bg-white border border-surface-200 rounded-xl px-5 py-4 shadow-sm flex items-center gap-4">
                            <div className={`w-11 h-11 rounded-full bg-surface-50 border border-surface-200 flex items-center justify-center ${accent}`}>
                                <Icon size={20} />
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-surface-400">{label}</p>
                                <p className="text-2xl font-black text-surface-900 tracking-tight">{value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-white border border-surface-200 rounded-xl shadow-sm">
                <ApplicantManagement />
            </div>
        </div>
    );
}
