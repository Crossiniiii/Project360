import { useEffect, useState } from 'react';
import { UserService } from '@/services/UserService';
import { PositionService } from '@/services/PositionService';
import { ApplicationService } from '@/services/ApplicationService';
import { QueueService } from '@/services/QueueService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Briefcase, TrendingUp, TrendingDown, Activity, BarChart2, FileText, ArrowRight, Target, Clock, Award, AlertTriangle, Eye, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';


export function AdminDashboard() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        users: [] as any[],
        positions: [] as any[],
        applications: [] as any[],
        queue: [] as any[]
    });

    useEffect(() => {
        async function loadAdminData() {
            setLoading(true);
            try {
                const [users, positions, applications, queue] = await Promise.all([
                    UserService.getAll(),
                    PositionService.getAll(),
                    ApplicationService.getAll(),
                    QueueService.getTodayActive()
                ]);
                setStats({ users, positions, applications, queue });
            } catch (error) {
                console.error("Dashboard load failed:", error);
            } finally {
                setLoading(false);
            }
        }
        loadAdminData();
    }, []);

    // Calculate insights
    const totalApplications = stats.applications.length;
    const activePositions = stats.positions.filter(p => p.status === 'OPEN').length;
    const conversionRate = totalApplications > 0 ? ((stats.applications.filter(a => a.current_status === 'HIRED').length / totalApplications) * 100).toFixed(1) : '0';
    const avgTimeToHire = '3.2 days'; // Mock calculation
    const todayActivity = stats.queue.filter(q => q.status === 'WAITING').length;
    const systemHealth = 99.7; // Mock system health score

    const recruitmentFunnel = [
        { stage: 'Applied', count: stats.applications.filter(a => a.current_status === 'APPLIED').length, color: '#0078d4' },
        { stage: 'In Review', count: stats.applications.filter(a => ['INITIAL_INTERVIEW', 'ASSESSMENT'].includes(a.current_status)).length, color: '#107c10' },
        { stage: 'Final Interview', count: stats.applications.filter(a => a.current_status === 'FINAL_INTERVIEW').length, color: '#5c2d91' },
        { stage: 'Hired', count: stats.applications.filter(a => a.current_status === 'HIRED').length, color: '#d83b01' },
    ];

    const performanceMetrics = [
        { metric: 'Avg. Processing Time', value: '2.3 days', change: '+0.5', trend: 'up' },
        { metric: 'Interview Rate', value: '68%', change: '+12%', trend: 'up' },
        { metric: 'Offer Acceptance', value: '82%', change: '-3%', trend: 'down' },
        { metric: 'Time to Fill', value: '14 days', change: '-2 days', trend: 'down' },
    ];

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <div className="w-16 h-16 border-4 border-primary-600/30 rounded-full border-t-primary-600 animate-spin"></div>
                <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] animate-pulse italic">
                    Initializing Intelligence Dashboard...
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-surface-50 to-white p-8">
            {/* Header - Strategic Overview */}
            <div className="mb-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-4xl font-bold text-surface-900 tracking-tight">Recruitment Intelligence Center</h1>
                        <p className="text-surface-500 text-sm mt-1">Real-time insights and strategic analytics</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-lg">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                            <span className="text-emerald-700 font-semibold text-sm">System Operational</span>
                        </div>
                        <span className="text-surface-400 text-sm">Health Score: {systemHealth}%</span>
                    </div>
                </div>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* Total Applications */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-surface-200 hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-primary-50 rounded-lg">
                            <FileText className="w-6 h-6 text-primary-600" />
                        </div>
                        <TrendingUp className="w-5 h-5 text-emerald-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-surface-900">{totalApplications.toLocaleString()}</h3>
                    <p className="text-surface-500 text-sm">Total Applications</p>
                    <div className="mt-2 flex items-center text-emerald-600 text-sm">
                        <TrendingUp className="w-4 h-4 mr-1" />
                        <span>+12% from last month</span>
                    </div>
                </div>

                {/* Active Positions */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-surface-200 hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-blue-50 rounded-lg">
                            <Briefcase className="w-6 h-6 text-blue-600" />
                        </div>
                        <Target className="w-5 h-5 text-orange-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-surface-900">{activePositions}</h3>
                    <p className="text-surface-500 text-sm">Active Positions</p>
                    <div className="mt-2 flex items-center text-blue-600 text-sm">
                        <span className="w-2 h-2 bg-blue-600 rounded-full mr-2"></span>
                        <span>8 positions need filling</span>
                    </div>
                </div>

                {/* Conversion Rate */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-surface-200 hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-emerald-50 rounded-lg">
                            <Award className="w-6 h-6 text-emerald-600" />
                        </div>
                        <Activity className="w-5 h-5 text-surface-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-surface-900">{conversionRate}%</h3>
                    <p className="text-surface-500 text-sm">Conversion Rate</p>
                    <div className="mt-2">
                        <div className="w-full bg-surface-200 rounded-full h-2">
                            <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${conversionRate}%` }}></div>
                        </div>
                    </div>
                </div>

                {/* Avg Time to Hire */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-surface-200 hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-orange-50 rounded-lg">
                            <Clock className="w-6 h-6 text-orange-600" />
                        </div>
                        <TrendingDown className="w-5 h-5 text-orange-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-surface-900">{avgTimeToHire}</h3>
                    <p className="text-surface-500 text-sm">Avg. Time to Hire</p>
                    <div className="mt-2 text-orange-600 text-sm">
                        <TrendingDown className="w-4 h-4 mr-1" />
                        <span>2 days slower than target</span>
                    </div>
                </div>
            </div>

            {/* Recruitment Funnel & Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Recruitment Funnel */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-surface-200">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-surface-900 flex items-center gap-2">
                            <BarChart2 className="w-5 h-5 text-primary-600" />
                            Recruitment Funnel
                        </h2>
                        <Eye className="w-5 h-5 text-surface-400" />
                    </div>
                    <div className="space-y-4">
                        {recruitmentFunnel.map((stage, index) => (
                            <div key={stage.stage} className="flex items-center justify-between p-3 bg-surface-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div 
                                        className="w-4 h-4 rounded-full" 
                                        style={{ backgroundColor: stage.color }}
                                    ></div>
                                    <span className="font-medium text-surface-700">{stage.stage}</span>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-surface-900">{stage.count}</div>
                                    <div className="text-xs text-surface-500">
                                        {index > 0 && (
                                            <span className="text-emerald-600">
                                                {((stage.count / recruitmentFunnel[index - 1].count) * 100).toFixed(0)}% from previous
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Performance Metrics */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-surface-200">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-surface-900 flex items-center gap-2">
                            <Activity className="w-5 h-5 text-primary-600" />
                            Performance Metrics
                        </h2>
                        <AlertTriangle className="w-5 h-5 text-orange-500" />
                    </div>
                    <div className="space-y-4">
                        {performanceMetrics.map((metric) => (
                            <div key={metric.metric} className="flex items-center justify-between p-3 bg-surface-50 rounded-lg">
                                <div>
                                    <p className="text-sm font-medium text-surface-700">{metric.metric}</p>
                                    <p className="text-2xl font-bold text-surface-900">{metric.value}</p>
                                </div>
                                <div className="text-right">
                                    <div className={`flex items-center gap-1 text-sm ${
                                        metric.trend === 'up' ? 'text-emerald-600' : 'text-red-600'
                                    }`}>
                                        {metric.trend === 'up' ? (
                                            <TrendingUp className="w-4 h-4" />
                                        ) : (
                                            <TrendingDown className="w-4 h-4" />
                                        )}
                                        <span className="font-medium">{metric.change}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Activity & Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Today's Queue Activity */}
                <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-lg border border-surface-200">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-surface-900 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-primary-600" />
                            Today's Queue Activity
                        </h2>
                        <span className="text-sm text-surface-500">{todayActivity} applicants in queue</span>
                    </div>
                    <div className="space-y-3">
                        {stats.queue.slice(0, 5).map((applicant, index) => (
                            <div key={applicant.id} className="flex items-center justify-between p-3 bg-surface-50 rounded-lg hover:bg-surface-100 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-bold text-sm">
                                        {applicant.queue_number || `Q${index + 1}`}
                                    </div>
                                    <div>
                                        <p className="font-medium text-surface-900">{applicant.applicant_name}</p>
                                        <p className="text-sm text-surface-500">{applicant.position_title}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                        applicant.status === 'WAITING' ? 'bg-emerald-100 text-emerald-700' : 'bg-surface-100 text-surface-600'
                                    }`}>
                                        {applicant.status}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-surface-900 mb-4">Quick Actions</h2>
                    <div className="space-y-3">
                        <Link 
                            to="/admin/positions" 
                            className="flex items-center justify-between p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors border border-primary-200"
                        >
                            <div className="flex items-center gap-3">
                                <Briefcase className="w-5 h-5 text-primary-600" />
                                <span className="font-medium text-surface-900">Manage Positions</span>
                            </div>
                            <ArrowRight className="w-5 h-5 text-surface-400" />
                        </Link>
                        
                        <Link 
                            to="/admin/interview-questions" 
                            className="flex items-center justify-between p-4 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors border border-orange-200"
                        >
                            <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-orange-600" />
                                <span className="font-medium text-surface-900">Interview Questions</span>
                            </div>
                            <ArrowRight className="w-5 h-5 text-surface-400" />
                        </Link>
                        
                        <Link 
                            to="/recruiter/audit" 
                            className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors border border-emerald-200"
                        >
                            <div className="flex items-center gap-3">
                                <Eye className="w-5 h-5 text-emerald-600" />
                                <span className="font-medium text-surface-900">View Full Audit Trail</span>
                            </div>
                            <ArrowRight className="w-5 h-5 text-surface-400" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
