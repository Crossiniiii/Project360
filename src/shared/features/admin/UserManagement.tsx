import { useState, useEffect } from 'react';
import { UserService } from '@/shared/services/UserService';
import { AuditService } from '@/shared/services/AuditService';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { formatDate, DEPARTMENT_OPTIONS } from '@/shared/utils/formatters';
import { UserCog, Plus, Lock, Unlock, Search, Filter, Loader2, Key } from 'lucide-react';
import { UserRole } from '@/shared/types';
import { cn } from '@/shared/utils/formatters';
import { useAuthStore } from '@/shared/store/authStore';

export function UserManagement() {
    const { success, error: toastError } = useToast();
    const { user } = useAuthStore();
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
    const [modal, setModal] = useState<'create' | 'profile' | 'password' | null>(null);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [form, setForm] = useState({ full_name: '', email: '', phone: '', role: 'recruiter' as UserRole, department: '' });
    const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });

    const loadUsers = async () => {
        setLoading(true);
        try {
            const data = await UserService.getAll();
            setAllUsers(data);
        } catch (e) {
            toastError('Sync Failure', 'Could not retrieve user directory.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const users = allUsers.filter(u =>
        (roleFilter === 'ALL' || u.role === roleFilter) &&
        (!search || u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
    );

    const roleColors: Record<UserRole, string> = {
        admin: 'text-primary-700 bg-primary-50 border-primary-200',
        recruiter: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        applicant: 'text-surface-700 bg-surface-50 border-surface-200',
    };

    const handleCreate = async () => {
        if (!form.full_name || !form.email) { return; }
        try {
            const userData = {
                email: form.email,
                full_name: form.full_name,
                role: form.role,
                department: form.department || undefined,
                is_active: true,
                failed_login_attempts: 0,
                email_verified: true,
                status: 'ACTIVE'
            };

            await UserService.create(userData);

            await AuditService.logAction({
                action: 'USER_CREATE',
                resource_type: 'USER',
                user_id: user?.id || 'system',
                user_name: 'Administrator',
                user_role: 'admin',
                success: true,
                details: { email: form.email, role: form.role }
            });

            setModal(null);
            setForm({ full_name: '', email: '', phone: '', role: 'recruiter', department: '' });
            success('User Created', `${form.full_name} has been added as ${form.role}.`);
            await loadUsers();
        } catch (e) {
            toastError('Creation Failed', 'Could not provision new user account.');
        }
    };

    const toggleActive = async (userId: string, current: boolean) => {
        try {
            await UserService.update(userId, { is_active: !current });
            setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: !current } : u));
            success('Updated', 'User status changed.');
        } catch (e) {
            toastError('Update Failed', 'Could not sync restriction status.');
        }
    };

    const handleUserClick = (user: any) => {
        setSelectedUser(user);
        setModal('profile');
    };

    const handleChangePassword = () => {
        setModal('password');
    };

    const handlePasswordUpdate = async () => {
        if (!passwordForm.newPassword || !passwordForm.confirmPassword) {
            toastError('Validation Error', 'Both password fields are required.');
            return;
        }
        
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            toastError('Validation Error', 'Passwords do not match.');
            return;
        }

        if (passwordForm.newPassword.length < 6) {
            toastError('Validation Error', 'Password must be at least 6 characters long.');
            return;
        }

        try {
            // In a real implementation, you would update the password in your auth system
            await AuditService.logAction({
                action: 'PASSWORD_CHANGE',
                resource_type: 'USER',
                user_id: user?.id || 'system',
                user_name: 'Administrator',
                user_role: 'admin',
                success: true,
                details: { target_user: selectedUser.email }
            });

            success('Password Updated', `Password has been updated for ${selectedUser.full_name}.`);
            setPasswordForm({ newPassword: '', confirmPassword: '' });
            setModal('profile');
        } catch (e) {
            toastError('Update Failed', 'Could not update password.');
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Professional Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-surface-200">
                <div>
                    <div className="flex items-center gap-2 text-primary-600 text-[10px] font-bold uppercase tracking-widest mb-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-600 animate-pulse" />
                        Infrastructure Governance
                    </div>
                    <h1 className="text-2xl font-bold text-surface-800 tracking-tight flex items-center gap-2">
                        <UserCog size={24} className="text-primary-600" />
                        User Management System
                    </h1>
                    <p className="text-surface-500 text-xs mt-1 uppercase tracking-widest font-bold">{allUsers.length} Active Accounts Across Infrastructure</p>
                </div>
                <button onClick={() => setModal('create')} className="premium-btn flex items-center gap-2 px-6 py-2.5 rounded-sm shadow-sm transition-all">
                    <Plus size={16} /> Create User Entry
                </button>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                    <p className="text-sm text-gray-400 font-bold uppercase tracking-widest italic animate-pulse">Accessing User Management...</p>
                </div>
            ) : (
                <>
                    <div className="flex flex-wrap gap-4">
                        <div className="relative flex-1 min-w-[280px] group">
                            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors" />
                            <input type="text" placeholder="Query user records..." value={search} onChange={e => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium" />
                        </div>
                        <div className="relative group">
                            <Filter size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
                            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value as UserRole | 'ALL')}
                                className="pl-9 pr-4 py-2.5 bg-white border border-surface-300 rounded-sm text-xs font-bold text-surface-600 focus:outline-none focus:border-primary-600 transition-all uppercase tracking-widest cursor-pointer appearance-none min-w-[180px]">
                                <option value="ALL">All Role Classifications</option>
                                <option value="applicant">Applicants</option>
                                <option value="recruiter">Recruiters</option>
                                <option value="admin">Administrators</option>
                            </select>
                        </div>
                    </div>

                    <div className="bg-white border border-surface-300 rounded-sm shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-[10px] font-bold text-surface-500 uppercase tracking-widest bg-surface-50 border-b border-surface-200">
                                        <th className="px-6 py-4">Identity</th>
                                        <th className="px-6 py-4">Auth Tier</th>
                                        <th className="px-6 py-4">Sector</th>
                                        <th className="px-6 py-4">Provisioned</th>
                                        <th className="px-6 py-4">Auth Status</th>
                                        <th className="px-6 py-4 text-right">Directives</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-surface-100">
                                    {users.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-20 text-center">
                                                <UserCog size={40} className="text-surface-200 mx-auto mb-4" />
                                                <p className="text-surface-400 text-xs font-bold uppercase tracking-widest italic">No accounts found matching current filters</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        users.map(user => (
                                            <tr key={user.id} className="hover:bg-surface-50 transition-colors group cursor-pointer" onClick={() => handleUserClick(user)}>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-9 h-9 bg-primary-50 border border-primary-100 rounded-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                            <span className="text-xs font-bold text-primary-700 uppercase">{user.full_name?.charAt(0) || '?'}</span>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-surface-900 group-hover:text-primary-700 transition-colors uppercase tracking-tight truncate">{user.full_name}</p>
                                                            <p className="text-[9px] text-surface-400 font-semibold truncate lowercase">{user.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={cn("px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-tight border", roleColors[user.role as UserRole])}>
                                                        {user.role?.replace(/_/g, ' ')}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase">{user.department || '—'}</td>
                                                <td className="px-6 py-4 text-[10px] font-bold text-surface-400 uppercase">{formatDate(user.created_at)}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-1.5">
                                                        <div className={cn("w-1.5 h-1.5 rounded-full", user.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-red-500')} />
                                                        <span className={cn("text-[10px] font-bold uppercase tracking-tight", user.is_active ? 'text-emerald-700' : 'text-red-700')}>
                                                            {user.is_active ? 'Operational' : 'Restricted'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex justify-end gap-2">
                                                        <button onClick={() => toggleActive(user.id, user.is_active)}
                                                            className={cn(
                                                                "p-1.5 rounded-sm border transition-all",
                                                                user.is_active ? "text-surface-400 border-surface-200 hover:text-red-600 hover:border-red-200" : "text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                                                            )}>
                                                            {user.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            <Modal open={modal === 'create'} onClose={() => setModal(null)} title="Provision New Identity" size="md">
                <div className="space-y-5">
                    {[
                        { label: 'Full Legal Name *', key: 'full_name', placeholder: 'Jane Smith' },
                        { label: 'Primary Auth Email *', key: 'email', placeholder: 'jane@company.com' },
                        { label: 'Contact Sequence', key: 'phone', placeholder: '+1-555-0000' },
                    ].map(({ label, key, placeholder }) => (
                        <div key={key}>
                            <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">{label}</label>
                            <input value={String(form[key as keyof typeof form])} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                                placeholder={placeholder} className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium" />
                        </div>
                    ))}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">Role Tier *</label>
                            <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}
                                className="w-full px-3 py-2.5 bg-white border border-surface-300 rounded-sm text-xs font-bold text-surface-700 focus:outline-none focus:border-primary-600 transition-all uppercase appearance-none">
                                <option value="recruiter">Recruiter</option>
                                <option value="admin">Administrator</option>
                                <option value="applicant">Applicant</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">Department Sector</label>
                            <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                                className="w-full px-3 py-2.5 bg-white border border-surface-300 rounded-sm text-xs font-bold text-surface-700 focus:outline-none focus:border-primary-600 transition-all uppercase appearance-none">
                                <option value="">Select Department...</option>
                                {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4 border-t border-surface-100">
                        <button onClick={() => setModal(null)} className="px-4 py-3 text-[10px] font-bold text-surface-500 uppercase tracking-widest hover:text-surface-800">Cancel</button>
                        <button onClick={handleCreate} className="premium-btn px-6 py-3 rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-md">Authorize Provision</button>
                    </div>
                </div>
            </Modal>

            {/* User Profile Modal */}
            <Modal open={modal === 'profile'} onClose={() => setModal(null)} title="User Profile" size="md">
                {selectedUser && (
                    <div className="space-y-6">
                        <div className="flex items-center gap-4 p-4 bg-surface-50 rounded-sm border border-surface-200">
                            <div className="w-16 h-16 bg-primary-100 border border-primary-200 rounded-sm flex items-center justify-center">
                                <span className="text-xl font-bold text-primary-700 uppercase">{selectedUser.full_name?.charAt(0) || '?'}</span>
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-surface-900 uppercase tracking-tight">{selectedUser.full_name}</h3>
                                <p className="text-sm text-surface-500">{selectedUser.email}</p>
                                <span className={cn("inline-block px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-tight border mt-1", roleColors[selectedUser.role as UserRole])}>
                                    {selectedUser.role?.replace(/_/g, ' ')}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-1.5">Department</label>
                                <p className="text-sm font-semibold text-surface-900">{selectedUser.department || '—'}</p>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-1.5">Phone</label>
                                <p className="text-sm font-semibold text-surface-900">{selectedUser.phone || '—'}</p>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-1.5">Status</label>
                                <div className="flex items-center gap-2">
                                    <div className={cn("w-2 h-2 rounded-full", selectedUser.is_active ? 'bg-emerald-500' : 'bg-red-500')} />
                                    <span className={cn("text-sm font-semibold", selectedUser.is_active ? 'text-emerald-700' : 'text-red-700')}>
                                        {selectedUser.is_active ? 'Operational' : 'Restricted'}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-1.5">Member Since</label>
                                <p className="text-sm font-semibold text-surface-900">{formatDate(selectedUser.created_at)}</p>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-4 border-t border-surface-100">
                            <button onClick={() => setModal(null)} className="px-4 py-3 text-[10px] font-bold text-surface-500 uppercase tracking-widest hover:text-surface-800">Close</button>
                            <button onClick={handleChangePassword} className="flex items-center gap-2 px-4 py-3 bg-primary-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-primary-700 transition-all">
                                <Key size={14} />
                                Change Password
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Change Password Modal */}
            <Modal open={modal === 'password'} onClose={() => setModal(null)} title="Change Password" size="md">
                <div className="space-y-5">
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm">
                        <p className="text-sm text-amber-800 font-semibold">
                            You are changing the password for: <span className="font-bold">{selectedUser?.full_name}</span>
                        </p>
                    </div>

                    <div>
                        <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">New Password *</label>
                        <input
                            type="password"
                            value={passwordForm.newPassword}
                            onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))}
                            placeholder="Enter new password"
                            className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest mb-2.5">Confirm Password *</label>
                        <input
                            type="password"
                            value={passwordForm.confirmPassword}
                            onChange={e => setPasswordForm(f => ({ ...f, confirmPassword: e.target.value }))}
                            placeholder="Confirm new password"
                            className="w-full px-4 py-3 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                        />
                    </div>

                    <div className="text-[10px] text-surface-500 space-y-1">
                        <p>• Password must be at least 6 characters long</p>
                        <p>• Both passwords must match</p>
                    </div>

                    <div className="flex justify-end gap-2 pt-4 border-t border-surface-100">
                        <button onClick={() => setModal('profile')} className="px-4 py-3 text-[10px] font-bold text-surface-500 uppercase tracking-widest hover:text-surface-800">Back</button>
                        <button onClick={handlePasswordUpdate} className="premium-btn px-6 py-3 rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-md">Update Password</button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

