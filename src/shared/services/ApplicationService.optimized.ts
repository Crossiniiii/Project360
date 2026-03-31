import { supabase } from '@/shared/services/supabase';
import type { Position } from '@/shared/types/position';
import type { Application, StatusHistoryEntry } from '@/shared/types/application';

// Cache for application data
const applicationCache = new Map<string, { data: Application[]; timestamp: number }>();
const CACHE_TTL = 2 * 60 * 1000; // 2 minutes

export class OptimizedApplicationService {
    /**
     * Get user applications with caching and minimal fields
     */
    static async getMyJourney(uid: string, forceRefresh = false): Promise<Application[]> {
        const cacheKey = `my_journey_${uid}`;
        const cached = applicationCache.get(cacheKey);
        
        // Return cached data if fresh
        if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.data;
        }

        try {
            // Optimized query with only essential fields
            const { data, error } = await supabase
                .from('applications')
                .select(`
                    id,
                    applicant_id,
                    applicant_name,
                    position_id,
                    position_title,
                    department,
                    current_status,
                    queue_number,
                    queue_type,
                    applied_at,
                    updated_at,
                    assessment_score,
                    interview_grading
                `)
                .eq('applicant_id', uid)
                .order('applied_at', { ascending: false });

            if (error) throw error;
            
            const applications = (data || []) as Application[];
            
            // Cache the results
            applicationCache.set(cacheKey, {
                data: applications,
                timestamp: Date.now()
            });
            
            return applications;
        } catch (error) {
            console.error('[OptimizedApplicationService] getMyJourney failed:', error);
            throw error;
        }
    }

    /**
     * Get all applications for recruiters with pagination and minimal fields
     */
    static async getAll(page = 1, limit = 50): Promise<Application[]> {
        const offset = (page - 1) * limit;
        
        try {
            const { data, error } = await supabase
                .from('applications')
                .select(`
                    id,
                    applicant_id,
                    applicant_name,
                    applicant_email,
                    position_id,
                    position_title,
                    department,
                    current_status,
                    queue_number,
                    queue_type,
                    applied_at,
                    updated_at,
                    assessment_score
                `)
                .order('applied_at', { ascending: false })
                .range(offset, offset + limit - 1);

            if (error) throw error;
            return (data || []) as Application[];
        } catch (error) {
            console.error('[OptimizedApplicationService] getAll failed:', error);
            throw error;
        }
    }

    /**
     * Get single application with minimal fields
     */
    static async getById(id: string): Promise<Application | null> {
        try {
            const { data, error } = await supabase
                .from('applications')
                .select(`
                    id,
                    applicant_id,
                    applicant_name,
                    applicant_email,
                    position_id,
                    position_title,
                    department,
                    current_status,
                    queue_number,
                    queue_type,
                    applied_at,
                    updated_at,
                    assessment_score,
                    interview_notes,
                    final_interview_notes,
                    interview_grading
                `)
                .eq('id', id)
                .single();
            
            if (error && error.code !== 'PGRST116') throw error;
            return data as Application | null;
        } catch (error) {
            console.error('[OptimizedApplicationService] getById failed:', error);
            throw error;
        }
    }

    /**
     * Get application statistics (fast query)
     */
    static async getMyStats(uid: string): Promise<{
        total: number;
        applied: number;
        interviewing: number;
        assessment: number;
        final: number;
        passed: number;
        rejected: number;
    }> {
        try {
            const { data, error } = await supabase
                .from('applications')
                .select('current_status')
                .eq('applicant_id', uid);

            if (error) throw error;
            
            const stats = {
                total: data?.length || 0,
                applied: 0,
                interviewing: 0,
                assessment: 0,
                final: 0,
                passed: 0,
                rejected: 0
            };

            (data || []).forEach(app => {
                switch (app.current_status) {
                    case 'APPLIED':
                        stats.applied++;
                        break;
                    case 'INITIAL_INTERVIEW':
                    case 'INTERVIEW_IN_PROGRESS':
                        stats.interviewing++;
                        break;
                    case 'ASSESSMENT':
                        stats.assessment++;
                        break;
                    case 'FINAL_INTERVIEW':
                        stats.final++;
                        break;
                    case 'PASSED':
                    case 'HIRED':
                        stats.passed++;
                        break;
                    case 'REJECTED':
                    case 'FAILED':
                        stats.rejected++;
                        break;
                }
            });

            return stats;
        } catch (error) {
            console.error('[OptimizedApplicationService] getMyStats failed:', error);
            throw error;
        }
    }

    /**
     * Get active application only (most common use case)
     */
    static async getActiveApplication(uid: string): Promise<Application | null> {
        try {
            const applications = await this.getMyJourney(uid);
            return applications.find(app => 
                !['WITHDRAWN', 'FAILED', 'REJECTED', 'HIRED'].includes(app.current_status)
            ) || null;
        } catch (error) {
            console.error('[OptimizedApplicationService] getActiveApplication failed:', error);
            throw error;
        }
    }

    /**
     * Clear cache for a user
     */
    static clearCache(uid?: string): void {
        if (uid) {
            applicationCache.delete(`my_journey_${uid}`);
        } else {
            applicationCache.clear();
        }
    }

    /**
     * Submit application (same as original)
     */
    static async submit(payload: {
        applicant_id: string;
        applicant_name: string;
        applicant_email: string;
        position: Position;
        resume_base64: string;
        resume_name: string;
        pis: any;
    }) {
        // Clear cache for this user
        this.clearCache(payload.applicant_id);

        // Import and use the original submit method
        const { ApplicationService } = await import('./ApplicationService');
        return ApplicationService.submit(payload);
    }

    /**
     * Update status (same as original)
     */
    static async updateStatus(payload: {
        id: string;
        fromStatus?: string;
        toStatus: string;
        changedByName: string;
        reason?: string;
        patch?: Record<string, any>;
    }) {
        // Clear all caches since status changes affect multiple users
        this.clearCache();

        // Import and use the original updateStatus method
        const { ApplicationService } = await import('./ApplicationService');
        return ApplicationService.updateStatus(payload);
    }
}
