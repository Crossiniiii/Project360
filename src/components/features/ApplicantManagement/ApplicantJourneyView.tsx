import { ChevronRight, Trash2 } from 'lucide-react';
import { cn, timeAgo } from '@/utils/formatters';

interface ApplicantJourneyViewProps {
    applications: any[];
    onViewSubmission: (app: any) => void;
}

export function ApplicantJourneyView({ applications, onViewSubmission }: ApplicantJourneyViewProps) {
    return (
        <div className="bg-white border border-surface-200 rounded-md overflow-hidden shadow-sm">
            <div className="bg-surface-50 px-6 py-3 flex items-center justify-between border-b border-surface-200">
                <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">Candidate Registry</p>
                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">{applications.length} Records</p>
            </div>
            <div className="divide-y divide-surface-100">
                {applications.map((app) => (
                    <button
                        key={app.id}
                        onClick={() => onViewSubmission(app)}
                        className="w-full text-left px-6 py-4 hover:bg-surface-50 transition-colors flex items-center gap-6"
                    >
                        <div className="w-10 h-10 bg-white border border-surface-200 text-[#0078d4] flex items-center justify-center text-lg font-bold rounded-md shadow-sm">
                            {app.applicant_name.charAt(0)}
                        </div>
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                            <div>
                                <p className="text-sm font-bold text-surface-900 tracking-tight">{app.applicant_name}</p>
                                <p className="text-xs font-medium text-surface-500 mt-0.5 truncate">{app.applicant_email}</p>
                            </div>
                            <div className="md:col-span-2">
                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider leading-none mb-1">Position</p>
                                <p className="text-xs font-semibold text-surface-900 leading-tight">{app.position_title} <span className="text-surface-300 mx-1">•</span> {app.department}</p>
                            </div>
                            <div className="flex items-center justify-end gap-3">
                                <span className={cn(
                                    "px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-sm border shadow-sm",
                                    app.current_status === 'PASSED' ? "text-emerald-700 bg-emerald-50 border-emerald-200" :
                                        app.current_status === 'FAILED' || app.current_status === 'REJECTED' ? "text-red-700 bg-red-50 border-red-200" :
                                            "text-[#0078d4] bg-primary-50 border-primary-200"
                                )}>
                                    {app.current_status.replace(/_/g, ' ')}
                                </span>
                                <span className="text-[11px] font-medium text-surface-400">Updated {timeAgo(app.updated_at || app.applied_at)}</span>
                                {['PASSED', 'REJECTED', 'FAILED', 'HIRED'].includes(app.current_status) && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onViewSubmission({ ...app, action: 'delete' });
                                        }}
                                        className="p-2 text-surface-400 hover:text-red-600 hover:bg-red-50 rounded-sm transition-all"
                                        title="Delete Record"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                                <ChevronRight size={16} className="text-surface-300" />
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
