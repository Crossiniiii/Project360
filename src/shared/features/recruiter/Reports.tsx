import React, { useEffect, useState } from 'react';
import { ApplicationService } from '@/services/ApplicationService';
import { PositionService } from '@/services/PositionService';
import { QueueService } from '@/services/QueueService';
import { useAuthStore } from '@/store/authStore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { generateDailyData } from '@/utils/formatters';
import { TrendingUp, PieChart as PieIcon, BarChart3, Activity, Loader2 } from 'lucide-react';
import { cn } from '@/utils/formatters';

const COLORS = ['var(--color-primary-600)', 'var(--color-emerald-600)', 'var(--color-purple-600)', 'var(--color-vibrant-pink)', 'var(--color-orange-600)', 'var(--color-primary-800)'];

export function RecruiterReports() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        apps: [] as any[],
        positions: [] as any[],
        queue: [] as any[]
    });

    const { user } = useAuthStore();

    useEffect(() => {
        async function loadReportsData() {
            if (!user) return;
            setLoading(true);
            try {
                const [apps, positions, queue] = await Promise.all([
                    ApplicationService.getAll().catch(err => { console.error("Error fetching applications:", err); return []; }),
                    PositionService.getAll().catch(err => { console.error("Error fetching positions:", err); return []; }),
                    QueueService.getTodayActive().catch(err => { console.error("Error fetching queue:", err); return []; })
                ]);
                console.log("Fetched data for reports:", { apps, positions, queue });
                setData({ apps, positions, queue });
            } catch (error) {
                console.error("Failed to load reports data:", error);
            } finally {
                setLoading(false);
            }
        }
        loadReportsData();
    }, [user]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] animate-pulse italic">
                    Synthesizing Metrics...
                </p>
            </div>
        );
    }

    const { apps, positions, queue } = data;
    const dailyData = generateDailyData(7);

    const statusData = [
        { name: 'Applied', count: apps.filter(a => a.current_status === 'APPLIED').length },
        { name: 'Initial Interviews', count: apps.filter(a => a.current_status === 'INITIAL_INTERVIEW').length },
        { name: 'Assessments', count: apps.filter(a => a.current_status === 'ASSESSMENT').length },
        { name: 'Final Interviews', count: apps.filter(a => a.current_status === 'FINAL_INTERVIEW').length },
        { name: 'Passed', count: apps.filter(a => a.current_status === 'PASSED').length },
        { name: 'Hired', count: apps.filter(a => a.current_status === 'HIRED').length },
    ].filter(d => d.count > 0);

    const departmentData = positions.map(p => ({
        name: (p.department || 'General').slice(0, 10),
        quota: p.hiring_quota || 0,
        hired: p.current_hired || 0,
        remaining: p.remaining_slots || 0,
    }));

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-surface-200">
                <div>
                    <div className="flex items-center gap-2 text-primary-600 text-[10px] font-black uppercase tracking-[0.25em] mb-4 italic">
                        <div className="w-2 h-2 rounded-full bg-primary-600 animate-pulse" />
                        Intelligence Stream // Sector 7
                    </div>
                    <h1 className="text-3xl font-black text-surface-800 tracking-tighter flex items-center gap-3 italic uppercase">
                        <TrendingUp size={24} className="text-primary-600" />
                        Business Intelligence
                    </h1>
                    <p className="text-surface-400 text-[10px] mt-1.5 uppercase tracking-[0.3em] font-black italic">Protocol Analytics & Lifecycle Flow</p>
                </div>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Total Volume', value: apps.length, color: 'text-primary-600', bg: 'bg-primary-50' },
                    { label: 'Active Slots', value: positions.filter(p => p.status === 'OPEN').length, color: 'text-emerald-700', bg: 'bg-emerald-50' },
                    { label: 'Conversion', value: `${Math.round((apps.filter(a => ['PASSED', 'HIRED'].includes(a.current_status)).length / Math.max(apps.length, 1)) * 100)}%`, color: 'text-orange-700', bg: 'bg-orange-50' },
                    { label: 'Throughput', value: queue.length, color: 'text-purple-700', bg: 'bg-purple-50' },
                ].map(({ label, value, color, bg }) => (
                    <div key={label} className="bg-white p-6 border border-surface-300 rounded-sm shadow-sm group hover:border-primary-400 transition-all cursor-default relative overflow-hidden">
                        <p className={cn("text-4xl font-black tracking-tighter mb-4 italic leading-none", color)}>{value}</p>
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                            <p className="text-[10px] text-surface-500 font-black uppercase tracking-[0.15em] italic group-hover:text-primary-700">{label}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-surface-300 rounded-sm p-6 shadow-sm">
                    <h2 className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] italic mb-8 flex items-center gap-2 border-b border-surface-100 pb-4">
                        <Activity size={14} className="text-primary-600" />
                        Historical Lifecycle Trend (7D)
                    </h2>
                    <ResponsiveContainer width="100%" height={260}>
                        <LineChart data={dailyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                            <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
                            <YAxis tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                            <Tooltip
                                contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '2px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '10px', textTransform: 'uppercase', fontWeight: 700 }}
                            />
                            <Legend wrapperStyle={{ paddingTop: 20, textTransform: 'uppercase', fontSize: 9, fontWeight: 700, letterSpacing: '0.05em' }} />
                            <Line type="monotone" dataKey="applied" stroke="#0078d4" strokeWidth={3} dot={{ r: 4, fill: '#0078d4' }} activeDot={{ r: 6 }} name="Applied" />
                            <Line type="monotone" dataKey="approved" stroke="#107c10" strokeWidth={3} dot={{ r: 4, fill: '#107c10' }} activeDot={{ r: 6 }} name="Approved" />
                            <Line type="monotone" dataKey="hired" stroke="#5c2d91" strokeWidth={3} dot={{ r: 4, fill: '#5c2d91' }} activeDot={{ r: 6 }} name="Hired" />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Status breakdown */}
                <div className="bg-white border border-surface-300 rounded-sm p-6 shadow-sm">
                    <h2 className="text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-8 flex items-center gap-2 border-b border-surface-100 pb-3">
                        <PieIcon size={14} className="text-primary-600" />
                        Allocation Matrix
                    </h2>
                    <div className="flex flex-col items-center">
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={55}
                                    outerRadius={80}
                                    paddingAngle={2}
                                    dataKey="count"
                                >
                                    {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '2px', fontSize: '10px', textTransform: 'uppercase', fontWeight: 700 }} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="w-full mt-4 space-y-2">
                            {statusData.map((d, i) => (
                                <div key={d.name} className="flex items-center justify-between p-1.5 rounded-sm hover:bg-surface-50 transition-colors group">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                                        <span className="text-[10px] text-surface-500 font-bold uppercase tracking-tight group-hover:text-surface-900 transition-colors">{d.name}</span>
                                    </div>
                                    <span className="text-[10px] font-black text-surface-800">{d.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Department quota vs hired */}
            <div className="bg-white border border-surface-300 rounded-sm p-8 shadow-sm">
                <h2 className="text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-8 border-b border-surface-100 pb-4 flex items-center gap-2">
                    <BarChart3 size={14} className="text-primary-600" />
                    Operational Capacity by Department
                </h2>
                <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={departmentData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '2px', fontSize: '10px', textTransform: 'uppercase', fontWeight: 700 }} cursor={{ fill: '#f8fafc' }} />
                        <Legend wrapperStyle={{ paddingTop: 20, textTransform: 'uppercase', fontSize: 9, fontWeight: 700, letterSpacing: '0.05em' }} />
                        <Bar dataKey="quota" fill="#0078d4" radius={[2, 2, 0, 0]} name="Quota" barSize={32} />
                        <Bar dataKey="hired" fill="#107c10" radius={[2, 2, 0, 0]} name="Hired" barSize={32} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

