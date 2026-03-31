import { supabase } from '@/shared/services/supabase';
import type { Position } from '@/shared/types/position';

export class PositionRepository {
    private static collection = 'positions';

    static async getAll(): Promise<Position[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*');
        if (error) throw error;
        return (data || []).map(doc => ({
            id: doc.id,
            title: doc.title ?? '',
            department: doc.department ?? '',
            description: doc.description ?? '',
            qualifications: doc.qualifications ?? '',
            hiring_quota: Number(doc.hiring_quota ?? 0),
            current_hired: Number(doc.current_hired ?? 0),
            remaining_slots: Number(doc.remaining_slots ?? 0),
            status: doc.status ?? 'OPEN',
            employment_type: doc.employment_type ?? doc.type ?? 'Full-time',
            location: doc.location ?? 'Remote',
            work_arrangement: doc.work_arrangement ?? 'Remote',
            created_at: doc.created_at ?? new Date().toISOString(),
            created_by: doc.created_by ?? 'system',
            closed_date: doc.closed_date,
            applicant_count: Number(doc.applicant_count ?? 0),
        } as Position));
    }

    static async updateApplicantCount(positionId: string, amount: number): Promise<void> {
        const { data: current } = await supabase
            .from(this.collection)
            .select('applicant_count')
            .eq('id', positionId)
            .single();
        
        const newCount = (current?.applicant_count || 0) + amount;
        const { error } = await supabase
            .from(this.collection)
            .update({ applicant_count: newCount })
            .eq('id', positionId);
        if (error) throw error;
    }

    static async add(data: Record<string, any>): Promise<string> {
        const { data: result, error } = await supabase
            .from(this.collection)
            .insert([{
                ...data,
                created_at: new Date().toISOString()
            }])
            .select('id')
            .single();
        if (error) throw error;
        return result?.id || '';
    }

    static async update(id: string, patch: Record<string, any>): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .update(patch)
            .eq('id', id);
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .delete()
            .eq('id', id);
        if (error) throw error;
    }
}
