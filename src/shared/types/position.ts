export type PositionStatus = 'OPEN' | 'CLOSED';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract';
export type WorkArrangement = 'Remote' | 'Onsite' | 'Hybrid';

export interface Position {
    id: string;
    title: string;
    department: string;
    description: string;
    qualifications: string;
    hiring_quota: number;
    current_hired: number;
    remaining_slots: number;
    status: PositionStatus;
    employment_type: EmploymentType;
    location: string;
    work_arrangement: WorkArrangement;
    created_at: string;
    created_by: string | null;
    closed_date?: string;
    applicant_count?: number;
}
