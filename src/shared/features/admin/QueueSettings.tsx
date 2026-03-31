import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/common/Toast';
import { QueueService } from '@/shared/services/QueueService';
import { useQueueStore } from '@/shared/store/queueStore';
import { useNavigate } from 'react-router-dom';
import { Monitor, Hash, Copy, ExternalLink, Mail, BadgeCheck, PencilLine, Users, Activity, Clock9, CheckCircle2 } from 'lucide-react';

export function QueueSettings() {
    const { success, error } = useToast();
    const queueDisplayUrl = `${window.location.origin}/queue-display`;
    const [summary, setSummary] = useState({ count: 0, latestQueueNumber: 0 });
    const [resetting, setResetting] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const { queue, loadQueue } = useQueueStore();
    const navigate = useNavigate();

    const loadSummary = async () => {
        try {
            const data = await QueueService.getTodaySummary();
            setSummary(data);
        } catch (err) {
            console.error('[QueueSettings] Failed to load queue summary', err);
            error('Error', 'Unable to load queue statistics.');
        }
    };

    useEffect(() => {
        loadSummary();
        loadQueue();
        const interval = setInterval(loadQueue, 5000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const metrics = useMemo(() => {
        const initialWait = queue.filter(entry => entry.queue_type === 'INITIAL' && entry.status === 'WAITING').length;
        const finalWait = queue.filter(entry => entry.queue_type === 'FINAL' && entry.status === 'WAITING').length;
        const servedToday = Math.max(summary.count - (initialWait + finalWait), 0);
        const avgWait = servedToday > 0 ? Math.max(Math.round(summary.count / servedToday), 1) : 0;
        return { initialWait, finalWait, servedToday, avgWait };
    }, [queue, summary]);

    const stageCards = [
        {
            key: 'INITIAL',
            title: 'Initial Interview',
            description: 'Primary screening and validation',
            accent: 'text-blue-500',
            wait: metrics.initialWait,
            ctaColor: 'text-blue-600'
        },
        {
            key: 'FINAL',
            title: 'Final Interview',
            description: 'Final review and decisioning',
            accent: 'text-brand-red',
            wait: metrics.finalWait,
            ctaColor: 'text-brand-red'
        }
    ] as const;

    const handleReset = async () => {
        if (!confirm("Reset today's queue entries?")) return;
        setResetting(true);
        try {
            await QueueService.resetToday();
            success('Counter Reset', 'Queue counter reset to 0. Next assignment will start at Q001.');
            await loadSummary();
        } catch (err) {
            console.error('[QueueSettings] Failed to reset queue', err);
            error('Error', 'Unable to reset queue counter.');
        } finally {
            setResetting(false);
        }
    };

    return (
        <div className="p-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-surface-900 flex items-center gap-3 tracking-tight">
                        <Monitor size={24} className="text-primary-600" />
                        Queue Console
                    </h1>
                    <p className="text-surface-500 mt-1">Configure queue flow, counters, and preview the live monitor feed.</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-vibrant-emerald/10 border border-vibrant-emerald/20 text-vibrant-emerald text-[10px] font-black uppercase tracking-[0.18em] rounded-sm">
                        <BadgeCheck size={12} />
                        Service Online
                    </span>
                    <button
                        onClick={() => setShowSettings(v => !v)}
                        className="px-4 py-2 text-xs font-black uppercase tracking-[0.2em] border border-surface-300 rounded-sm text-surface-600 hover:bg-surface-50"
                    >
                        {showSettings ? 'Hide Settings' : 'Open Settings'}
                    </button>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[
                    { label: 'Initial Wait', value: metrics.initialWait, icon: Users },
                    { label: 'FI Wait', value: metrics.finalWait, icon: Activity },
                    { label: 'Served Today', value: metrics.servedToday, icon: CheckCircle2 },
                    { label: 'Avg. Wait', value: `${metrics.avgWait} min`, icon: Clock9 }
                ].map(card => (
                    <div key={card.label} className="bg-white border border-surface-200 rounded-xl px-5 py-4 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-lg bg-surface-50 border border-surface-200 flex items-center justify-center text-primary-600">
                            <card.icon size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-surface-400">{card.label}</p>
                            <p className="text-2xl font-black text-surface-900 tracking-tight">{card.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid gap-8 lg:grid-cols-2">
                {stageCards.map(stage => (
                    <div key={stage.key} className="bg-white border border-surface-200 rounded-2xl shadow-sm p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className={`text-xs font-black uppercase tracking-[0.2em] ${stage.accent}`}>{stage.title}</p>
                                <p className="text-sm text-surface-500">{stage.description}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-surface-400">Waiting</p>
                                <p className="text-3xl font-black text-surface-900 tracking-tight">{stage.wait}</p>
                            </div>
                        </div>

                        <div className="border-2 border-dashed border-surface-200 rounded-xl py-10 text-center space-y-2">
                            <p className="text-xs font-bold text-surface-400 uppercase tracking-[0.2em]">Awaiting next applicant</p>
                            <button
                                onClick={() => navigate('/recruiter/queue')}
                                className={`text-sm font-black uppercase tracking-[0.2em] ${stage.ctaColor}`}
                            >
                                Call Next Applicant
                            </button>
                        </div>

                        <div className="border border-surface-100 rounded-xl py-6 text-center bg-surface-50">
                            <p className="text-xs font-bold text-surface-400 uppercase tracking-[0.2em]">Ready for incoming intake</p>
                        </div>
                    </div>
                ))}
            </div>

            {showSettings && (
                <div className="bg-white border border-surface-200 rounded-xl shadow-sm p-6 space-y-6">
                    <div className="flex flex-col gap-4 p-4 bg-surface-50 border border-surface-200 rounded-xl">
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.18em] text-surface-500 mb-2">Today&apos;s Queue Counter</p>
                            <p className="text-sm text-surface-600">Current highest queue number assigned today.</p>
                        </div>
                        <div className="flex items-baseline gap-2 text-primary-700">
                            <Hash size={16} />
                            <span className="text-4xl font-black tracking-tight">{summary.latestQueueNumber}</span>
                        </div>
                        <p className="text-xs text-surface-500 uppercase tracking-wider">Total entries today: {summary.count}</p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={handleReset}
                            disabled={resetting}
                            className="px-4 py-2 bg-brand-red/10 border border-brand-red/20 rounded-sm text-sm text-brand-red hover:bg-brand-red/15 transition-all font-semibold disabled:opacity-50"
                        >
                            {resetting ? 'Resetting…' : "Reset Today's Queue Counter"}
                        </button>
                        <button
                            onClick={loadSummary}
                            className="px-4 py-2 bg-surface-100 border border-surface-200 rounded-sm text-sm text-surface-600 hover:bg-surface-200 transition-all font-semibold"
                        >
                            Refresh Stats
                        </button>
                    </div>

                    <div className="pt-2 border-t border-surface-200 space-y-3">
                        <p className="text-xs font-black uppercase tracking-[0.18em] text-surface-500">Queue Display URL</p>
                        <div className="flex flex-col md:flex-row gap-2">
                            <code className="flex-1 px-3 py-2 bg-surface-50 rounded-sm text-xs text-primary-700 border border-surface-300">
                                {queueDisplayUrl}
                            </code>
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(queueDisplayUrl);
                                    success('Copied', 'Queue display URL copied.');
                                }}
                                className="px-3 py-2 border border-surface-300 bg-white rounded-sm text-xs text-surface-700 hover:bg-surface-50 transition-all inline-flex items-center gap-2"
                            >
                                <Copy size={14} />
                                Copy
                            </button>
                        </div>
                        <a
                            href="/queue-display"
                            target="_blank"
                            className="inline-flex items-center gap-2 text-xs text-primary-600 hover:text-primary-700 transition-all font-semibold"
                        >
                            <ExternalLink size={14} />
                            Open TV Display
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}

export function EmailTemplates() {
    const { success } = useToast();
    const templates = [
        { name: 'Application Received', subject: 'We received your application', status: 'Active' },
        { name: 'Application Approved', subject: 'Your application is approved!', status: 'Active' },
        { name: 'Queue Assignment', subject: 'You have been assigned a queue number', status: 'Active' },
        { name: 'Interview Invitation', subject: 'Invitation for initial interview', status: 'Active' },
        { name: 'Interview Result', subject: 'Your interview result', status: 'Active' },
        { name: 'Welcome / Hired', subject: 'Congratulations! You have been hired', status: 'Active' },
        { name: 'Rejection Notice', subject: 'Application update', status: 'Active' },
    ];
    return (
        <div className="p-8 max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-3xl font-black text-surface-900 tracking-tight flex items-center gap-3">
                    <Mail size={24} className="text-primary-600" />
                    Email Templates
                </h1>
                <p className="text-surface-500 mt-1">Review lifecycle templates used for applicant notifications.</p>
            </div>

            <div className="bg-white border border-surface-200 rounded-xl shadow-sm overflow-hidden">
                {templates.map(t => (
                    <div key={t.name} className="flex items-center justify-between px-6 py-4 border-b border-surface-100 last:border-b-0 hover:bg-surface-50/70 transition-colors">
                        <div>
                            <p className="text-sm font-bold text-surface-900">{t.name}</p>
                            <p className="text-sm text-surface-500">{t.subject}</p>
                        </div>
                        <div className="flex gap-3 items-center">
                            <span className="badge status-passed">{t.status}</span>
                            <button
                                onClick={() => success('Template Editor', 'Email template editor coming soon.')}
                                className="px-3 py-1.5 border border-surface-300 bg-white rounded-sm text-xs text-surface-700 hover:bg-surface-50 transition-all inline-flex items-center gap-1.5"
                            >
                                <PencilLine size={13} />
                                Edit
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}


export function AdminNotifications() {
    return <div className="p-8"><h1 className="text-3xl font-bold text-white mb-4">Admin Notifications</h1><div className="text-gray-400">(Shared component — see below)</div></div>;
}
