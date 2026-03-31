import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, UserRole } from '@/shared/types';
import { supabase } from '@/shared/services/supabase';
import { DEMO_CREDENTIALS } from '@/shared/services/mockData';

const generateDemoId = () => {
    if (globalThis.crypto?.randomUUID) {
        return globalThis.crypto.randomUUID();
    }
    // Fallback RFC-4122-ish UUID generator
    return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/[x]/g, () => {
        const r = Math.floor(Math.random() * 16);
        return r.toString(16);
    });
};

interface AuthStore {
    user: User | null;
    accessToken: string | null;
    isAuthenticated: boolean;
    loading: boolean;
    sessionExpiry: number | null;

    login: (email: string, password: string) => Promise<{ success: boolean; message: string; remainingAttempts?: number; lockedMinutes?: number }>;
    logout: () => void;
    checkSession: () => void;
    refreshToken: () => Promise<void>;
}

const SESSION_MS = 30 * 60 * 1000; // 30 min

export const useAuthStore = create<AuthStore>()(
    persist(
        (set, get) => ({
            user: null,
            accessToken: null,
            isAuthenticated: false,
            loading: false,
            sessionExpiry: null,

            login: async (email: string, password: string) => {
                set({ loading: true });
                try {
                    // Check for demo credentials first
                    const demoUser = DEMO_CREDENTIALS.find(cred => cred.email === email && cred.password === password);
                    
                    if (demoUser) {
                        // Create a mock user for demo purposes
                        const user: User = {
                            id: generateDemoId(),
                            full_name: `Demo ${demoUser.role.charAt(0).toUpperCase() + demoUser.role.slice(1)}`,
                            email: demoUser.email,
                            role: demoUser.role as UserRole,
                            is_active: true,
                            created_at: new Date().toISOString(),
                            last_login: new Date().toISOString(),
                            failed_login_attempts: 0,
                            email_verified: true,
                        };
                        
                        set({
                            user,
                            accessToken: 'demo-token',
                            isAuthenticated: true,
                            loading: false,
                            sessionExpiry: Date.now() + SESSION_MS,
                        });
                        return { success: true, message: 'Demo login successful.' };
                    }
                    
                    // Try Supabase authentication for real users
                    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                        email,
                        password
                    });
                    
                    if (authError) throw authError;
                    if (!authData.user) throw new Error('No user returned from authentication');
                    
                    // Fetch user profile from PostgreSQL with RLS error handling
                    let profile: Partial<User> | null = null;
                    try {
                        const { data: profileData } = await supabase
                            .from('users')
                            .select('*')
                            .eq('id', authData.user.id)
                            .single();
                        
                        profile = profileData as Partial<User> | null;
                    } catch (profileError: any) {
                        console.warn('[Auth] Profile fetch failed, using fallback:', profileError?.message);
                        
                        // If RLS policy is blocking, try with service role or create minimal profile
                        if (profileError?.code?.startsWith('PGRST')) {
                            // Create minimal profile from auth metadata
                            profile = {
                                full_name: authData.user.user_metadata?.full_name || email.split('@')[0],
                                role: authData.user.user_metadata?.role || 'applicant',
                                is_active: true,
                                created_at: authData.user.created_at || new Date().toISOString(),
                            };
                        } else {
                            throw profileError;
                        }
                    }
                    
                    const user: User = {
                        id: authData.user.id,
                        full_name: profile?.full_name || email.split('@')[0],
                        email: authData.user.email || email,
                        role: (profile?.role as UserRole) || 'applicant',
                        department: profile?.department,
                        is_active: profile?.is_active ?? true,
                        created_at: profile?.created_at || new Date().toISOString(),
                        last_login: new Date().toISOString(),
                        failed_login_attempts: 0,
                        email_verified: true, // Auto-verify for now
                    };
                    
                    set({
                        user,
                        accessToken: authData.session?.access_token || '',
                        isAuthenticated: true,
                        loading: false,
                        sessionExpiry: Date.now() + SESSION_MS,
                    });
                    return { success: true, message: 'Login successful.' };
                } catch (e: any) {
                    set({ loading: false });
                    console.error('Auth Error:', e);
                    return { success: false, message: e?.message || 'Login failed.' };
                }
            },

            logout: async () => {
                try {
                    await supabase.auth.signOut();
                } catch (e) {
                    console.error('Logout error:', e);
                }
                set({ user: null, accessToken: null, isAuthenticated: false, sessionExpiry: null });
            },

            resetSessionTimer: () => {
                if (get().isAuthenticated) {
                    set({ sessionExpiry: Date.now() + SESSION_MS });
                }
            },

            checkSession: () => {
                const { sessionExpiry, logout } = get();
                if (sessionExpiry && Date.now() > sessionExpiry) {
                    logout();
                    return true; // expired
                }
                return false;
            },

            refreshToken: async () => {
                // Placeholder for token refresh logic
                console.log('Token refresh not implemented for demo mode');
            },
        }),
        {
            name: 'rms-auth',
            partialize: (state) => ({
                user: state.user,
                accessToken: state.accessToken,
                isAuthenticated: state.isAuthenticated,
                sessionExpiry: state.sessionExpiry,
            }),
        }
    )
);

export const getCurrentUser = () => useAuthStore.getState().user;
export const getRole = (): UserRole | null => useAuthStore.getState().user?.role ?? null;

// Initialize Supabase auth listener when module loads
try {
    supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!session) {
            useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false, sessionExpiry: null });
            return;
        }

        let profile: Partial<User> | null = null;
        try {
            const { data: profileData } = await supabase
                .from('users')
                .select('*')
                .eq('id', session.user.id)
                .single();
            if (profileData) profile = profileData as Partial<User>;
        } catch (profileErr: any) {
            console.warn("[authStore] Profile fetch failed in auth listener, using fallback:", profileErr?.message);
            
            // Create fallback profile from auth metadata
            if (profileErr?.code?.startsWith('PGRST')) {
                profile = {
                    full_name: session.user.user_metadata?.full_name || (session.user.email ? session.user.email.split('@')[0] : 'User'),
                    role: session.user.user_metadata?.role || 'applicant',
                    is_active: true,
                    created_at: session.user.created_at || new Date().toISOString(),
                };
            } else {
                console.error("[authStore] Unexpected profile fetch error:", profileErr);
            }
        }

        const user: User = {
            id: session.user.id,
            full_name: profile?.full_name || session.user.user_metadata?.full_name || (session.user.email ? session.user.email.split('@')[0] : 'User'),
            email: session.user.email || '',
            role: (profile?.role as UserRole) || 'applicant',
            department: profile?.department,
            is_active: profile?.is_active ?? true,
            created_at: profile?.created_at || new Date().toISOString(),
            last_login: new Date().toISOString(),
            failed_login_attempts: 0,
            email_verified: true, // Auto-verify for now
        };

        useAuthStore.setState({
            user,
            accessToken: session.access_token || '',
            isAuthenticated: true,
            sessionExpiry: Date.now() + SESSION_MS,
        });
    });
} catch (e) {
    console.error('Supabase auth listener initialization error:', e);
}
