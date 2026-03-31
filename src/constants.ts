import { Pillar, KPI, School } from './types';

export const PILLARS: Pillar[] = [
  { id: 'academic', name: 'Academic Excellence', icon: 'BookOpen', description: 'Board exams, internal assessments, and teacher effectiveness.' },
  { id: 'wellbeing', name: 'Student Wellbeing', icon: 'Heart', description: 'Attendance, discipline, and extracurricular participation.' },
  { id: 'staff', name: 'Staff Governance', icon: 'Users', description: 'Punctuality, attendance, attrition, and training.' },
  { id: 'finance', name: 'Financial Health', icon: 'DollarSign', description: 'Fee collection, budget variance, and revenue metrics.' },
  { id: 'admissions', name: 'Admissions & Growth', icon: 'TrendingUp', description: 'Enquiries, conversion rates, and student retention.' },
  { id: 'infrastructure', name: 'Infrastructure & Safety', icon: 'Shield', description: 'Safety audits, maintenance, and technology readiness.' },
  { id: 'compliance', name: 'Compliance & Legal', icon: 'FileCheck', description: 'Regulatory filings, board norms, and staff qualifications.' },
  { id: 'engagement', name: 'Parent & Community Engagement', icon: 'MessageCircle', description: 'PTM attendance, NPS, and grievance resolution.' },
];

export const SCHOOLS: School[] = [
  { id: 'ambala', name: 'Ambala', location: 'Haryana' },
  { id: 'amritsar', name: 'Amritsar', location: 'Punjab' },
  { id: 'bhubaneswar', name: 'Bhubaneswar', location: 'Odisha' },
  { id: 'dasuya', name: 'Dasuya', location: 'Punjab' },
  { id: 'delhi', name: 'Delhi', location: 'Delhi (NCT)' },
  { id: 'devlali', name: 'Devlali', location: 'Maharashtra' },
  { id: 'ferozepur', name: 'Ferozepur', location: 'Punjab' },
  { id: 'hisar', name: 'Hisar', location: 'Haryana' },
  { id: 'jagdishpura', name: 'Jagdishpura', location: 'UP' },
  { id: 'jalandhar', name: 'Jalandhar', location: 'Punjab' },
  { id: 'kaithal', name: 'Kaithal', location: 'Haryana' },
  { id: 'kalka', name: 'Kalka', location: 'Haryana' },
  { id: 'lucknow', name: 'Lucknow', location: 'Uttar Pradesh' },
  { id: 'ludhiana', name: 'Ludhiana', location: 'Punjab' },
  { id: 'meerut', name: 'Meerut', location: 'Uttar Pradesh' },
  { id: 'modasa', name: 'Modasa', location: 'Gujarat' },
  { id: 'pune', name: 'Pune', location: 'Maharashtra' },
  { id: 'rathonda', name: 'Rathonda', location: 'Madhya Pradesh' },
  { id: 'sundargarh', name: 'Sundargarh', location: 'Odisha' },
  { id: 'gularia_bhat', name: 'Gularia Bhat', location: 'Uttarakhand' },
  { id: 'bigas', name: 'Bigas', location: 'Rajasthan' },
  { id: 'jansath', name: 'Jansath', location: 'Uttar Pradesh' },
  { id: 'cali', name: 'Cali', location: 'Colombia (International)' },
  { id: 'kothrud', name: 'Kothrud', location: 'Maharashtra' }, // Added one more to make it 24
];

export const KPIS: KPI[] = [
  // Academic Excellence
  { id: 'board_pass', name: 'Board Exam Pass %', pillarId: 'academic', unit: '%', target: 100, thresholds: { green: 95, amber: 90 } },
  { id: 'board_distinction', name: 'Board Exam Distinction %', pillarId: 'academic', unit: '%', target: 60, thresholds: { green: 50, amber: 40 } },
  { id: 'internal_avg', name: 'Internal Assessment Avg', pillarId: 'academic', unit: '%', target: 85, thresholds: { green: 80, amber: 70 } },
  { id: 'subject_failure', name: 'Subject Failure Rate', pillarId: 'academic', unit: '%', target: 0, thresholds: { green: 2, amber: 5 }, isInverse: true },
  { id: 'teacher_score', name: 'Teacher Effectiveness Score', pillarId: 'academic', unit: '/10', target: 9, thresholds: { green: 8, amber: 7 } },
  { id: 'learning_gap', name: 'Learning Gap Index', pillarId: 'academic', unit: '/10', target: 1, thresholds: { green: 2, amber: 4 }, isInverse: true },

  // Student Wellbeing
  { id: 'attendance', name: 'Daily Attendance Rate', pillarId: 'wellbeing', unit: '%', target: 95, thresholds: { green: 92, amber: 85 } },
  { id: 'chronic_absenteeism', name: 'Chronic Absenteeism', pillarId: 'wellbeing', unit: '%', target: 0, thresholds: { green: 5, amber: 10 }, isInverse: true },
  { id: 'disciplinary', name: 'Disciplinary Incidents', pillarId: 'wellbeing', unit: 'count', target: 0, thresholds: { green: 2, amber: 5 }, isInverse: true },
  { id: 'counsellor_util', name: 'Counsellor Utilisation', pillarId: 'wellbeing', unit: '%', target: 80, thresholds: { green: 70, amber: 60 } },
  { id: 'extracurricular', name: 'Extracurricular Participation', pillarId: 'wellbeing', unit: '%', target: 90, thresholds: { green: 80, amber: 70 } },

  // Staff Governance
  { id: 'staff_punctuality', name: 'Staff Punctuality Rate', pillarId: 'staff', unit: '%', target: 98, thresholds: { green: 95, amber: 90 } },
  { id: 'staff_attendance', name: 'Staff Attendance Rate', pillarId: 'staff', unit: '%', target: 95, thresholds: { green: 92, amber: 88 } },
  { id: 'attrition', name: 'Attrition Rate', pillarId: 'staff', unit: '%', target: 5, thresholds: { green: 10, amber: 15 }, isInverse: true },
  { id: 'training_hours', name: 'Training Hours per Teacher', pillarId: 'staff', unit: 'hrs', target: 40, thresholds: { green: 30, amber: 20 } },

  // Financial Health
  { id: 'fee_collection', name: 'Fee Collection Rate', pillarId: 'finance', unit: '%', target: 100, thresholds: { green: 95, amber: 85 } },
  { id: 'arrears_aging', name: 'Arrears Aging', pillarId: 'finance', unit: 'days', target: 30, thresholds: { green: 45, amber: 60 }, isInverse: true },
  { id: 'budget_variance', name: 'Budget Variance', pillarId: 'finance', unit: '%', target: 0, thresholds: { green: 5, amber: 10 }, isInverse: true },
  { id: 'revenue_per_student', name: 'Revenue per Student', pillarId: 'finance', unit: 'INR', target: 50000, thresholds: { green: 45000, amber: 40000 } },
  { id: 'salary_to_revenue', name: 'Salary-to-Revenue Ratio', pillarId: 'finance', unit: '%', target: 50, thresholds: { green: 55, amber: 60 }, isInverse: true },

  // Admissions & Growth
  { id: 'enquiry_vol', name: 'Enquiry Volume', pillarId: 'admissions', unit: 'count', target: 500, thresholds: { green: 400, amber: 300 } },
  { id: 'conversion_rate', name: 'Enquiry-to-Admission Rate', pillarId: 'admissions', unit: '%', target: 20, thresholds: { green: 15, amber: 10 } },
  { id: 'target_achievement', name: 'Target Achievement', pillarId: 'admissions', unit: '%', target: 100, thresholds: { green: 90, amber: 80 } },
  { id: 'retention_rate', name: 'Student Retention Rate', pillarId: 'admissions', unit: '%', target: 95, thresholds: { green: 90, amber: 85 } },

  // Infrastructure & Safety
  { id: 'safety_score', name: 'Safety Audit Score', pillarId: 'infrastructure', unit: '%', target: 100, thresholds: { green: 95, amber: 90 } },
  { id: 'maintenance_backlog', name: 'Maintenance Backlog', pillarId: 'infrastructure', unit: 'count', target: 0, thresholds: { green: 5, amber: 10 }, isInverse: true },
  { id: 'utilization', name: 'Lab/Library Utilisation', pillarId: 'infrastructure', unit: '%', target: 80, thresholds: { green: 70, amber: 60 } },
  { id: 'tech_readiness', name: 'Technology Readiness', pillarId: 'infrastructure', unit: '%', target: 100, thresholds: { green: 90, amber: 80 } },

  // Compliance & Legal
  { id: 'regulatory_filings', name: 'Regulatory Filings %', pillarId: 'compliance', unit: '%', target: 100, thresholds: { green: 100, amber: 95 } },
  { id: 'board_norms', name: 'CBSE/Board Norms %', pillarId: 'compliance', unit: '%', target: 100, thresholds: { green: 100, amber: 95 } },
  { id: 'staff_qualification', name: 'Staff Qualification Compliance %', pillarId: 'compliance', unit: '%', target: 100, thresholds: { green: 100, amber: 95 } },

  // Parent & Community Engagement
  { id: 'ptm_attendance', name: 'PTM Attendance Rate', pillarId: 'engagement', unit: '%', target: 90, thresholds: { green: 85, amber: 75 } },
  { id: 'nps', name: 'Parent Satisfaction Score (NPS)', pillarId: 'engagement', unit: 'score', target: 80, thresholds: { green: 70, amber: 50 } },
  { id: 'grievance_time', name: 'Grievance Resolution Time', pillarId: 'engagement', unit: 'hrs', target: 24, thresholds: { green: 48, amber: 72 }, isInverse: true },
  { id: 'referral_rate', name: 'Referral Rate', pillarId: 'engagement', unit: '%', target: 15, thresholds: { green: 10, amber: 5 } },
];
