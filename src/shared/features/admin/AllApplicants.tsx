import { useState, useEffect } from 'react';
import { ApplicationService } from '@/services/ApplicationService';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/formatters';
import { Search, Users, Loader2, FileText } from 'lucide-react';
import { ApplicationStatus } from '@/types';

export function AdminApplicants() {
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [allApps, setAllApps] = useState<any[]>([]);
    const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL');

    useEffect(() => {
        async function loadApps() {
            setLoading(true);
            try {
                const data = await ApplicationService.getAll();
                setAllApps(data);
            } catch (error) {
                console.error("Failed to load applicants:", error);
            } finally {
                setLoading(false);
            }
        }
        loadApps();
    }, []);

    const apps = allApps.filter(a =>
        (statusFilter === 'ALL' || a.current_status === statusFilter) &&
        (!search ||
            (a.applicant_name || '').toLowerCase().includes(search.toLowerCase()) ||
            (a.position_title || '').toLowerCase().includes(search.toLowerCase()))
    );
    return (
        <div className="p-8 max-w-7xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3"><Users size={26} className="text-orange-400" /> Registry Control</h1>
                <p className="text-gray-400 mt-1">{loading ? 'Scanning Infrastructure...' : `${allApps.length} total submissions in the data bank`}</p>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                    <p className="text-sm text-gray-500 font-medium italic">Synchronizing Candidate Data...</p>
                </div>
            ) : (
                <>
                    <div className="flex flex-wrap gap-3 mb-6">
                        <div className="relative flex-1 min-w-48">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                            <input type="text" placeholder="Search applicants or positions..." value={search} onChange={e => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 bg-white/05 border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all" />
                        </div>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as ApplicationStatus | 'ALL')}
                            className="px-4 py-2.5 bg-white/05 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500">
                            <option value="ALL">All Statuses</option>
                            {['APPLIED', 'APPROVED', 'QUEUE_ASSIGNED', 'INTERVIEW_IN_PROGRESS', 'PASSED', 'FAILED', 'HIRED', 'REJECTED', 'WITHDRAWN'].map(s => (
                                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                            ))}
                        </select>
                    </div>
                    <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-white/08">
                                        <th className="pb-3 pr-4">Applicant</th>
                                        <th className="pb-3 pr-4">Position</th>
                                        <th className="pb-3 pr-4">Recruiter</th>
                                        <th className="pb-3 pr-4">Status</th>
                                        <th className="pb-3">Applied</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {apps.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-20 text-center">
                                                <FileText size={40} className="text-white/10 mx-auto mb-4" />
                                                <p className="text-gray-500 italic">No matching records found in the directory</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        apps.map(app => (
                                            <tr key={app.id} className="border-b border-white/04 hover:bg-white/04 transition-colors">
                                                <td className="py-3 pr-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-orange-600 to-red-600 rounded-lg flex items-center justify-center shrink-0">
                                                            <span className="text-xs font-bold text-white">{app.applicant_name?.charAt(0) || '?'}</span>
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-medium text-white">{app.applicant_name}</p>
                                                            <p className="text-xs text-gray-500">{app.applicant_email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <p className="text-sm text-gray-300">{app.position_title}</p>
                                                    <p className="text-xs text-gray-600">{app.department}</p>
                                                </td>
                                                <td className="py-3 pr-4 text-sm text-gray-400">{app.assigned_recruiter_name || '—'}</td>
                                                <td className="py-3 pr-4"><StatusBadge status={app.current_status} /></td>
                                                <td className="py-3 text-xs text-gray-500">{formatDate(app.applied_at)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
