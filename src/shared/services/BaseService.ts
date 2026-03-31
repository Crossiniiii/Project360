import { supabase } from '@/shared/services/supabase';

// Global cache with TTL management
class GlobalCache {
    private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
    
    set(key: string, data: any, ttl: number = 120000) { // 2 minutes default
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl
        });
    }
    
    get(key: string): any | null {
        const item = this.cache.get(key);
        if (!item) return null;
        
        if (Date.now() - item.timestamp > item.ttl) {
            this.cache.delete(key);
            return null;
        }
        
        return item.data;
    }
    
    delete(key: string) {
        this.cache.delete(key);
    }
    
    clear() {
        this.cache.clear();
    }
    
    clearByPattern(pattern: string) {
        for (const key of this.cache.keys()) {
            if (key.includes(pattern)) {
                this.cache.delete(key);
            }
        }
    }
    
    // Cleanup expired entries
    cleanup() {
        const now = Date.now();
        for (const [key, item] of this.cache.entries()) {
            if (now - item.timestamp > item.ttl) {
                this.cache.delete(key);
            }
        }
    }
}

export const globalCache = new GlobalCache();

// Cleanup cache every 5 minutes
setInterval(() => globalCache.cleanup(), 300000);

export class BaseService {
    protected static async withCache<T>(
        key: string,
        fetcher: () => Promise<T>,
        ttl: number = 120000,
        forceRefresh: boolean = false
    ): Promise<T> {
        // Try cache first unless force refresh
        if (!forceRefresh) {
            const cached = globalCache.get(key);
            if (cached !== null) {
                return cached;
            }
        }
        
        // Fetch fresh data
        const data = await fetcher();
        globalCache.set(key, data, ttl);
        return data;
    }
    
    protected static async withTimeout<T>(
        promise: Promise<T>,
        timeoutMs: number = 8000
    ): Promise<T> {
        const timeout = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('Request timeout')), timeoutMs);
        });
        
        return Promise.race([promise, timeout]);
    }
    
    public static async withRetry<T>(
        operation: () => Promise<T>,
        maxRetries: number = 2,
        delay: number = 1000
    ): Promise<T> {
        let lastError: any;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await this.withTimeout(operation());
            } catch (error: any) {
                lastError = error;
                
                // Don't retry on certain errors
                if (error?.code?.startsWith('23') || error?.code?.startsWith('42')) {
                    throw error;
                }
                
                if (attempt < maxRetries) {
                    await new Promise(resolve => setTimeout(resolve, delay * attempt));
                }
            }
        }
        
        throw lastError;
    }
    
    protected static buildSelect(fields: string[]): string {
        return fields.join(', ');
    }
    
    protected static invalidateCache(pattern: string) {
        globalCache.clearByPattern(pattern);
    }
}

// Optimized query builder
export class QueryBuilder {
    private query: any;
    
    constructor(table: string) {
        this.query = supabase.from(table);
    }
    
    select(fields: string[]): QueryBuilder {
        this.query = this.query.select(this.buildSelect(fields));
        return this;
    }
    
    where(column: string, _operator: string, value: any): QueryBuilder {
        this.query = this.query.eq(column, value);
        return this;
    }
    
    whereIn(column: string, values: any[]): QueryBuilder {
        this.query = this.query.in(column, values);
        return this;
    }
    
    order(column: string, ascending: boolean = true): QueryBuilder {
        this.query = this.query.order(column, { ascending });
        return this;
    }
    
    limit(count: number): QueryBuilder {
        this.query = this.query.limit(count);
        return this;
    }
    
    range(from: number, to: number): QueryBuilder {
        this.query = this.query.range(from, to);
        return this;
    }
    
    single(): QueryBuilder {
        this.query = this.query.single();
        return this;
    }
    
    async execute(): Promise<any> {
        return await BaseService.withRetry(() => this.query);
    }
    
    private buildSelect(fields: string[]): string {
        return fields.join(', ');
    }
}

// Performance monitoring
export class PerformanceMonitor {
    private static metrics = new Map<string, { count: number; totalTime: number; avgTime: number }>();
    
    static async measure<T>(operation: string, fn: () => Promise<T>): Promise<T> {
        const start = performance.now();
        try {
            const result = await fn();
            const end = performance.now();
            this.recordMetric(operation, end - start);
            return result;
        } catch (error) {
            const end = performance.now();
            this.recordMetric(`${operation}_error`, end - start);
            throw error;
        }
    }
    
    private static recordMetric(operation: string, duration: number) {
        const existing = this.metrics.get(operation) || { count: 0, totalTime: 0, avgTime: 0 };
        existing.count++;
        existing.totalTime += duration;
        existing.avgTime = existing.totalTime / existing.count;
        this.metrics.set(operation, existing);
        
        // Log slow operations
        if (duration > 1000) {
            console.warn(`[PERFORMANCE] Slow operation: ${operation} took ${duration.toFixed(2)}ms`);
        }
    }
    
    static getMetrics() {
        return Object.fromEntries(this.metrics);
    }
    
    static reset() {
        this.metrics.clear();
    }
}
