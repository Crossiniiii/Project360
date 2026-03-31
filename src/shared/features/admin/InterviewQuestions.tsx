import { useState, useEffect } from 'react';
import { QuestionService } from '@/shared/services/QuestionService';
import { Modal, ConfirmDialog } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { BookOpen, Plus, ToggleLeft, ToggleRight, Trash2, Loader2 } from 'lucide-react';
import { cn } from '@/shared/utils/formatters';

export function InterviewQuestions() {
    const { success, error: toastError } = useToast();
    const [modal, setModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [allQuestions, setAllQuestions] = useState<any[]>([]);
    const [delConfirm, setDelConfirm] = useState<string | null>(null);
    const [form, setForm] = useState({ question_text: '', answer_type: 'text', question_type: 'initial', is_required: true, max_length: 500 });

    const loadQuestions = async () => {
        setLoading(true);
        try {
            const data = await QuestionService.getAll();
            setAllQuestions(data);
        } catch (e) {
            toastError('Failed to load', 'Could not retrieve interview bank.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadQuestions();
    }, []);

    const questions = allQuestions
        .filter(q => q.question_type === 'initial')
        .sort((a, b) => (a.question_order || 0) - (b.question_order || 0));

    const handleAdd = async () => {
        if (!form.question_text.trim()) return;
        setSubmitting(true);
        try {
            await QuestionService.add({
                question_type: 'initial',
                question_text: form.question_text,
                answer_type: form.answer_type as any,
                max_length: form.answer_type === 'text' ? form.max_length : undefined,
                is_required: form.is_required,
                question_order: questions.length + 1,
                is_active: true,
            });
            setModal(false);
            setForm({ question_text: '', answer_type: 'text', question_type: 'initial', is_required: true, max_length: 500 });
            success('Question Added', 'New question has been added to the bank.');
            await loadQuestions();
        } catch (e) {
            toastError('Addition Failed', 'Could not save the new question.');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleActive = async (id: string, current: boolean) => {
        try {
            await QuestionService.update(id, { is_active: !current });
            setAllQuestions(prev => prev.map(q => q.id === id ? { ...q, is_active: !current } : q));
        } catch (e) {
            toastError('Update Failed', 'Could not change question status.');
        }
    };

    const handleDelete = async () => {
        if (!delConfirm) return;
        try {
            await QuestionService.delete(delConfirm);
            success('Deleted', 'Question removed.');
            setAllQuestions(prev => prev.filter(q => q.id !== delConfirm));
        } catch (e) {
            toastError('Delete Failed', 'Could not remove the question.');
        } finally {
            setDelConfirm(null);
        }
    };

    return (
        <div className="space-y-10 animate-fade-in pb-12 max-w-[1200px] mx-auto p-2">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-surface-200">
                <div>
                    <h1 className="text-5xl font-black text-surface-900 tracking-tighter italic uppercase leading-none flex items-center gap-4">
                        <BookOpen size={36} className="text-primary-600" />
                        Interview Bank
                    </h1>
                    <div className="flex items-center gap-3 mt-4">
                        <span className="text-[10px] font-black bg-primary-600 text-white px-3 py-1 rounded-sm uppercase tracking-[0.2em] italic shadow-sm">Assets</span>
                        <p className="text-surface-500 text-[10px] uppercase tracking-[0.2em] font-black italic">
                            Manage initial interview questions
                        </p>
                    </div>
                </div>
                <button onClick={() => setModal(true)} className="premium-btn flex items-center gap-3 px-8 py-3 rounded-sm text-white text-[11px] font-black uppercase tracking-[0.2em] shadow-lg active:scale-[0.98] transition-all">
                    <Plus size={16} /> Add Question
                </button>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] italic">Synchronizing Protocol Bank...</p>
                </div>
            ) : questions.length === 0 ? (
                <div className="text-center py-20 bg-white border border-dashed border-surface-300 rounded-sm shadow-sm">
                    <div className="w-16 h-16 bg-surface-50 rounded-sm border border-surface-200 flex items-center justify-center mx-auto mb-5 shadow-inner">
                        <BookOpen size={28} className="text-surface-300" />
                    </div>
                    <h3 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em] italic mb-2">No Questions Found</h3>
                    <p className="text-surface-400 text-[10px] font-black uppercase tracking-widest italic">Add your first question to the interview bank.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {questions.map((q, i) => (
                        <div key={q.id} className={cn(
                            "bg-white border border-surface-200 p-6 rounded-sm shadow-sm ring-1 ring-black/5 transition-all hover:border-primary-500 group",
                            !q.is_active && 'opacity-50'
                        )}>
                            <div className="flex items-start gap-5">
                                <span className="w-10 h-10 rounded-sm bg-primary-50 text-primary-600 text-sm flex items-center justify-center shrink-0 font-black border border-primary-100 shadow-inner">{i + 1}</span>
                                <div className="flex-1">
                                    <p className="text-sm font-black text-surface-900 leading-relaxed italic uppercase tracking-tight">{q.question_text}</p>
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        <span className="px-2.5 py-1 bg-surface-50 border border-surface-200 rounded-sm text-[9px] uppercase font-black text-surface-500 tracking-widest flex items-center gap-1.5 italic">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-600" />
                                            Type: {q.answer_type.replace('_', ' ')}
                                        </span>
                                        {q.is_required && (
                                            <span className="px-2.5 py-1 bg-red-50 border border-red-200 rounded-sm text-[9px] uppercase font-black text-red-600 tracking-widest italic">
                                                Required
                                            </span>
                                        )}
                                        <span className={cn(
                                            "px-2.5 py-1 border rounded-sm text-[9px] uppercase font-black tracking-widest italic",
                                            q.is_active
                                                ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                                                : "bg-surface-50 border-surface-200 text-surface-400"
                                        )}>
                                            {q.is_active ? 'Online' : 'Protocol Suspended'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <button onClick={() => toggleActive(q.id, q.is_active)}
                                        className="p-2.5 bg-surface-50 border border-surface-200 rounded-sm text-surface-400 hover:text-primary-600 transition-all hover:border-primary-300 shadow-inner"
                                        title={q.is_active ? 'Suspend' : 'Activate'}>
                                        {q.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                    </button>
                                    <button onClick={() => setDelConfirm(q.id)}
                                        className="p-2.5 bg-surface-50 border border-surface-200 rounded-sm text-surface-400 hover:text-red-500 transition-all hover:border-red-300 shadow-inner"
                                        title="Delete">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal open={modal} onClose={() => setModal(false)} title="Add Interview Protocol" size="md">
                <div className="space-y-4">
                    <div>
                        <label className="block text-[10px] font-black text-surface-400 uppercase tracking-widest mb-1.5 italic">Data Format</label>
                        <select value={form.answer_type} onChange={e => setForm(f => ({ ...f, answer_type: e.target.value }))}
                            className="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-sm text-sm text-surface-900 focus:outline-none focus:border-primary-500 transition-all font-black italic uppercase tracking-tight">
                            {['text', 'rating', 'yes_no', 'multiple_choice'].map(t => <option key={t} value={t} className="capitalize">{t.replace('_', ' ')}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] font-black text-surface-400 uppercase tracking-widest mb-1.5 italic">Question Telemetry *</label>
                        <textarea value={form.question_text} onChange={e => setForm(f => ({ ...f, question_text: e.target.value }))}
                            rows={3} placeholder="Enter the interview question payload..."
                            className="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-sm text-sm text-surface-900 resize-none focus:outline-none focus:border-primary-500 transition-all font-medium placeholder:italic placeholder:text-surface-300" />
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-surface-50 border border-surface-200 rounded-sm">
                        <input type="checkbox" id="req-check" checked={form.is_required} onChange={e => setForm(f => ({ ...f, is_required: e.target.checked }))} className="w-4 h-4 rounded border-surface-200 accent-primary-600" />
                        <label htmlFor="req-check" className="text-[10px] font-black text-surface-500 uppercase tracking-widest cursor-pointer select-none italic">Mandatory Field Completion</label>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-surface-100">
                        <button onClick={() => setModal(false)} className="px-6 py-3 bg-surface-50 border border-surface-200 rounded-sm text-[10px] font-black text-surface-500 uppercase tracking-widest hover:text-surface-900 transition-all italic">Abort</button>
                        <button onClick={handleAdd} disabled={submitting} className="premium-btn px-8 py-3 rounded-sm text-[10px] font-black text-white uppercase tracking-widest shadow-lg active:scale-[0.98] disabled:opacity-50 flex items-center gap-2 italic">
                            {submitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                            {submitting ? 'Transmitting...' : 'Commit Protocol'}
                        </button>
                    </div>
                </div>
            </Modal>

            <ConfirmDialog open={!!delConfirm} onClose={() => setDelConfirm(null)} onConfirm={handleDelete}
                title="Wipe Protocol?" message="This action will permanently purge this question from the central data bank." confirmText="Purge Selection" />
        </div>
    );
}
