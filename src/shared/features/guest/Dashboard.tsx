import React, { useState } from 'react';
import { db, updatePositionOnHire } from '@/services/mockData';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/common/Toast';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/Modal';
import { formatDate } from '@/utils/formatters';
import { Star, Send } from 'lucide-react';
import { cn } from '@/utils/formatters';
import { motion, AnimatePresence } from 'framer-motion';

export function FinalInterviewDashboard() {
    const { user } = useAuthStore();
    const { success, error: _error } = useToast();
    const [confirm, setConfirm] = useState<string | null>(null);
    const [recommendation, setRecommendation] = useState('');
    const [rating, setRating] = useState(0);
    const [notes, setNotes] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    const passed = db.applications.filter(a => a.current_status === 'PASSED');
    const finalQuestions = db.questions.filter(q => q.question_type === 'final' && q.is_active);
    const [responses, setResponses] = useState<Record<string, string | number>>({});

    const handleSubmit = (appId: string) => {
        if (!recommendation) { error('Required', 'Please select a hiring recommendation.'); return; }
        const idx = db.applications.findIndex(a => a.id === appId);
        if (idx !== -1) {
            db.applications[idx] = {
                ...db.applications[idx],
                current_status: recommendation as any,
                updated_at: new Date().toISOString(),
            };
            if (recommendation === 'HIRED') {
                updatePositionOnHire();
            }
        }
        setConfirm(null);
        setRecommendation('');
        setRating(0);
        setNotes('');
        setResponses({});
        success('Decision Submitted', 'Final interview decision recorded.');
        setRefreshKey(k => k + 1);
    };

    return (
        <div key={refreshKey} className="space-y-6 animate-fade-in">
            {/* Header Section */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800 tracking-tight flex items-center gap-2">
                        Final Interviews
                    </h1>
                    <p className="text-surface-500 text-sm mt-1 uppercase tracking-widest font-bold">
                        {passed.length} candidate{passed.length !== 1 ? 's' : ''} awaiting terminal evaluation
                    </p>
                </div>
            </div>

            {passed.length === 0 ? (
                <div className="bg-white border border-dashed border-surface-300 rounded-sm py-20 text-center shadow-sm">
                    <Star size={40} className="text-surface-200 mx-auto mb-4" />
                    <h3 className="text-sm font-bold text-surface-800 uppercase tracking-tight">Queue Empty</h3>
                    <p className="text-xs text-surface-400 mt-1">No candidates are currently ready for evaluation.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {passed.map(app => (
                        <div key={app.id} className="bg-white border border-surface-300 rounded-sm p-6 shadow-sm hover:border-primary-400 transition-all group">
                            <div className="flex flex-wrap items-center justify-between gap-6 pb-6 border-b border-surface-100 last:border-0 last:pb-0">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-primary-50 border border-primary-200 rounded-sm flex items-center justify-center shrink-0">
                                        <span className="text-lg font-bold text-primary-700 uppercase">{app.applicant_name.charAt(0)}</span>
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-surface-900 group-hover:text-primary-700 transition-colors uppercase tracking-tight">{app.applicant_name}</h3>
                                        <p className="text-[10px] font-bold text-surface-500 uppercase tracking-widest mt-0.5">{app.position_title} · {app.department}</p>
                                        <p className="text-[9px] font-semibold text-surface-400 mt-1 uppercase">Applied {formatDate(app.applied_at)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 ml-auto">
                                    <StatusBadge status={app.current_status} />
                                    <button
                                        onClick={() => setConfirm(confirm === app.id ? null : app.id)}
                                        className="premium-btn px-6 py-2 rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-sm flex items-center gap-2">
                                        <Send size={14} /> Evaluation Console
                                    </button>
                                </div>
                            </div>

                            <AnimatePresence>
                                {confirm === app.id && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="mt-8 space-y-8 bg-surface-50 p-6 rounded-sm border border-surface-200">
                                            <h3 className="text-[10px] font-bold text-surface-500 uppercase tracking-widest border-b border-surface-200 pb-3">Final Decision Protocol</h3>

                                            <div className="space-y-6">
                                                {finalQuestions.map(q => (
                                                    <div key={q.id}>
                                                        <label className="block text-[10px] font-bold text-surface-600 uppercase tracking-tight mb-3">
                                                            {q.question_order}. {q.question_text}
                                                        </label>
                                                        {q.answer_type === 'text' && (
                                                            <textarea
                                                                value={String(responses[q.id] || '')}
                                                                onChange={e => setResponses(r => ({ ...r, [q.id]: e.target.value }))}
                                                                rows={3}
                                                                className="w-full px-3 py-2 bg-white border border-surface-300 rounded-sm text-xs text-surface-800 placeholder-surface-400 focus:outline-none focus:border-primary-500 transition-all font-medium"
                                                                placeholder="Enter detailed evaluation..."
                                                            />
                                                        )}
                                                        {q.answer_type === 'rating' && (
                                                            <div className="flex gap-2">
                                                                {[1, 2, 3, 4, 5].map(n => (
                                                                    <button key={n} type="button" onClick={() => setResponses(r => ({ ...r, [q.id]: n }))}
                                                                        className={cn(
                                                                            "w-8 h-8 rounded-sm text-[10px] font-bold uppercase border transition-all",
                                                                            responses[q.id] === n
                                                                                ? "bg-primary-600 border-primary-600 text-white shadow-sm"
                                                                                : "bg-white border-surface-300 text-surface-500 hover:border-primary-500 hover:text-primary-600"
                                                                        )}>
                                                                        {n}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}

                                                <div className="pt-4 border-t border-surface-200">
                                                    <label className="block text-[10px] font-bold text-surface-600 uppercase tracking-tight mb-4 text-center">Executive Sentiment</label>
                                                    <div className="flex justify-center gap-3 mb-6">
                                                        {[1, 2, 3, 4, 5].map(n => (
                                                            <button key={n} type="button" onClick={() => setRating(n)}
                                                                className={cn(
                                                                    "w-10 h-10 rounded-sm flex items-center justify-center transition-all border",
                                                                    rating >= n
                                                                        ? "bg-amber-50 border-amber-400 text-amber-600 shadow-sm"
                                                                        : "bg-white border-surface-300 text-surface-400 hover:border-amber-400 hover:text-amber-500"
                                                                )}>
                                                                <Star size={18} fill={rating >= n ? 'currentColor' : 'none'} />
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <textarea
                                                        value={notes}
                                                        onChange={e => setNotes(e.target.value)}
                                                        rows={2}
                                                        placeholder="Final summary notes..."
                                                        className="w-full px-3 py-2 bg-white border border-surface-300 rounded-sm text-xs text-surface-800 placeholder-surface-400 outline-none focus:border-primary-500 font-medium"
                                                    />
                                                </div>

                                                <div className="pt-4 border-t border-surface-200">
                                                    <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-4">Official Determination *</label>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                                        {[
                                                            { value: 'HIRED', label: '✅ HIRE', color: 'border-emerald-600 text-emerald-700 bg-emerald-50' },
                                                            { value: 'REJECTED', label: '❌ REJECT', color: 'border-red-600 text-red-700 bg-red-50' },
                                                            { value: 'FINAL_INTERVIEW_SCHEDULED', label: '📅 HOLD', color: 'border-primary-600 text-primary-700 bg-primary-50' },
                                                            { value: 'NOT_ELIGIBLE_FOR_REHIRE', label: '🚫 FLAG', color: 'border-surface-600 text-surface-700 bg-surface-100' },
                                                        ].map(({ value, label, color }) => (
                                                            <button key={value} type="button" onClick={() => setRecommendation(value)}
                                                                className={cn(
                                                                    "py-2 rounded-sm border text-[10px] font-bold uppercase tracking-widest transition-all",
                                                                    recommendation === value
                                                                        ? `${color} border-2 shadow-sm`
                                                                        : "bg-white border-surface-200 text-surface-500 hover:border-surface-400 hover:text-surface-700"
                                                                )}>
                                                                {label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="flex justify-end gap-2 pt-6 border-t border-surface-200">
                                                    <button type="button" onClick={() => setConfirm(null)} className="px-5 py-2 text-[10px] font-bold uppercase tracking-widest text-surface-500 hover:text-surface-800 transition-all">Cancel</button>
                                                    <button type="button" onClick={() => handleSubmit(app.id)}
                                                        className="premium-btn px-8 py-2 rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-md flex items-center gap-2">
                                                        <Send size={14} /> Commit Decision
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

