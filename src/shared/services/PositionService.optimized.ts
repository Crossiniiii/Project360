import { supabase } from '@/shared/services/supabase';
import type { Position } from '@/shared/types/position';

// Query result type for better type safety
interface PositionQuery {
    id: string;
    title: string;
    department: string;
    status: string;
    created_at: string;
    applicant_count?: number;
}

export class OptimizedPositionService {
    // Cache for positions to avoid repeated calls
    private static cache = new Map<string, { data: Position[]; timestamp: number }>();
    private static CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    /**
     * Get all positions with specific fields and caching
     */
    static async getAll(): Promise<Position[]> {
        const cacheKey = 'all_positions';
        const cached = this.cache.get(cacheKey);
        
        if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
            return cached.data;
        }

        const { data, error } = await supabase
            .from('positions')
            .select('id, title, department, status, created_at, applicant_count')
            .order('created_at', { ascending: false });

        if (error) throw error;
        
        const positions = (data || []) as Position[];
        this.cache.set(cacheKey, { data: positions, timestamp: Date.now() });
        
        return positions;
    }

    /**
     * Get open positions with pagination
     */
    static async getAllOpen(page = 1, limit = 20): Promise<Position[]> {
        const offset = (page - 1) * limit;
        
        const { data, error } = await supabase
            .from('positions')
            .select('id, title, department, status, created_at, applicant_count')
            .eq('status', 'OPEN')
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) throw error;
        return (data || []) as Position[];
    }

    /**
     * Get position by ID with minimal fields
     */
    static async getById(id: string): Promise<Position | null> {
        const cacheKey = `position_${id}`;
        const cached = this.cache.get(cacheKey);
        
        if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
            return cached.data[0] || null;
        }

        const { data, error } = await supabase
            .from('positions')
            .select('id, title, department, description, qualifications, hiring_quota, status, employment_type, location, work_arrangement, created_at, created_by')
            .eq('id', id)
            .single();

        if (error && error.code !== 'PGRST116') throw error;
        
        const position = data as Position | null;
        if (position) {
            this.cache.set(cacheKey, { data: [position], timestamp: Date.now() });
        }
        
        return position;
    }

    /**
     * Create position with proper error handling
     */
    static async create(position: Omit<Position, 'id' | 'created_at' | 'current_hired' | 'remaining_slots' | 'applicant_count' | 'closed_date'>): Promise<Position> {
        // Clear cache when creating new position
        this.cache.clear();
        
        const { data, error } = await supabase
            .from('positions')
            .insert([{
                title: position.title,
                department: position.department,
                description: position.description,
                qualifications: position.qualifications,
                hiring_quota: position.hiring_quota,
                status: position.status || 'OPEN',
                employment_type: position.employment_type,
                location: position.location,
                work_arrangement: position.work_arrangement,
                created_by: position.created_by,
                current_hired: 0,
                remaining_slots: position.hiring_quota,
                applicant_count: 0,
            }])
            .select('id, title, department, status, created_at')
            .single();

        if (error) throw error;
        return data as Position;
    }

    /**
     * Search positions with text search
     */
    static async search(query: string, filters?: { department?: string; status?: string }): Promise<Position[]> {
        let dbQuery = supabase
            .from('positions')
            .select('id, title, department, status, created_at')
            .or(`title.ilike.%${query}%,department.ilike.%${query}%`);

        if (filters?.department) {
            dbQuery = dbQuery.eq('department', filters.department);
        }
        if (filters?.status) {
            dbQuery = dbQuery.eq('status', filters.status);
        }

        const { data, error } = await dbQuery;
        if (error) throw error;
        return (data || []) as Position[];
    }

    /**
     * Clear cache manually
     */
    static clearCache(): void {
        this.cache.clear();
    }
}
