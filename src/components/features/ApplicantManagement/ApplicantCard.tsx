import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/utils/formatters';

interface ApplicantCardProps {
    applicant: any;
    onAction: (id: string, name: string, action: string) => void;
}

export function ApplicantCard({ applicant, onAction }: ApplicantCardProps) {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, scale: 1.01, boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)" }}
            onClick={() => onAction(applicant.id, applicant.applicant_name, 'view')}
            className="bg-white border border-surface-200 p-6 rounded-md shadow-sm cursor-pointer group transition-all"
        >
            <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 bg-primary-50 rounded-md flex items-center justify-center text-[#0078d4] font-bold text-xl border border-primary-100 group-hover:bg-[#0078d4] group-hover:text-white transition-colors">
                    {applicant.applicant_name.charAt(0)}
                </div>
                <div className="flex flex-col items-end gap-2">
                    <div className={cn(
                        "px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-sm border",
                        `status-${applicant.current_status.toLowerCase().replace(/_/g, '-')}`
                    )}>
                        {applicant.current_status.replace(/_/g, ' ')}
                    </div>
                </div>
            </div>
            <div className="space-y-1 mb-6">
                <h3 className="text-base font-bold text-surface-900 group-hover:text-[#0078d4] transition-colors leading-tight truncate">
                    {applicant.applicant_name}
                </h3>
                <p className="text-xs font-medium text-surface-500 truncate">
                    {applicant.position_title || 'Position not specified'}
                </p>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-surface-100">
                <span className="text-[11px] font-semibold text-surface-400">{applicant.department}</span>
                <ChevronRight size={14} className="text-surface-300 group-hover:translate-x-1 transition-transform" />
            </div>
        </motion.div>
    );
}
