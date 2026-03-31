import { motion } from 'framer-motion';
import { Trash2, ChevronRight } from 'lucide-react';
import { cn, timeAgo } from '@/utils/formatters';

interface ApplicantRowProps {
    applicant: any;
    onAction: (id: string, name: string, action: string) => void;
}

export function ApplicantRow({ applicant, onAction }: ApplicantRowProps) {
    return (
        <motion.tr
            layout
            onClick={() => onAction(applicant.id, applicant.applicant_name, 'view')}
            className="border-b border-surface-100 hover:bg-surface-50/80 transition-all cursor-pointer group"
        >
            <td className="px-6 py-4">
                <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-sm bg-primary-50 flex items-center justify-center text-primary-700 font-black text-xs border border-primary-100 uppercase italic shadow-sm group-hover:bg-primary-600 group-hover:text-white transition-all">
                        {applicant.applicant_name.charAt(0)}
                    </div>
                    <div>
                        <p className="text-xs font-black text-surface-900 uppercase italic tracking-tight group-hover:text-primary-600 transition-colors leading-none">
                            {applicant.applicant_name}
                        </p>
                        <p className="text-[9px] font-bold text-surface-400 mt-1 italic uppercase">{applicant.applicant_email}</p>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4">
                <p className="text-[10px] font-black text-surface-600 uppercase tracking-widest italic">{applicant.position_title || 'Position not specified'}</p>
                <p className="text-[9px] font-bold text-surface-300 uppercase tracking-tight italic">{applicant.department}</p>
            </td>
            <td className="px-6 py-4">
                <div className={cn(
                    "inline-flex px-2.5 py-1 text-[8px] font-black uppercase tracking-widest rounded-sm border italic shadow-sm min-w-[100px] justify-center",
                    `status-${applicant.current_status.toLowerCase().replace(/_/g, '-')}`
                )}>
                    {applicant.current_status.replace(/_/g, ' ')}
                </div>
            </td>
            <td className="px-6 py-4">
                <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest italic">{timeAgo(applicant.created_at)}</p>
            </td>
            <td className="px-6 py-4 text-right">
                <div className="flex items-center justify-end gap-2">
                    {['PASSED', 'REJECTED', 'FAILED', 'HIRED'].includes(applicant.current_status) && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onAction(applicant.id, applicant.applicant_name, 'delete');
                            }}
                            className="p-2 text-surface-400 hover:text-red-600 hover:bg-red-50 rounded-sm transition-all"
                            title="Delete Record"
                        >
                            <Trash2 size={16} />
                        </button>
                    )}
                    <div className="inline-flex p-2 group-hover:bg-primary-50 rounded-sm transition-colors text-surface-300 group-hover:text-primary-600">
                        <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                </div>
            </td>
        </motion.tr>
    );
}
