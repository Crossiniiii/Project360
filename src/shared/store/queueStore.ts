import { create } from 'zustand';
import type { QueueCallout } from '@/shared/types';
import { QueueService } from '@/shared/services/QueueService';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { useNotificationStore } from './notificationStore';
import { supabase } from '@/shared/services/supabase';

interface QueueEntry {
    id: string;
    application_id: string;
    queue_date: string;
    queue_number: number;
    queue_type: 'INITIAL' | 'FINAL';
    status: 'waiting' | 'calling' | 'interviewing' | 'completed' | 'skipped';
    created_at: string;
    updated_at: string;
    // Joined fields from applications
    applicant_name: string;
    room_name?: string;
    assigned_room_name?: string;
}

interface QueueStore {
    queue: QueueEntry[];
    currentCalls: Record<string, {
        id: string;
        queue_number: number;
        applicant_name: string;
        room: string;
        timestamp: string;
        queue_type: string;
    }>;
    callHistory: QueueCallout[];
    loading: boolean;
    error: string | null;
    loadQueue: () => void;
    subscribeToQueue: () => void;
    unsubscribeFromQueue: () => void;
    assignQueueNumber: (
        applicationId: string,
        applicantName: string,
        roomId: string,
        roomName: string,
        recruiterId: string,
        _applicantUserId: string,
        queueType: 'INITIAL' | 'FINAL'
    ) => Promise<{ queueNumber: number; error?: string }>;
    callNext: (queueId: string, queueType: string, roomName: string) => Promise<void>;
    skipApplicant: (queueId: string, reason: string) => Promise<void>;
    deleteApplicant: (queueId: string) => Promise<void>;
    clearCurrentCall: (queueId: string) => void;
}

export const useQueueStore = create<QueueStore>((set, get) => ({
    queue: [],
    currentCalls: {},
    callHistory: [],
    loading: false,
    error: null,

    loadQueue: () => {
        set({ loading: true, error: null });
        // Load queue with applicant information
        supabase
            .from('queue')
            .select(`
                *,
                applications!inner(
                    applicant_name,
                    applicant_email,
                    position_title,
                    assigned_interview_room_name
                )
            `)
            .eq('queue_date', new Date().toISOString().split('T')[0])
            .then(({ data, error }) => {
                if (error) {
                    console.error('[queueStore] Failed to load queue:', error);
                    set({ error: error.message, loading: false });
                    return;
                }

                const entries = data || [];
                const waiting = entries.filter(e => e.status === 'waiting');
                const calling = entries.filter(e => e.status === 'calling');
                
                // Sort by queue number
                waiting.sort((a, b) => a.queue_number - b.queue_number);
                calling.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
                
                // Update current calls
                const updatedCurrentCalls: Record<string, any> = {};
                calling.forEach(entry => {
                    updatedCurrentCalls[entry.id] = {
                        id: entry.id,
                        queue_number: entry.queue_number,
                        applicant_name: entry.applications.applicant_name,
                        room: entry.applications.assigned_interview_room_name || 'TBD',
                        timestamp: entry.updated_at,
                        queue_type: entry.queue_type,
                    };
                });

                // Transform queue entries to include applicant info
                const transformedQueue = entries.map(entry => ({
                    ...entry,
                    applicant_name: entry.applications.applicant_name,
                    room_name: entry.applications.assigned_interview_room_name || 'TBD',
                }));

                set({ 
                    queue: transformedQueue as QueueEntry[], 
                    currentCalls: updatedCurrentCalls, 
                    loading: false 
                });
            });
    },

    subscribeToQueue: () => {
        console.log('[queueStore] Real-time subscription not implemented yet');
    },

    unsubscribeFromQueue: () => {
        console.log('[queueStore] Real-time unsubscription not implemented yet');
    },

    assignQueueNumber: async (applicationId, applicantName, roomId, roomName, recruiterId, _applicantUserId, queueType) => {
        const { queue } = get();
        const existingQueue = queue.find(q => q.application_id === applicationId && q.status === 'waiting');
        if (existingQueue) {
            return { queueNumber: 0, error: `Applicant is already in the ${existingQueue.queue_type || 'INITIAL'} queue.` };
        }

        try {
            const result = await QueueService.assignQueue({
                applicationId,
                applicantName,
                roomId,
                roomName,
                adminId: recruiterId,
                adminName: 'Admin',
                adminRole: 'RECRUITER',
                queueType
            });

            get().loadQueue();
            return { queueNumber: result.queueNumber };
        } catch (err: any) {
            console.error('[queueStore] assignQueueNumber failed:', err);
            return { queueNumber: 0, error: err.message || 'Failed to assign queue number.' };
        }
    },

    callNext: async (queueId: string, _queueType: string, roomName: string): Promise<void> => {
        const { queue } = get();
        const entry = queue.find(e => e.id === queueId);
        if (!entry) return;
        
        const actualRoom = roomName || entry.room_name || 'TBD';
        
        // Update queue status to 'calling' and assign room
        await supabase
            .from('queue')
            .update({ 
                status: 'calling',
                assigned_room_name: actualRoom,
                updated_at: new Date().toISOString()
            })
            .eq('id', queueId);
        
        // Update application status
        await ApplicationService.updateStatus({
            id: entry.application_id,
            toStatus: 'INITIAL_INTERVIEW',
            changedByName: 'System (Queue Call)',
            fromStatus: 'APPLIED'
        });

        const callout: QueueCallout = {
            id: entry.id,
            queue_number: entry.queue_number,
            applicant_name: entry.applicant_name || 'Unknown',
            room: actualRoom,
            timestamp: new Date().toISOString(),
            queue_type: entry.queue_type,
        };

        set(state => ({
            currentCalls: {
                ...state.currentCalls,
                [entry.id]: callout
            },
            callHistory: [callout, ...state.callHistory.slice(0, 19)],
        }));
        
        // Notify applicant
        useNotificationStore.getState().addNotification({
            user_id: entry.application_id,
            type: 'interview_call',
            title: '🔔 You are being called!',
            message: `Please proceed to ${actualRoom} immediately.`,
        });
        
        get().loadQueue();
    },

    skipApplicant: async (queueId: string, _reason: string) => {
        await QueueService.delete(queueId);
        get().loadQueue();
    },

    deleteApplicant: async (queueId: string) => {
        await QueueService.delete(queueId);
        get().loadQueue();
    },

    clearCurrentCall: (queueId: string) => {
        set(state => {
            const removedCalls = Object.entries(state.currentCalls).filter(([id]) => id !== queueId);
            return {
                ...state,
                currentCalls: Object.fromEntries(removedCalls)
            };
        });
    },
}));
