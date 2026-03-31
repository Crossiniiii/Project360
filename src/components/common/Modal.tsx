import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/utils/formatters';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

export function Modal({ open, onClose, title, children, size = 'md', className }: ModalProps) {
    if (!open) return null;

    const sizeClass = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 md:p-8" onClick={onClose}>
            <div className="absolute inset-0 bg-surface-900/40 backdrop-blur-md transition-opacity" />
            <div
                className={cn('relative bg-white border border-surface-200 rounded-xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] w-full max-h-[90vh] flex flex-col overflow-hidden animate-fade-in', sizeClass, className)}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-6 bg-surface-50 border-b border-surface-200 shrink-0">
                    <h2 className="text-sm font-bold text-surface-900 uppercase tracking-tight italic">{title}</h2>
                    <button onClick={onClose} className="p-1.5 rounded-sm hover:bg-surface-200 transition-colors text-surface-400 hover:text-surface-700">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-8 overflow-y-auto custom-scrollbar flex-1">{children}</div>
            </div>
        </div>,
        document.body
    );
}

interface ConfirmDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message?: string;
    confirmText?: string;
    confirmClass?: string;
    loading?: boolean;
    children?: ReactNode;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = 'Confirm', confirmClass = 'bg-red-600 hover:bg-red-500', loading, children }: ConfirmDialogProps) {
    return (
        <Modal open={open} onClose={onClose} title={title} size="sm">
            {message && <p className="text-surface-600 mb-6 leading-relaxed italic">{message}</p>}
            {children && <div className="mb-6">{children}</div>}
            <div className="flex gap-3 justify-end">
                <button onClick={onClose} className="px-5 py-2 rounded-sm bg-white border border-surface-400 text-surface-500 hover:text-surface-900 transition-all text-[10px] font-black uppercase tracking-widest italic">
                    Cancel
                </button>
                <button
                    onClick={onConfirm}
                    disabled={loading}
                    className={cn(
                        "px-6 py-2 rounded-sm text-white text-[10px] font-black uppercase tracking-widest italic transition-all disabled:opacity-50 shadow-sm",
                        confirmClass
                    )}
                >
                    {loading ? 'Processing...' : confirmText}
                </button>
            </div>
        </Modal>
    );
}
