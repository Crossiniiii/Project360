import { supabase } from '@/shared/services/supabase';
import type { Position } from '@/shared/types/position';

export class PositionService {
    static async getAll(): Promise<Position[]> {
        const { data, error } = await supabase.from('positions').select('*');
        if (error) throw error;
        return (data || []) as Position[];
    }

    static async getAllOpen(): Promise<Position[]> {
        const { data, error } = await supabase
            .from('positions')
            .select('*')
            .eq('status', 'OPEN');
        if (error) throw error;
        return (data || []) as Position[];
    }

    static async getById(id: string): Promise<Position | null> {
        const { data, error } = await supabase
            .from('positions')
            .select('*')
            .eq('id', id)
            .single();
        if (error && error.code !== 'PGRST116') throw error;
        return data as Position | null;
    }

    static async create(position: Omit<Position, 'id' | 'created_at' | 'current_hired' | 'remaining_slots' | 'applicant_count' | 'closed_date'>): Promise<Position> {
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
                created_by: position.created_by || null,
                current_hired: 0,
                remaining_slots: position.hiring_quota,
                applicant_count: 0,
            }])
            .select()
            .single();
        if (error) throw error;
        return data as Position;
    }

    static async update(id: string, updates: Partial<Position>): Promise<void> {
        const { error } = await supabase
            .from('positions')
            .update(updates)
            .eq('id', id);
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('positions')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }

    static async incrementHiredCount(id: string): Promise<void> {
        // First get current count
        const { data: position } = await supabase
            .from('positions')
            .select('current_hired')
            .eq('id', id)
            .single();
        
        const newCount = (position?.current_hired || 0) + 1;
        
        await supabase
            .from('positions')
            .update({
                current_hired: newCount,
            })
            .eq('id', id);
    }

    static async updateApplicantCount(id: string, amount: number): Promise<void> {
        // First get current count
        const { data: position } = await supabase
            .from('positions')
            .select('applicant_count')
            .eq('id', id)
            .single();
        
        const newCount = (position?.applicant_count || 0) + amount;
        
        await supabase
            .from('positions')
            .update({
                applicant_count: newCount,
            })
            .eq('id', id);
    }
}
