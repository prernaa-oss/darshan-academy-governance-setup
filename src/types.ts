export type RAGStatus = 'green' | 'amber' | 'red' | 'neutral';

export interface Pillar {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export interface KPI {
  id: string;
  name: string;
  pillarId: string;
  unit: string;
  target: number;
  thresholds: {
    green: number;
    amber: number;
  };
  isInverse?: boolean; // If lower is better (e.g., attrition)
}

export interface School {
  id: string;
  name: string;
  location: string;
  overallScore?: number;
  pillarScores?: Record<string, number>;
}

export interface KPIDataEntry {
  id?: string;
  schoolId: string;
  month: string;
  pillarId: string;
  kpiId: string;
  value: number;
  target: number;
  status: RAGStatus;
  updatedAt: any; // Firestore Timestamp
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'super_admin' | 'admin' | 'head_of_schools';
  accessibleAcademies?: string[]; // IDs of schools the user can access. If undefined/empty and role is not super_admin, they might have no access.
}
