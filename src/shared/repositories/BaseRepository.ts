import { supabase } from '@/shared/services/supabase';

export abstract class BaseRepository<T extends { id: string }> {
    constructor(protected collectionName: string) { }

    async getById(id: string): Promise<T | null> {
        const { data, error } = await supabase
            .from(this.collectionName)
            .select('*')
            .eq('id', id)
            .single();
        if (error) {
            if (error.code === 'PGRST116') return null;
            throw error;
        }
        return data as T;
    }

    async getAll(): Promise<T[]> {
        const { data, error } = await supabase
            .from(this.collectionName)
            .select('*');
        if (error) throw error;
        return (data || []) as T[];
    }

    async update(id: string, data: Partial<T>): Promise<void> {
        const { error } = await supabase
            .from(this.collectionName)
            .update(data as any)
            .eq('id', id);
        if (error) throw error;
    }

    async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from(this.collectionName)
            .delete()
            .eq('id', id);
        if (error) throw error;
    }
}
