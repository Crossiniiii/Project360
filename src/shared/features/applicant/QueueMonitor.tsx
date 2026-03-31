import { useState, useEffect } from 'react';
import { useQueueStore } from '@/store/queueStore';
import { formatQueueNumber, cn } from '@/utils/formatters';
import { Bell, Volume2, VolumeX, Monitor, Zap, Tv, Clock, AlertCircle } from 'lucide-react';

export function ApplicantQueueMonitor() {
    const { queue, currentCalls, loadQueue } = useQueueStore();
    const [soundEnabled, setSoundEnabled] = useState(true);

    useEffect(() => {
        loadQueue();
        const interval = setInterval(loadQueue, 5000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        // Blinking effect removed
    }, [currentCalls]);

    const waitingQueue = queue.filter(e => e.status === 'WAITING');
    const nextFive = waitingQueue.slice(0, 5);

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header Section - Refined */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-surface-900 tracking-tighter leading-none mb-4">Live Queue Status</h1>
                    <p className="text-sm font-bold text-surface-400 uppercase tracking-widest leading-relaxed italic">
                        Real-time interface for the synchronized recruitment pipeline
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className="flex items-center gap-3 px-5 py-2.5 bg-white border border-surface-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-surface-50 transition-all shadow-sm"
                    >
                        {soundEnabled ? <Volume2 size={16} className="text-primary-600" /> : <VolumeX size={16} className="text-surface-400" />}
                        {soundEnabled ? 'Terminal Audio Active' : 'Audio Muted'}
                    </button>
                    <a
                        href="/queue-display"
                        target="_blank"
                        className="flex items-center gap-3 px-5 py-2.5 bg-[brand-red] border border-red-600 rounded-lg text-[10px] font-black text-white uppercase tracking-widest hover:bg-red-700 hover:shadow-lg transition-all shadow-md"
                    >
                        <Tv size={16} className="text-white" />
                        Peripheral Display
                    </a>
                </div>
            </div>

            {/* Currently Called Hero - Multiple Calls Support */}
            {Object.values(currentCalls).length > 0 ? (
                <div className="grid gap-6">
                    {Object.values(currentCalls).map((call, index) => (
                        <div key={call.id} className={cn(
                            "relative overflow-hidden rounded-2xl p-8 lg:p-12 transition-all duration-700 border-4 shadow-2xl",
                            index === 0 ? "border-[brand-red] bg-red-50/30 scale-[1.01]" : "border-surface-200 bg-white"
                        )}>
                            {/* Background Animation - Subtle */}
                            <div className="absolute top-0 right-0 w-1/2 h-full opacity-[0.02] pointer-events-none">
                                <Zap size={400} className="translate-x-1/4 -translate-y-1/4 rotate-12 fill-surface-900" />
                            </div>

                            <div className="relative z-10 flex flex-col items-center text-center">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="px-4 py-1.5 bg-[brand-red] rounded-sm flex items-center gap-2 shadow-md">
                                        <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white italic">Live Priority Broadcast</span>
                                    </div>
                                </div>

                                <div className="space-y-2 mb-10">
                                    <p className="text-xs font-black text-surface-400 uppercase tracking-[0.3em] mb-4">Now Being Called</p>
                                    <div className="text-center">
                                        <h2 className="text-6xl lg:text-8xl font-black tracking-tighter leading-none text-surface-900 italic">
                                            {formatQueueNumber(call.queue_number)}
                                        </h2>
                                        <p className="text-2xl lg:text-3xl font-black text-[brand-red] uppercase tracking-tight mt-2">
                                            {call.applicant_name}
                                        </p>
                                        <div className="mt-4 flex items-center justify-center gap-4">
                                            <div className="px-3 py-1 bg-surface-50 rounded-lg border border-surface-200 text-xs font-bold text-surface-600 uppercase">
                                                {call.queue_type}
                                            </div>
                                            <div className="px-3 py-1 bg-primary-50 text-primary-700 text-[10px] font-black uppercase tracking-widest rounded-full border border-primary-100 italic">
                                                NEXT PROTOCOL
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="px-12 py-8 bg-surface-50 border-2 border-surface-200 rounded-xl shadow-inner group hover:bg-white transition-all">
                                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-3">Proceed To Terminal</p>
                                    <div className="flex items-center gap-4 text-2xl lg:text-4xl font-black italic">
                                        <Monitor size={32} className="text-primary-600" />
                                        <span className="tracking-tight text-surface-900 uppercase">Station: {call.room}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="bg-white border-2 border-dashed border-surface-200 rounded-2xl py-24 text-center">
                    <div className="w-20 h-20 bg-surface-50 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-surface-100">
                        <Bell size={40} className="text-surface-200" />
                    </div>
                    <h3 className="text-xl font-black text-surface-900 uppercase tracking-tighter mb-2">Queue Standby</h3>
                    <p className="text-surface-400 text-sm italic max-w-xs mx-auto">Systems are operational. Awaiting incoming deployment tokens.</p>
                </div>
            )}

            {/* Next in Queue Grid */}
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between px-4">
                        <h2 className="text-sm font-black text-surface-900 uppercase tracking-widest italic flex items-center gap-3">
                            <Clock size={16} className="text-primary-600" />
                            Next in Pipeline
                        </h2>
                        <span className="px-3 py-1 bg-primary-50 text-primary-700 text-[10px] font-black uppercase tracking-widest rounded-full border border-primary-100 italic">
                            {waitingQueue.length} Waiting
                        </span>
                    </div>

                    <div className="space-y-4">
                        {nextFive.length === 0 ? (
                            <div className="bg-white border border-surface-200 rounded-xl p-12 text-center shadow-sm">
                                <p className="text-surface-400 text-xs font-bold uppercase tracking-widest italic">Pipeline Empty</p>
                            </div>
                        ) : (
                            nextFive.map((entry, i) => (
                                <div key={entry.id} className={cn(
                                    "bg-white border-2 rounded-xl p-6 flex items-center gap-6 group hover:translate-x-1 transition-all duration-300 shadow-sm",
                                    i === 0 ? "border-[brand-red] shadow-md shadow-red-500/5 bg-red-50/5" : "border-surface-100 hover:border-primary-500/30"
                                )}>
                                    <div className={cn(
                                        "w-12 h-12 lg:w-14 lg:h-14 rounded-lg flex items-center justify-center font-black text-lg lg:text-xl shrink-0 shadow-sm border",
                                        i === 0 ? "bg-[brand-red] text-white border-red-400" : "bg-surface-50 text-surface-400 border-surface-200"
                                    )}>
                                        {i + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3 mb-1">
                                            <p className="text-xl lg:text-2xl font-black text-surface-900 italic tracking-tighter">
                                                {formatQueueNumber(entry.queue_number)}
                                            </p>
                                            {i === 0 && (
                                                <span className="text-[9px] font-black text-[brand-red] uppercase tracking-widest italic bg-red-50 px-2 py-0.5 rounded border border-red-100">
                                                    NEXT PROTOCOL
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs font-bold text-surface-500 uppercase tracking-widest truncate">
                                            {entry.assigned_room_name || 'Verification Phase'}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-50 rounded-md border border-surface-200">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span className="text-[9px] font-black text-surface-600 uppercase tracking-widest">LIVE SYNC</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Info Column */}
                <div className="space-y-8">
                    <div className="bg-white border-2 border-primary-500 p-8 text-surface-900 relative overflow-hidden rounded-xl shadow-lg">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                        <h3 className="text-lg font-black italic mb-6 flex items-center gap-3">
                            <AlertCircle size={20} />
                            Queue Instructions
                        </h3>
                        <div className="space-y-6">
                            {[
                                { step: '01', text: 'Remain in the designated waiting lounge area' },
                                { step: '02', text: 'Enable system notifications for real-time alerts' },
                                { step: '03', text: 'Have your verification credentials ready' },
                                { step: '04', text: 'Proceed promptly when your token is broadcast' },
                            ].map(({ step, text }) => (
                                <div key={step} className="flex gap-4">
                                    <span className="text-xl font-black text-white/20 italic">{step}</span>
                                    <p className="text-sm font-bold text-white/80 italic leading-snug">{text}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-8 border-2 border-dashed border-surface-200 rounded-[2rem] text-center">
                        <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] italic mb-2">Sync Status</p>
                        <p className="text-xs font-bold text-surface-300 italic">
                            Last Refreshed {new Date().toLocaleTimeString()}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
