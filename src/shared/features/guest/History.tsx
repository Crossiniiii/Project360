import { StatusBadge } from '@/components/common/StatusBadge';
import { BookOpen } from 'lucide-react';

export function FinalInterviewHistory() {
    const completed = db.applications.filter(a => ['HIRED', 'REJECTED', 'NOT_ELIGIBLE_FOR_REHIRE', 'FINAL_INTERVIEW_SCHEDULED'].includes(a.current_status));
    return (
        <div className="p-8 max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold text-white mb-8 flex items-center gap-3"><BookOpen size={26} className="text-purple-400" /> Interview History</h1>
            {completed.length === 0 ? (
                <div className="card text-center py-16"><p className="text-gray-400">No completed final interviews yet.</p></div>
            ) : (
                <div className="space-y-3">
                    {completed.map(app => (
                        <div key={app.id} className="card flex flex-wrap items-center gap-4 justify-between">
                            <div>
                                <h3 className="font-semibold text-white">{app.applicant_name}</h3>
                                <p className="text-sm text-gray-400">{app.position_title} · {app.department}</p>
                                <p className="text-xs text-gray-600">{formatDateTime(app.updated_at)}</p>
                            </div>
                            <StatusBadge status={app.current_status} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
