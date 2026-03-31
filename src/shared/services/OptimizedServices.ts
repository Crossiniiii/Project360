import { BaseService, QueryBuilder, PerformanceMonitor, globalCache } from './BaseService';
import { supabase } from './supabase';
import type { Position } from '@/shared/types/position';
import type { User } from '@/shared/types/user';

// ==================== OPTIMIZED POSITION SERVICE ====================
export class OptimizedPositionService extends BaseService {
    private static readonly CACHE_KEYS = {
        ALL_OPEN: 'positions_all_open',
        BY_DEPARTMENT: (dept: string) => `positions_dept_${dept}`,
        SEARCH: (query: string) => `positions_search_${query}`
    };

    static async getAllOpen(forceRefresh = false): Promise<Position[]> {
        return PerformanceMonitor.measure('positions_getAllOpen', async () => {
            return this.withCache(
                this.CACHE_KEYS.ALL_OPEN,
                async () => {
                    const query = new QueryBuilder('positions')
                        .select(['id', 'title', 'department', 'description', 'qualifications', 'hiring_quota', 'current_hired', 'remaining_slots', 'status', 'employment_type', 'location', 'work_arrangement', 'created_at', 'created_by'])
                        .where('status', '=', 'OPEN')
                        .order('created_at', false)
                        .limit(100);
                    
                    return await query.execute();
                },
                300000, // 5 minutes cache
                forceRefresh
            );
        });
    }

    static async getByDepartment(department: string): Promise<Position[]> {
        return PerformanceMonitor.measure('positions_getByDepartment', async () => {
            return this.withCache(
                this.CACHE_KEYS.BY_DEPARTMENT(department),
                async () => {
                    const query = new QueryBuilder('positions')
                        .select(['id', 'title', 'department', 'description', 'qualifications', 'hiring_quota', 'current_hired', 'remaining_slots', 'status', 'employment_type', 'location', 'work_arrangement', 'created_at', 'created_by'])
                        .where('department', '=', department)
                        .where('status', '=', 'OPEN')
                        .order('created_at', false);
                    
                    return await query.execute();
                },
                300000
            );
        });
    }

    static async search(query: string, filters?: { department?: string }): Promise<Position[]> {
        return PerformanceMonitor.measure('positions_search', async () => {
            return this.withCache(
                this.CACHE_KEYS.SEARCH(query),
                async () => {
                    let qb = new QueryBuilder('positions')
                        .select(['id', 'title', 'department', 'description', 'qualifications', 'hiring_quota', 'current_hired', 'remaining_slots', 'status', 'employment_type', 'location', 'work_arrangement', 'created_at', 'created_by'])
                        .where('status', '=', 'OPEN');
                    
                    if (filters?.department) {
                        qb = qb.where('department', '=', filters.department);
                    }
                    
                    // Add text search
                    const { data } = await supabase
                        .from('positions')
                        .select('id, title, department, description, qualifications, hiring_quota, current_hired, remaining_slots, status, employment_type, location, work_arrangement, created_at, created_by')
                        .or(`title.ilike.%${query}%,department.ilike.%${query}%`)
                        .eq('status', 'OPEN')
                        .limit(20);
                    
                    return data || [];
                },
                60000 // 1 minute cache for searches
            );
        });
    }

    static async getById(id: string): Promise<Position | null> {
        return PerformanceMonitor.measure('positions_getById', async () => {
            const query = new QueryBuilder('positions')
                .select(['id', 'title', 'department', 'description', 'qualifications', 'hiring_quota', 'status', 'employment_type', 'location', 'work_arrangement', 'created_at'])
                .where('id', '=', id)
                .single();
            
            return await query.execute();
        });
    }

    static invalidateCache() {
        globalCache.clearByPattern('positions_');
    }
}

// ==================== OPTIMIZED QUEUE SERVICE ====================
export class OptimizedQueueService extends BaseService {
    private static readonly CACHE_KEYS = {
        TODAY_ACTIVE: 'queue_today_active',
        TODAY_STATS: 'queue_today_stats',
        BY_TYPE: (type: string) => `queue_type_${type}`
    };

    static async getTodayActive(type?: 'INITIAL' | 'FINAL'): Promise<any[]> {
        return PerformanceMonitor.measure('queue_getTodayActive', async () => {
            const cacheKey = type ? this.CACHE_KEYS.BY_TYPE(type) : this.CACHE_KEYS.TODAY_ACTIVE;
            
            return this.withCache(cacheKey, async () => {
                const today = new Date().toISOString().split('T')[0];
                
                let query = new QueryBuilder('queue')
                    .select([
                        'id', 'application_id', 'queue_date', 'queue_number', 
                        'queue_type', 'status', 'created_at',
                        'applications!inner(applicant_name, applicant_email, position_title)'
                    ])
                    .where('queue_date', '=', today)
                    .whereIn('status', ['waiting', 'calling'])
                    .order('queue_number');
                
                if (type) {
                    query = query.where('queue_type', '=', type);
                }
                
                return await query.execute();
            }, 30000); // 30 seconds cache for real-time data
        });
    }

    static async getTodayStats(): Promise<any> {
        return PerformanceMonitor.measure('queue_getTodayStats', async () => {
            return this.withCache(this.CACHE_KEYS.TODAY_STATS, async () => {
                const today = new Date().toISOString().split('T')[0];
                
                const { data } = await supabase
                    .from('queue')
                    .select('status, queue_type')
                    .eq('queue_date', today);
                
                const stats = {
                    totalWaiting: 0,
                    totalCalling: 0,
                    initialWaiting: 0,
                    finalWaiting: 0
                };

                (data || []).forEach(item => {
                    if (item.status === 'waiting') {
                        stats.totalWaiting++;
                        if (item.queue_type === 'INITIAL') stats.initialWaiting++;
                        else if (item.queue_type === 'FINAL') stats.finalWaiting++;
                    } else if (item.status === 'calling') {
                        stats.totalCalling++;
                    }
                });

                return stats;
            }, 30000);
        });
    }

    static async callNext(queueId: string, _roomName?: string): Promise<void> {
        return PerformanceMonitor.measure('queue_callNext', async () => {
            // Invalidate cache on mutations
            this.invalidateCache();
            
            const { data } = await supabase
                .from('queue')
                .update({ status: 'calling', updated_at: new Date().toISOString() })
                .eq('id', queueId)
                .select(`
                    id, queue_number, queue_type,
                    applications!inner(applicant_name, applicant_email, id)
                `)
                .single();

            if (data && data.applications && data.applications.length > 0) {
                // Update application status
                await supabase
                    .from('applications')
                    .update({ current_status: 'INITIAL_INTERVIEW', updated_at: new Date().toISOString() })
                    .eq('id', data.applications[0].id);
            }
        });
    }

    static invalidateCache() {
        globalCache.clearByPattern('queue_');
    }
}

// ==================== OPTIMIZED USER SERVICE ====================
export class OptimizedUserService extends BaseService {
    private static readonly CACHE_KEYS = {
        BY_ROLE: (role: string) => `users_role_${role}`,
        BY_ID: (id: string) => `user_${id}`,
        ACTIVE: 'users_active'
    };

    static async getByRole(role: string): Promise<User[]> {
        return PerformanceMonitor.measure('users_getByRole', async () => {
            return this.withCache(
                this.CACHE_KEYS.BY_ROLE(role),
                async () => {
                    const query = new QueryBuilder('users')
                        .select(['id', 'full_name', 'email', 'role', 'department', 'is_active', 'created_at'])
                        .where('role', '=', role)
                        .where('is_active', '=', true)
                        .order('created_at', false);
                    
                    return await query.execute();
                },
                300000 // 5 minutes cache
            );
        });
    }

    static async getById(id: string): Promise<User | null> {
        return PerformanceMonitor.measure('users_getById', async () => {
            return this.withCache(
                this.CACHE_KEYS.BY_ID(id),
                async () => {
                    const query = new QueryBuilder('users')
                        .select(['id', 'full_name', 'email', 'role', 'department', 'is_active', 'created_at', 'last_login'])
                        .where('id', '=', id)
                        .single();
                    
                    return await query.execute();
                },
                600000 // 10 minutes cache
            );
        });
    }

    static async getActiveUsers(): Promise<User[]> {
        return PerformanceMonitor.measure('users_getActive', async () => {
            return this.withCache(
                this.CACHE_KEYS.ACTIVE,
                async () => {
                    const query = new QueryBuilder('users')
                        .select(['id', 'full_name', 'email', 'role', 'department', 'last_login'])
                        .where('is_active', '=', true)
                        .order('last_login', false)
                        .limit(50);
                    
                    return await query.execute();
                },
                120000 // 2 minutes cache
            );
        });
    }

    static invalidateCache(userId?: string) {
        if (userId) {
            globalCache.delete(`user_${userId}`);
        } else {
            globalCache.clearByPattern('users_');
        }
    }
}

// ==================== OPTIMIZED NOTIFICATION SERVICE ====================
export class OptimizedNotificationService extends BaseService {
    private static readonly CACHE_KEYS = {
        BY_USER: (userId: string) => `notifications_user_${userId}`,
        UNREAD_COUNT: (userId: string) => `notifications_unread_${userId}`
    };

    static async getByUserId(userId: string, limit = 20): Promise<any[]> {
        return PerformanceMonitor.measure('notifications_getByUserId', async () => {
            return this.withCache(
                this.CACHE_KEYS.BY_USER(userId),
                async () => {
                    const query = new QueryBuilder('notifications')
                        .select(['id', 'user_id', 'type', 'title', 'message', 'is_read', 'created_at'])
                        .where('user_id', '=', userId)
                        .order('created_at', false)
                        .limit(limit);
                    
                    return await query.execute();
                },
                60000 // 1 minute cache
            );
        });
    }

    static async getUnreadCount(userId: string): Promise<number> {
        return PerformanceMonitor.measure('notifications_getUnreadCount', async () => {
            return this.withCache(
                this.CACHE_KEYS.UNREAD_COUNT(userId),
                async () => {
                    const { count } = await supabase
                        .from('notifications')
                        .select('*', { count: 'exact', head: true })
                        .eq('user_id', userId)
                        .eq('is_read', false);
                    
                    return count || 0;
                },
                30000 // 30 seconds cache
            );
        });
    }

    static async markAsRead(id: string): Promise<void> {
        return PerformanceMonitor.measure('notifications_markAsRead', async () => {
            // Get notification to find user_id for cache invalidation
            const { data } = await supabase
                .from('notifications')
                .select('user_id')
                .eq('id', id)
                .single();
            
            await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', id);
            
            // Invalidate user's notification cache
            if (data?.user_id) {
                globalCache.delete(`notifications_user_${data.user_id}`);
                globalCache.delete(`notifications_unread_${data.user_id}`);
            }
        });
    }

    static invalidateCache(userId?: string) {
        if (userId) {
            globalCache.delete(`notifications_user_${userId}`);
            globalCache.delete(`notifications_unread_${userId}`);
        } else {
            globalCache.clearByPattern('notifications_');
        }
    }
}

// ==================== GLOBAL PERFORMANCE MANAGER ====================
export class GlobalPerformanceManager {
    static getMetrics() {
        return PerformanceMonitor.getMetrics();
    }
    
    static resetMetrics() {
        PerformanceMonitor.reset();
    }
    
    static clearAllCaches() {
        globalCache.clear();
    }
    
    static getCacheInfo() {
        return {
            cacheSize: globalCache['cache']?.size || 0,
            metrics: this.getMetrics()
        };
    }
}
