import React, { useEffect, useState } from 'react';
import { useQueueStore } from '@/store/queueStore';
import { formatQueueNumber } from '@/utils/formatters';
import { Bell, Monitor, Users, ArrowRight } from 'lucide-react';
import { cn } from '@/utils/formatters';

export function QueueDisplay() {
    const { queue, loadQueue } = useQueueStore();
    const [time, setTime] = useState(new Date());
    const [lastCalledInitial, setLastCalledInitial] = useState<string | null>(null);
    const [lastCalledFinal, setLastCalledFinal] = useState<string | null>(null);
    const [blinkingInitial, setBlinkingInitial] = useState(false);
    const [blinkingFinal, setBlinkingFinal] = useState(false);

    useEffect(() => {
        loadQueue();
        const queueInterval = setInterval(() => loadQueue(), 3000);
        const clockInterval = setInterval(() => setTime(new Date()), 1000);
        return () => { clearInterval(queueInterval); clearInterval(clockInterval); };
    }, []);

    // Derived states
    const initialCalled = queue
        .filter(e => e.status === 'CALLED' && e.queue_type === 'INITIAL')
        .sort((a, b) => new Date(b.called_at || 0).getTime() - new Date(a.called_at || 0).getTime())[0];

    const finalCalled = queue
        .filter(e => e.status === 'CALLED' && e.queue_type === 'FINAL')
        .sort((a, b) => new Date(b.called_at || 0).getTime() - new Date(a.called_at || 0).getTime())[0];

    const initialWaiting = queue.filter(e => e.status === 'WAITING' && e.queue_type === 'INITIAL').slice(0, 5);
    const finalWaiting = queue.filter(e => e.status === 'WAITING' && e.queue_type === 'FINAL').slice(0, 5);

    // Watch for new calls to trigger blinking
    useEffect(() => {
        if (initialCalled?.id && initialCalled.id !== lastCalledInitial) {
            setLastCalledInitial(initialCalled.id);
            setBlinkingInitial(true);
            const t = setTimeout(() => setBlinkingInitial(false), 10000);
            return () => clearTimeout(t);
        }
    }, [initialCalled?.id]);

    useEffect(() => {
        if (finalCalled?.id && finalCalled.id !== lastCalledFinal) {
            setLastCalledFinal(finalCalled.id);
            setBlinkingFinal(true);
            const t = setTimeout(() => setBlinkingFinal(false), 10000);
            return () => clearTimeout(t);
        }
    }, [finalCalled?.id]);

    return (
        <div className="min-h-screen flex flex-col overflow-hidden" style={{ background: 'linear-gradient(135deg, #020617 0%, #0f1729 50%, #020617 100%)' }}>
            {/* Top bar - Professional Microsoft Style */}
            <div className="flex items-center justify-between px-10 py-5 border-b border-white/10 bg-black/20 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary-600 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/20">
                        <Monitor size={24} className="text-white" />
                    </div>
                    <div>
                        <h1 className="font-black text-white text-2xl tracking-tighter italic uppercase leading-none">RecruitMS</h1>
                        <p className="text-[10px] font-black text-primary-500 uppercase tracking-[0.3em] mt-1 italic">Protocol Nexus v4.2</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-4xl font-black text-white font-mono tabular-nums leading-none tracking-tight italic">
                        {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </p>
                    <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mt-2 italic">
                        {time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                </div>
            </div>

            <div className="flex flex-1 divide-x divide-white/10 relative">
                {/* Sector Grid Overlay */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

                {/* INITIAL SECTOR */}
                <SectorDisplay
                    title="Initial Interview"
                    subtitle="Phase 01: Strategic Screening"
                    currentCall={initialCalled}
                    waitingList={initialWaiting}
                    isBlinking={blinkingInitial}
                    themeColor="primary"
                />

                {/* FINAL SECTOR */}
                <SectorDisplay
                    title="Final Interview"
                    subtitle="Phase 02: Selection Directive"
                    currentCall={finalCalled}
                    waitingList={finalWaiting}
                    isBlinking={blinkingFinal}
                    themeColor="vibrant"
                />
            </div>

            {/* Sub-footer */}
            <div className="py-4 border-t border-white/10 text-center bg-black/40 backdrop-blur-sm">
                <p className="text-[10px] text-surface-500 uppercase tracking-[0.5em] font-black italic animate-pulse">
                    Live Data Link Active • Refreshing every 3 seconds • Secure Interview Protocol v4.2
                </p>
            </div>
        </div>
    );
}

function SectorDisplay({ title, subtitle, currentCall, waitingList, isBlinking, themeColor }: any) {
    const isPrimary = themeColor === 'primary';
    const accentColor = isPrimary ? 'text-primary-500' : 'text-vibrant-pink';
    const bgColor = isPrimary ? 'bg-primary-600' : 'bg-vibrant-pink';
    const ringColor = isPrimary ? 'ring-primary-500/30' : 'ring-vibrant-pink/30';
    const shadowColor = isPrimary ? 'shadow-primary-500/20' : 'shadow-vibrant-pink/20';

    return (
        <div className="flex-1 flex flex-col p-10 relative z-10">
            {/* Sector Header */}
            <div className="mb-10 flex items-center justify-between">
                <div>
                    <h2 className="text-4xl font-black text-white italic uppercase tracking-tighter leading-none mb-2">
                        {title}
                    </h2>
                    <p className={cn("text-[10px] font-black uppercase tracking-[0.3em] italic opacity-60", accentColor)}>
                        {subtitle}
                    </p>
                </div>
                <div className={cn("px-4 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest italic", isPrimary ? "border-primary-500/30 text-primary-400" : "border-vibrant-pink/30 text-vibrant-pink")}>
                    Sector Alpha
                </div>
            </div>

            {/* Now Calling Area */}
            <div className="flex-1 flex flex-col items-center justify-center mb-10">
                {currentCall ? (
                    <div key={currentCall.id} className={cn(
                        "text-center transition-all duration-700 w-full max-w-xl p-12 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl ring-1 ring-white/10",
                        isBlinking && "animate-pulse-glow"
                    )}>
                        <div className="flex items-center justify-center gap-4 mb-8">
                            <Bell size={32} className={cn("animate-bounce", accentColor)} />
                            <span className="text-white font-black text-2xl uppercase tracking-[0.2em] italic">Now Calling</span>
                            <Bell size={32} className={cn("animate-bounce", accentColor)} />
                        </div>

                        <div className="mb-8">
                            <p className="text-[10rem] font-black text-white leading-none tracking-tighter italic drop-shadow-[0_0_80px_rgba(255,255,255,0.1)]">
                                {formatQueueNumber(currentCall.queue_number)}
                            </p>
                        </div>

                        <div className="space-y-6">
                            <div className={cn("inline-block px-12 py-5 rounded-2xl border bg-black/20 shadow-2xl", isPrimary ? "border-primary-500/50" : "border-vibrant-pink/50")}>
                                <p className="text-5xl font-black text-white uppercase italic tracking-tight">{currentCall.applicant_name}</p>
                            </div>

                            <div className="flex items-center justify-center gap-4 mt-8">
                                <div className={cn("w-3 h-3 rounded-full animate-ping", bgColor)} />
                                <p className="text-2xl text-surface-400 font-bold uppercase tracking-tight italic">
                                    Proceed to <span className="text-white text-4xl font-black">Room {currentCall.room}</span>
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center opacity-30">
                        <div className="w-24 h-24 rounded-full border-2 border-white/20 flex items-center justify-center mx-auto mb-6">
                            <Users size={40} className="text-white" />
                        </div>
                        <p className="text-3xl font-black text-white uppercase italic mb-2">Standby</p>
                        <p className="text-sm font-bold text-surface-400 uppercase tracking-widest italic">Monitoring Frequency...</p>
                    </div>
                )}
            </div>

            {/* Waiting List Area */}
            <div className="bg-black/20 rounded-2xl p-8 border border-white/05 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xs font-black text-white uppercase tracking-[0.3em] flex items-center gap-3 italic">
                        <div className={cn("w-2 h-2 rounded-full animate-pulse", bgColor)} />
                        Next Directive Queue
                    </h3>
                    <span className="text-[10px] font-bold text-surface-500 uppercase italic tracking-widest">
                        {waitingList.length} Units Pipeline
                    </span>
                </div>

                {waitingList.length === 0 ? (
                    <div className="py-6 border-t border-white/05 flex flex-col items-center justify-center gap-2">
                        <p className="text-surface-600 text-[10px] font-black uppercase italic tracking-widest">No active units in queue</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3">
                        {waitingList.map((entry: any, i: number) => (
                            <div key={entry.id} className={cn(
                                "flex items-center gap-6 p-4 rounded-xl transition-all border group",
                                i === 0
                                    ? cn("bg-white/10 ring-1 border-white/20 overflow-hidden", ringColor, shadowColor)
                                    : "bg-white/5 border-white/05 hover:bg-white/10"
                            )}>
                                {i === 0 && <div className={cn("absolute left-0 top-0 w-1 h-full", bgColor)} />}
                                <div className={cn(
                                    "w-10 h-10 rounded-lg flex items-center justify-center font-black text-sm italic transition-transform group-hover:scale-110 shadow-sm",
                                    i === 0 ? bgColor + " text-white" : "bg-white/5 text-surface-500"
                                )}>
                                    {(i + 1).toString().padStart(2, '0')}
                                </div>
                                <div className="flex-1 flex items-center justify-between">
                                    <p className={cn(
                                        "text-2xl font-black italic tracking-tighter leading-none",
                                        i === 0 ? "text-white" : "text-surface-500"
                                    )}>
                                        {formatQueueNumber(entry.queue_number)}
                                    </p>
                                    <p className={cn(
                                        "text-[10px] font-black uppercase italic tracking-widest opacity-40",
                                        i === 0 ? "text-white" : "text-surface-500"
                                    )}>
                                        {entry.assigned_room_name || 'Designated Station'}
                                    </p>
                                </div>
                                {i === 0 && (
                                    <div className={cn("bg-white/10 px-3 py-1 rounded text-[8px] font-black uppercase tracking-widest italic animate-pulse", accentColor)}>
                                        Next
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
