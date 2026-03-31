import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { OptimizedApplicationService } from '@/shared/services/ApplicationService.optimized';
import type { Application } from '@/shared/types/application';

interface ApplicationStore {
    // State
    applications: Application[];
    activeApplication: Application | null;
    loading: boolean;
    error: string | null;
    lastFetched: number;
    
    // Actions
    fetchApplications: (userId: string, forceRefresh?: boolean) => Promise<void>;
    fetchActiveApplication: (userId: string) => Promise<void>;
    setActiveApplication: (app: Application | null) => void;
    clearApplications: () => void;
    refreshApplications: (userId: string) => Promise<void>;
}

export const useApplicationStore = create<ApplicationStore>()(
    devtools(
        (set, get) => ({
            // Initial state
            applications: [],
            activeApplication: null,
            loading: false,
            error: null,
            lastFetched: 0,

            // Fetch all applications for user
            fetchApplications: async (userId: string, forceRefresh = false) => {
                const state = get();
                
                // Skip if already loading
                if (state.loading && !forceRefresh) return;
                
                // Use cached data if fresh (less than 2 minutes old)
                const now = Date.now();
                const cacheAge = now - state.lastFetched;
                if (!forceRefresh && state.applications.length > 0 && cacheAge < 120000) {
                    return;
                }

                set({ loading: true, error: null });

                try {
                    const applications = await OptimizedApplicationService.getMyJourney(userId, forceRefresh);
                    const activeApp = applications.find(app => 
                        !['WITHDRAWN', 'FAILED', 'REJECTED', 'HIRED'].includes(app.current_status)
                    ) || null;

                    set({
                        applications,
                        activeApplication: activeApp,
                        loading: false,
                        lastFetched: now,
                        error: null
                    });
                } catch (error) {
                    console.error('Failed to fetch applications:', error);
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch applications'
                    });
                }
            },

            // Fetch only active application (faster)
            fetchActiveApplication: async (userId: string) => {
                const state = get();
                
                // Return cached active app if available and fresh
                if (state.activeApplication && (Date.now() - state.lastFetched) < 60000) {
                    return;
                }

                set({ loading: true, error: null });

                try {
                    const activeApp = await OptimizedApplicationService.getActiveApplication(userId);
                    
                    set({
                        activeApplication: activeApp,
                        loading: false,
                        lastFetched: Date.now(),
                        error: null
                    });
                } catch (error) {
                    console.error('Failed to fetch active application:', error);
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch active application'
                    });
                }
            },

            // Set active application manually
            setActiveApplication: (app: Application | null) => {
                set({ activeApplication: app });
            },

            // Clear all applications
            clearApplications: () => {
                set({
                    applications: [],
                    activeApplication: null,
                    loading: false,
                    error: null,
                    lastFetched: 0
                });
                OptimizedApplicationService.clearCache();
            },

            // Refresh applications (force refresh)
            refreshApplications: async (userId: string) => {
                await get().fetchApplications(userId, true);
            }
        }),
        {
            name: 'application-store'
        }
    )
);

// Helper hooks for common operations
export const useApplications = () => {
    const store = useApplicationStore();
    return {
        ...store,
        hasApplications: store.applications.length > 0,
        hasActiveApplication: !!store.activeApplication,
        applicationCount: store.applications.length
    };
};

export const useActiveApplication = () => {
    return useApplicationStore(state => ({
        activeApplication: state.activeApplication,
        loading: state.loading,
        error: state.error,
        setActiveApplication: state.setActiveApplication,
        fetchActiveApplication: state.fetchActiveApplication
    }));
};
