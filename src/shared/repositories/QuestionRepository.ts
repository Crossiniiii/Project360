import { supabase } from '@/shared/services/supabase';

export class QuestionRepository {
    private static collection = 'interview_questions';

    static async getAll(): Promise<any[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*');
        if (error) throw error;
        return data || [];
    }

    static async add(data: any): Promise<string> {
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

    static async update(id: string, patch: any): Promise<void> {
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
