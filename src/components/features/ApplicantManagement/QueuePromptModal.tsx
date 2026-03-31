import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Clock3 } from 'lucide-react';
import { useLoading } from '@/components/common/GlobalLoading';

interface QueuePromptModalProps {
    showQueuePrompt: { name: string; queueType: string };
    setShowQueuePrompt: (val: any) => void;
    confirmQueue: () => void;
}

export function QueuePromptModal({
    showQueuePrompt, setShowQueuePrompt, confirmQueue
}: QueuePromptModalProps) {
    const { isLoading } = useLoading();
    const isQueueing = isLoading;

    return createPortal(
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => !isQueueing && setShowQueuePrompt(null)}
                className="absolute inset-0 bg-surface-950/60 backdrop-blur-xl"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-lg bg-white border border-surface-300 shadow-[0_32px_120px_-12px_rgba(0,0,0,0.4)] rounded-sm overflow-hidden"
            >
                <div className="p-12 space-y-8">
                    <div className="space-y-4 text-center">
                        <div className="w-16 h-16 bg-primary-50 rounded-md flex items-center justify-center mx-auto border border-primary-100 mb-4">
                            <Clock3 size={28} className="text-[#0078d4]" />
                        </div>
                        <h2 className="text-2xl font-bold text-surface-900 tracking-tight">Queue Applicant</h2>
                        <p className="text-surface-500 font-medium text-sm">
                            Add {showQueuePrompt.name} to the {showQueuePrompt.queueType.toLowerCase()} waiting list?
                        </p>
                    </div>

                    <div className="flex gap-4 pt-4">
                        <button
                            disabled={isQueueing}
                            onClick={() => setShowQueuePrompt(null)}
                            className="flex-1 px-6 py-3 text-xs font-bold text-surface-600 border border-surface-200 rounded hover:bg-surface-50 transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={isQueueing}
                            onClick={confirmQueue}
                            className="flex-[2] px-6 py-3 bg-[#0078d4] text-white text-xs font-bold uppercase tracking-wider rounded shadow-sm hover:bg-[#005a9e] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Add to Queue
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>,
        document.body
    );
}
