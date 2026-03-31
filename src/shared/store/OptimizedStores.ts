import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { OptimizedPositionService, OptimizedQueueService, OptimizedUserService, OptimizedNotificationService } from '@/shared/services/OptimizedServices';
import type { Position } from '@/shared/types/position';
import type { User } from '@/shared/types/user';

// ==================== POSITION STORE ====================
interface PositionStore {
    positions: Position[];
    openPositions: Position[];
    positionsByDepartment: Record<string, Position[]>;
    loading: boolean;
    error: string | null;
    lastFetched: number;
    
    fetchAllOpen: (forceRefresh?: boolean) => Promise<void>;
    fetchByDepartment: (department: string) => Promise<void>;
    searchPositions: (query: string, filters?: { department?: string }) => Promise<Position[]>;
    clearPositions: () => void;
}

export const usePositionStore = create<PositionStore>()(
    devtools(
        (set, get) => ({
            positions: [],
            openPositions: [],
            positionsByDepartment: {},
            loading: false,
            error: null,
            lastFetched: 0,

            fetchAllOpen: async (forceRefresh = false) => {
                const state = get();
                const now = Date.now();
                const cacheAge = now - state.lastFetched;

                // Skip if loading or cache is fresh
                if (state.loading || (!forceRefresh && state.openPositions.length > 0 && cacheAge < 300000)) {
                    return;
                }

                set({ loading: true, error: null });

                try {
                    const positions = await OptimizedPositionService.getAllOpen(forceRefresh);
                    const byDepartment = positions.reduce((acc, pos) => {
                        if (!acc[pos.department]) acc[pos.department] = [];
                        acc[pos.department].push(pos);
                        return acc;
                    }, {} as Record<string, Position[]>);

                    set({
                        positions,
                        openPositions: positions,
                        positionsByDepartment: byDepartment,
                        loading: false,
                        lastFetched: now,
                        error: null
                    });
                } catch (error) {
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch positions'
                    });
                }
            },

            fetchByDepartment: async (department: string) => {
                set({ loading: true, error: null });

                try {
                    const positions = await OptimizedPositionService.getByDepartment(department);
                    
                    set(state => ({
                        positionsByDepartment: {
                            ...state.positionsByDepartment,
                            [department]: positions
                        },
                        loading: false,
                        error: null
                    }));
                } catch (error) {
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch positions by department'
                    });
                }
            },

            searchPositions: async (query: string, filters) => {
                try {
                    return await OptimizedPositionService.search(query, filters);
                } catch (error) {
                    console.error('Search failed:', error);
                    return [];
                }
            },

            clearPositions: () => {
                set({
                    positions: [],
                    openPositions: [],
                    positionsByDepartment: {},
                    loading: false,
                    error: null,
                    lastFetched: 0
                });
                OptimizedPositionService.invalidateCache();
            }
        }),
        { name: 'position-store' }
    )
);

// ==================== QUEUE STORE ====================
interface QueueStore {
    todayActive: any[];
    todayStats: any;
    initialQueue: any[];
    finalQueue: any[];
    loading: boolean;
    error: string | null;
    lastFetched: number;
    
    fetchTodayActive: (type?: 'INITIAL' | 'FINAL', forceRefresh?: boolean) => Promise<void>;
    fetchTodayStats: (forceRefresh?: boolean) => Promise<void>;
    callNext: (queueId: string) => Promise<void>;
    refreshQueue: () => Promise<void>;
}

export const useQueueStore = create<QueueStore>()(
    devtools(
        (set, get) => ({
            todayActive: [],
            todayStats: null,
            initialQueue: [],
            finalQueue: [],
            loading: false,
            error: null,
            lastFetched: 0,

            fetchTodayActive: async (type?: 'INITIAL' | 'FINAL', forceRefresh = false) => {
                const state = get();
                const now = Date.now();
                const cacheAge = now - state.lastFetched;

                // Skip if loading or cache is fresh (shorter cache for real-time data)
                if (state.loading || (!forceRefresh && cacheAge < 30000)) {
                    return;
                }

                set({ loading: true, error: null });

                try {
                    const active = await OptimizedQueueService.getTodayActive(type);
                    const initial = type === 'INITIAL' ? active : state.initialQueue;
                    const final = type === 'FINAL' ? active : state.finalQueue;

                    set({
                        todayActive: active,
                        initialQueue: initial,
                        finalQueue: final,
                        loading: false,
                        lastFetched: now,
                        error: null
                    });
                } catch (error) {
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch queue data'
                    });
                }
            },

            fetchTodayStats: async (forceRefresh = false) => {
                try {
                    const stats = await OptimizedQueueService.getTodayStats();
                    set({ todayStats: stats });
                } catch (error) {
                    console.error('Failed to fetch stats:', error);
                }
            },

            callNext: async (queueId: string) => {
                try {
                    await OptimizedQueueService.callNext(queueId);
                    // Refresh queue data after mutation
                    await get().fetchTodayActive(undefined, true);
                    await get().fetchTodayStats(true);
                } catch (error) {
                    set({
                        error: error instanceof Error ? error.message : 'Failed to call next applicant'
                    });
                }
            },

            refreshQueue: async () => {
                await get().fetchTodayActive(undefined, true);
                await get().fetchTodayStats(true);
            }
        }),
        { name: 'queue-store' }
    )
);

// ==================== USER STORE ====================
interface UserStore {
    users: User[];
    usersByRole: Record<string, User[]>;
    activeUsers: User[];
    loading: boolean;
    error: string | null;
    lastFetched: number;
    
    fetchByRole: (role: string) => Promise<void>;
    fetchActiveUsers: (forceRefresh?: boolean) => Promise<void>;
    getUserById: (id: string) => Promise<User | null>;
    clearUsers: () => void;
}

export const useUserStore = create<UserStore>()(
    devtools(
        (set, get) => ({
            users: [],
            usersByRole: {},
            activeUsers: [],
            loading: false,
            error: null,
            lastFetched: 0,

            fetchByRole: async (role: string) => {
                set({ loading: true, error: null });

                try {
                    const users = await OptimizedUserService.getByRole(role);
                    
                    set(state => ({
                        usersByRole: {
                            ...state.usersByRole,
                            [role]: users
                        },
                        loading: false,
                        error: null
                    }));
                } catch (error) {
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch users'
                    });
                }
            },

            fetchActiveUsers: async (forceRefresh = false) => {
                const state = get();
                const now = Date.now();
                const cacheAge = now - state.lastFetched;

                // Skip if loading or cache is fresh
                if (state.loading || (!forceRefresh && state.activeUsers.length > 0 && cacheAge < 120000)) {
                    return;
                }

                set({ loading: true, error: null });

                try {
                    const users = await OptimizedUserService.getActiveUsers();
                    
                    set({
                        activeUsers: users,
                        loading: false,
                        lastFetched: now,
                        error: null
                    });
                } catch (error) {
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch active users'
                    });
                }
            },

            getUserById: async (id: string) => {
                try {
                    return await OptimizedUserService.getById(id);
                } catch (error) {
                    console.error('Failed to get user by ID:', error);
                    return null;
                }
            },

            clearUsers: () => {
                set({
                    users: [],
                    usersByRole: {},
                    activeUsers: [],
                    loading: false,
                    error: null,
                    lastFetched: 0
                });
                OptimizedUserService.invalidateCache();
            }
        }),
        { name: 'user-store' }
    )
);

// ==================== NOTIFICATION STORE ====================
interface NotificationStore {
    notifications: any[];
    unreadCount: number;
    loading: boolean;
    error: string | null;
    
    fetchNotifications: (userId: string, limit?: number) => Promise<void>;
    fetchUnreadCount: (userId: string) => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    clearNotifications: () => void;
}

export const useNotificationStore = create<NotificationStore>()(
    devtools(
        (set, get) => ({
            notifications: [],
            unreadCount: 0,
            loading: false,
            error: null,

            fetchNotifications: async (userId: string, limit = 20) => {
                set({ loading: true, error: null });

                try {
                    const notifications = await OptimizedNotificationService.getByUserId(userId, limit);
                    
                    set({
                        notifications,
                        loading: false,
                        error: null
                    });
                } catch (error) {
                    set({
                        loading: false,
                        error: error instanceof Error ? error.message : 'Failed to fetch notifications'
                    });
                }
            },

            fetchUnreadCount: async (userId: string) => {
                try {
                    const count = await OptimizedNotificationService.getUnreadCount(userId);
                    set({ unreadCount: count });
                } catch (error) {
                    console.error('Failed to fetch unread count:', error);
                }
            },

            markAsRead: async (id: string) => {
                try {
                    await OptimizedNotificationService.markAsRead(id);
                    
                    // Update local state optimistically
                    set(state => ({
                        notifications: state.notifications.map(n => 
                            n.id === id ? { ...n, is_read: true } : n
                        ),
                        unreadCount: Math.max(0, state.unreadCount - 1)
                    }));
                } catch (error) {
                    set({
                        error: error instanceof Error ? error.message : 'Failed to mark notification as read'
                    });
                }
            },

            clearNotifications: () => {
                set({
                    notifications: [],
                    unreadCount: 0,
                    loading: false,
                    error: null
                });
                OptimizedNotificationService.invalidateCache();
            }
        }),
        { name: 'notification-store' }
    )
);

// ==================== GLOBAL STORE MANAGER ====================
export class StoreManager {
    static async preloadEssentialData() {
        // Preload critical data in parallel
        await Promise.all([
            usePositionStore.getState().fetchAllOpen(),
            useQueueStore.getState().fetchTodayStats(),
            useUserStore.getState().fetchActiveUsers()
        ]);
    }

    static invalidateAllCaches() {
        usePositionStore.getState().clearPositions();
        useQueueStore.getState().refreshQueue();
        useUserStore.getState().clearUsers();
        useNotificationStore.getState().clearNotifications();
    }

    static getStoreStates() {
        return {
            positions: usePositionStore.getState(),
            queue: useQueueStore.getState(),
            users: useUserStore.getState(),
            notifications: useNotificationStore.getState()
        };
    }
}

// ==================== HOOKS FOR COMMON OPERATIONS ====================
export const usePositions = () => usePositionStore();
export const useQueue = () => useQueueStore();
export const useUsers = () => useUserStore();
export const useNotifications = () => useNotificationStore();

// Specialized hooks
export const useOpenPositions = () => {
    const store = usePositionStore();
    return {
        positions: store.openPositions,
        loading: store.loading,
        error: store.error,
        fetchAllOpen: store.fetchAllOpen,
        searchPositions: store.searchPositions
    };
};

export const useQueueStats = () => {
    const store = useQueueStore();
    return {
        stats: store.todayStats,
        loading: store.loading,
        error: store.error,
        refreshStats: () => store.fetchTodayStats(true)
    };
};

export const useUnreadNotifications = (userId: string) => {
    const store = useNotificationStore();
    
    // Auto-fetch unread count when userId changes
    React.useEffect(() => {
        if (userId) {
            store.fetchUnreadCount(userId);
        }
    }, [userId]);

    return {
        unreadCount: store.unreadCount,
        loading: store.loading,
        error: store.error,
        markAsRead: store.markAsRead
    };
};
