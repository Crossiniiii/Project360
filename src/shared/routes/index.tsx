import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { UserRole } from '@/shared/types';
import { motion, AnimatePresence } from 'framer-motion';

// Layouts
import { ApplicantLayout, RecruiterLayout, AdminLayout } from '@/components/layout/PortalLayouts';

// Lazy loaded components
const LoginPage = React.lazy(() => import('@/shared/features/auth/Login').then(mod => ({ default: mod.LoginPage })));
const RegisterPage = React.lazy(() => import('@/shared/features/auth/Register').then(mod => ({ default: mod.RegisterPage })));

// Public - removing queue display to eliminate anonymous access

// Applicant
const ApplicantDashboard = React.lazy(() => import('@/shared/features/applicant/Dashboard').then(mod => ({ default: mod.ApplicantDashboard })));
const MyApplications = React.lazy(() => import('@/shared/features/applicant/MyApplications').then(mod => ({ default: mod.MyApplications })));
const ApplicationForm = React.lazy(() => import('@/shared/features/applicant/ApplicationForm').then(mod => ({ default: mod.ApplicationForm })));
const StatusTracker = React.lazy(() => import('@/shared/features/applicant/StatusTracker').then(mod => ({ default: mod.StatusTracker })));
const JobPostings = React.lazy(() => import('@/shared/features/applicant/JobPostings').then(mod => ({ default: mod.JobPostings })));
const ApplicantQueueMonitor = React.lazy(() => import('@/shared/features/applicant/QueueMonitor').then(mod => ({ default: mod.ApplicantQueueMonitor })));
const ApplicantNotifications = React.lazy(() => import('@/shared/features/applicant/Notifications').then(mod => ({ default: mod.ApplicantNotifications })));
const ApplicantProfile = React.lazy(() => import('@/shared/features/applicant/Profile').then(mod => ({ default: mod.ApplicantProfile })));

// Recruiter
const RecruiterDashboard = React.lazy(() => import('@/shared/features/recruiter/Dashboard').then(mod => ({ default: mod.RecruiterDashboard })));
const RecruiterRequests = React.lazy(() => import('@/shared/features/recruiter/Requests').then(mod => ({ default: mod.RecruiterRequests })));
const ApplicantManagement = React.lazy(() => import('@/shared/features/recruiter/ApplicantManagement').then(mod => ({ default: mod.ApplicantManagement })));
const AdminApplicantsPage = React.lazy(() => import('@/shared/features/admin/AdminApplicants').then(mod => ({ default: mod.AdminApplicants })));
const CurrentApplicants = React.lazy(() => import('@/shared/features/recruiter/CurrentApplicants').then(mod => ({ default: mod.CurrentApplicants })));
const InterviewRooms = React.lazy(() => import('@/shared/features/recruiter/InterviewRooms').then(mod => ({ default: mod.InterviewRooms })));
const QueueControl = React.lazy(() => import('@/shared/features/recruiter/QueueControl').then(mod => ({ default: mod.QueueControl })));
const RecruiterReports = React.lazy(() => import('@/shared/features/recruiter/Reports').then(mod => ({ default: mod.RecruiterReports })));
const RecruiterAudit = React.lazy(() => import('@/shared/features/recruiter/AuditTrail').then(mod => ({ default: mod.RecruiterAudit })));
const RecruiterNotifications = React.lazy(() => import('@/shared/features/recruiter/Notifications').then(mod => ({ default: mod.RecruiterNotifications })));
const RecruiterProfile = React.lazy(() => import('@/shared/features/recruiter/Profile').then(mod => ({ default: mod.RecruiterProfile })));

// Admin
const AdminDashboard = React.lazy(() => import('@/shared/features/admin/Dashboard').then(mod => ({ default: mod.AdminDashboard })));
const UserManagement = React.lazy(() => import('@/shared/features/admin/UserManagement').then(mod => ({ default: mod.UserManagement })));
const PositionManagement = React.lazy(() => import('@/shared/features/common/PositionManagement').then(mod => ({ default: mod.PositionManagement })));
const InterviewQuestions = React.lazy(() => import('@/shared/features/admin/InterviewQuestions').then(mod => ({ default: mod.InterviewQuestions })));
const QueueSettings = React.lazy(() => import('@/shared/features/admin/QueueSettings').then(mod => ({ default: mod.QueueSettings })));
const EmailTemplates = React.lazy(() => import('@/shared/features/admin/QueueSettings').then(mod => ({ default: mod.EmailTemplates })));
const SystemConfig = React.lazy(() => import('@/shared/features/admin/SystemConfig').then(mod => ({ default: mod.SystemConfig })));
const AdminReports = React.lazy(() => import('@/shared/features/admin/Reports').then(mod => ({ default: mod.AdminReports })));
const AdminAuditLogs = React.lazy(() => import('@/shared/features/admin/AuditLogs').then(mod => ({ default: mod.AdminAuditLogs })));
const AdminNotifications = React.lazy(() => import('@/shared/features/admin/Notifications').then(mod => ({ default: mod.AdminNotifications })));
const AdminProfile = React.lazy(() => import('@/shared/features/admin/Profile').then(mod => ({ default: mod.AdminProfile })));

// Loading component
const PageLoader = () => (
    <div className="flex items-center justify-center min-h-screen bg-surface-50">
        <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-brand-red border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-semibold text-surface-600 uppercase tracking-wider">Loading...</p>
        </div>
    </div>
);

// Route guards
function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated } = useAuthStore();
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    return <>{children}</>;
}

function RoleRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: UserRole[] }) {
    const { user } = useAuthStore();
    if (!user || !allowedRoles.includes(user.role)) {
        return <Navigate to={getRoleHome(user?.role)} replace />;
    }
    return <>{children}</>;
}

function getRoleHome(role?: UserRole): string {
    switch (role) {
        case 'applicant': return '/applicant/dashboard';
        case 'recruiter': return '/recruiter/dashboard';
        case 'admin': return '/admin/dashboard';
        default: return '/login';
    }
}

function AuthRedirect() {
    const { isAuthenticated, user } = useAuthStore();
    if (isAuthenticated && user) return <Navigate to={getRoleHome(user.role)} replace />;
    return <Navigate to="/login" replace />;
}

export function AppRoutes() {
    const location = useLocation();

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={location.pathname}
                initial={{ opacity: 0, scale: 0.98, filter: "blur(4px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 1.02, filter: "blur(4px)" }}
                transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    mass: 0.5,
                    opacity: { duration: 0.2 }
                }}
                className="w-full h-full"
            >
                <Routes location={location}>
                    {/* Root redirect */}
                    <Route path="/" element={<AuthRedirect />} />

                    {/* Public pages - removing queue display to eliminate anonymous access */}
                    <Route path="/login" element={<Suspense fallback={<PageLoader />}><LoginPage /></Suspense>} />
                    <Route path="/register" element={<Suspense fallback={<PageLoader />}><RegisterPage /></Suspense>} />

                    {/* Portal routes ... */}
                    <Route path="/applicant" element={<ProtectedRoute><RoleRoute allowedRoles={['applicant', 'admin']}><ApplicantLayout /></RoleRoute></ProtectedRoute>}>
                        <Route index element={<Navigate to="/applicant/dashboard" replace />} />
                        <Route path="dashboard" element={<Suspense fallback={<PageLoader />}><ApplicantDashboard /></Suspense>} />
                        <Route path="applications" element={<Suspense fallback={<PageLoader />}><MyApplications /></Suspense>} />
                        <Route path="apply" element={<Suspense fallback={<PageLoader />}><ApplicationForm /></Suspense>} />
                        <Route path="tracker" element={<Suspense fallback={<PageLoader />}><StatusTracker /></Suspense>} />
                        <Route path="postings" element={<Suspense fallback={<PageLoader />}><JobPostings /></Suspense>} />
                        <Route path="queue-monitor" element={<Suspense fallback={<PageLoader />}><ApplicantQueueMonitor /></Suspense>} />
                        <Route path="notifications" element={<Suspense fallback={<PageLoader />}><ApplicantNotifications /></Suspense>} />
                        <Route path="profile" element={<Suspense fallback={<PageLoader />}><ApplicantProfile /></Suspense>} />
                    </Route>

                    <Route path="/recruiter" element={<ProtectedRoute><RoleRoute allowedRoles={['recruiter', 'admin']}><RecruiterLayout /></RoleRoute></ProtectedRoute>}>
                        <Route index element={<Navigate to="/recruiter/dashboard" replace />} />
                        <Route path="dashboard" element={<Suspense fallback={<PageLoader />}><RecruiterDashboard /></Suspense>} />
                        <Route path="requests" element={<Suspense fallback={<PageLoader />}><RecruiterRequests /></Suspense>} />
                        <Route path="applicants/*" element={<Suspense fallback={<PageLoader />}><ApplicantManagement /></Suspense>} />
                        <Route path="tracking" element={<Suspense fallback={<PageLoader />}><CurrentApplicants /></Suspense>} />
                        <Route path="rooms" element={<Suspense fallback={<PageLoader />}><InterviewRooms /></Suspense>} />
                        <Route path="queue" element={<Suspense fallback={<PageLoader />}><QueueControl /></Suspense>} />
                        <Route path="reports" element={<Suspense fallback={<PageLoader />}><RecruiterReports /></Suspense>} />
                        <Route path="audit" element={<Suspense fallback={<PageLoader />}><RecruiterAudit /></Suspense>} />
                        <Route path="notifications" element={<Suspense fallback={<PageLoader />}><RecruiterNotifications /></Suspense>} />
                        <Route path="profile" element={<Suspense fallback={<PageLoader />}><RecruiterProfile /></Suspense>} />
                        <Route path="positions" element={<Suspense fallback={<PageLoader />}><PositionManagement /></Suspense>} />
                    </Route>

                    <Route path="/admin" element={<ProtectedRoute><RoleRoute allowedRoles={['admin']}><AdminLayout /></RoleRoute></ProtectedRoute>}>
                        <Route index element={<Navigate to="/admin/dashboard" replace />} />
                        <Route path="dashboard" element={<Suspense fallback={<PageLoader />}><AdminDashboard /></Suspense>} />
                        <Route path="users" element={<Suspense fallback={<PageLoader />}><UserManagement /></Suspense>} />
                        <Route path="positions" element={<Suspense fallback={<PageLoader />}><PositionManagement /></Suspense>} />
                        <Route path="questions" element={<Suspense fallback={<PageLoader />}><InterviewQuestions /></Suspense>} />
                        <Route path="applicants" element={<Suspense fallback={<PageLoader />}><AdminApplicantsPage /></Suspense>} />
                        <Route path="queue-settings" element={<Suspense fallback={<PageLoader />}><QueueSettings /></Suspense>} />
                        <Route path="email-templates" element={<Suspense fallback={<PageLoader />}><EmailTemplates /></Suspense>} />
                        <Route path="settings" element={<Suspense fallback={<PageLoader />}><SystemConfig /></Suspense>} />
                        <Route path="reports" element={<Suspense fallback={<PageLoader />}><AdminReports /></Suspense>} />
                        <Route path="audit" element={<Suspense fallback={<PageLoader />}><AdminAuditLogs /></Suspense>} />
                        <Route path="notifications" element={<Suspense fallback={<PageLoader />}><AdminNotifications /></Suspense>} />
                        <Route path="profile" element={<Suspense fallback={<PageLoader />}><AdminProfile /></Suspense>} />
                    </Route>

                    <Route path="*" element={
                        <div className="min-h-screen flex items-center justify-center">
                            <div className="text-center">
                                <h1 className="text-6xl font-black text-surface-900 mb-4 tracking-tighter">404</h1>
                                <p className="text-gray-400 mb-6">Page not found</p>
                                <a href="/" className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors">Go Home</a>
                            </div>
                        </div>
                    } />
                </Routes>
            </motion.div>
        </AnimatePresence>
    );
}
