import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  BookOpen, Heart, Users, DollarSign, TrendingUp, Shield, FileCheck, MessageCircle, 
  LayoutDashboard, Bell, Sun, Moon, LogOut, ChevronRight, Plus, Download, 
  Search, Filter, AlertTriangle, CheckCircle, XCircle, Menu, X, MoreVertical,
  ArrowUpRight, ArrowDownRight, ArrowDown, Minus, Trash2, FileText, Loader2, ArrowRight,
  Calendar, Zap, ShieldCheck, CheckCircle2
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, RadarChart, PolarGrid, 
  PolarAngleAxis, PolarRadiusAxis, Radar, ScatterChart, Scatter, ZAxis, FunnelChart, Funnel, LabelList
} from 'recharts';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { 
  db, handleFirestoreError, OperationType 
} from './firebase';
import { 
  collection, doc, getDoc, getDocs, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, where, orderBy, Timestamp 
} from 'firebase/firestore';
import { PILLARS, SCHOOLS, KPIS } from './constants';
import { School, KPI, KPIDataEntry, RAGStatus, UserProfile, Pillar } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <div className={cn("bg-[var(--bg-card)] rounded-xl shadow-sm border border-[var(--border)] overflow-hidden", className)}>
    {children}
  </div>
);

const Badge = ({ status, children }: { status: RAGStatus | 'neutral', children: React.ReactNode }) => {
  const styles = {
    green: "bg-[var(--emerald-bg)] text-[var(--emerald-text)] border border-[var(--emerald-border)]",
    amber: "bg-[var(--amber-bg)] text-[var(--amber-text)] border border-[var(--amber-border)]",
    red: "bg-[var(--rose-bg)] text-[var(--rose-text)] border border-[var(--rose-border)]",
    neutral: "bg-[var(--neutral-bg)] text-[var(--neutral-text)] border border-[var(--neutral-border)]"
  };

  const dotStyles = {
    green: "bg-[var(--emerald-text)]",
    amber: "bg-[var(--amber-text)]",
    red: "bg-[var(--rose-text)] animate-pulse",
    neutral: "bg-[var(--neutral-text)]"
  };

  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider", styles[status])}>
      <span className={cn("w-1.5 h-1.5 rounded-full", dotStyles[status])} />
      {children}
    </span>
  );
};

const StatCard = ({ title, value, trend, trendValue, icon: Icon, color, description }: any) => (
  <Card className="p-[20px] relative group hover:shadow-md transition-all duration-300 border-[var(--border)] min-width-0 overflow-hidden rounded-[12px]">
    <div className="flex justify-between items-start">
      <div className="space-y-1">
        <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">{title}</p>
        <h3 className="text-3xl font-black text-[var(--text-primary)] tracking-tight">{value}</h3>
      </div>
      <div className={cn("w-[44px] h-[44px] rounded-xl shadow-sm bg-[var(--accent)] text-white flex items-center justify-center float-right overflow-hidden shrink-0")}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
    <div className="mt-4 flex items-center justify-between">
      <div className="flex items-center">
        <div className={cn(
          "flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold mr-2",
          trend === 'up' ? "bg-[var(--emerald-bg)] text-[var(--emerald-text)]" : 
          trend === 'down' ? "bg-[var(--rose-bg)] text-[var(--rose-text)]" : 
          "bg-[var(--neutral-bg)] text-[var(--neutral-text)]"
        )}>
          {trend === 'up' ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : 
          trend === 'down' ? <ArrowDownRight className="w-3 h-3 mr-0.5" /> : 
          <Minus className="w-3 h-3 mr-0.5" />}
          {trendValue}
        </div>
        <span className="text-[10px] text-[var(--text-muted)] font-medium">vs last month</span>
      </div>
      {description && <span className="text-[10px] text-[var(--text-muted)] italic">{description}</span>}
    </div>
    <div className="absolute bottom-0 left-0 h-1 bg-[var(--accent)] w-0 group-hover:w-full transition-all duration-500" />
  </Card>
);

const HealthTile = ({ school, onClick }: any) => (
  <motion.button
    whileHover={{ y: -4, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="bg-[var(--bg-card)] p-[12px_14px] rounded-[10px] border-[0.5px] border-[#e0e0e0] text-left transition-all group relative overflow-hidden shadow-sm hover:shadow-xl hover:border-[var(--accent)] h-[88px] w-full"
  >
    <div className="pr-[60px]">
      <h4 className="text-[13px] font-[600] text-[#1A2E5A] tracking-tight truncate leading-tight">{school.name}</h4>
      <p className="text-[10px] text-[#888] font-medium uppercase tracking-widest mt-[2px]">{school.location}</p>
      
      <div className="flex gap-[4px] mt-[6px]">
        {[...Array(8)].map((_, i) => (
          <div 
            key={i} 
            className={cn(
              "w-[7px] h-[7px] rounded-full",
              i < (school.overallScore / 12.5) 
                ? (school.overallScore >= 85 ? "bg-[var(--emerald-text)]" : school.overallScore >= 70 ? "bg-[var(--amber-text)]" : "bg-[var(--rose-text)]")
                : "bg-[var(--border)]"
            )} 
          />
        ))}
      </div>
    </div>

    <div className="absolute right-[12px] top-1/2 -translate-y-1/2 w-[52px] h-[52px] flex items-center justify-center">
      <div className={cn(
        "w-full h-full rounded-full border-[4px] flex items-center justify-center text-[14px] font-black",
        school.overallScore >= 85 ? "border-[var(--emerald-border)] text-[var(--emerald-text)]" : 
        school.overallScore >= 70 ? "border-[var(--amber-border)] text-[var(--amber-text)]" : 
        "border-[var(--rose-border)] text-[var(--rose-text)]"
      )}>
        {school.overallScore}
      </div>
    </div>
  </motion.button>
);

const UserManagementPage = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'head_of_schools'>('head_of_schools');
  const [newAccessibleAcademies, setNewAccessibleAcademies] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
      setUsers(usersData);
    });
    return unsubscribe;
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'users'), {
        email: newEmail,
        password: newPassword, // In a real app, this should be hashed or handled by Firebase Auth
        role: newRole,
        accessibleAcademies: newAccessibleAcademies,
        createdAt: Timestamp.now()
      });
      setIsAddingUser(false);
      setNewEmail('');
      setNewPassword('');
      setNewRole('head_of_schools');
      setNewAccessibleAcademies([]);
    } catch (error) {
      console.error("Error adding user:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAcademy = (id: string) => {
    setNewAccessibleAcademies(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">User Management</h2>
          <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Manage system access and permissions</p>
        </div>
        <button 
          onClick={() => setIsAddingUser(true)}
          className="flex items-center gap-2 px-6 py-3 bg-[var(--accent)] text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-[var(--accent-hover)] transition-all shadow-lg shadow-[var(--accent)]/20"
        >
          <Plus className="w-4 h-4" /> Add New User
        </button>
      </div>

      <div className="bg-[var(--bg-card)] rounded-3xl shadow-xl border border-[var(--border)] overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[var(--bg-main)]/50 border-b border-[var(--border)]">
              <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">User Email</th>
              <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Role</th>
              <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Accessible Academies</th>
              <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {users.map(user => (
              <tr key={user.uid} className="hover:bg-[var(--bg-main)]/50 transition-all group">
                <td className="px-8 py-6">
                  <p className="text-sm font-black text-[var(--text-primary)]">{user.email}</p>
                </td>
                <td className="px-8 py-6">
                  <span className={cn(
                    "px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider",
                    user.role === 'super_admin' ? "bg-purple-100 text-purple-700 border border-purple-200" :
                    user.role === 'admin' ? "bg-blue-100 text-blue-700 border border-blue-200" :
                    "bg-gray-100 text-gray-700 border border-gray-200"
                  )}>
                    {user.role.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex flex-wrap gap-1">
                    {user.role === 'super_admin' ? (
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">All Academies</span>
                    ) : user.accessibleAcademies && user.accessibleAcademies.length > 0 ? (
                      user.accessibleAcademies.map(id => (
                        <span key={id} className="px-2 py-0.5 bg-[var(--bg-main)] border border-[var(--border)] rounded text-[9px] font-bold text-[var(--text-secondary)]">
                          {SCHOOLS.find(s => s.id === id)?.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] font-bold text-[var(--status-red)] uppercase">No Access</span>
                    )}
                  </div>
                </td>
                <td className="px-8 py-6 text-right">
                  {user.role !== 'super_admin' && (
                    <button 
                      onClick={async () => {
                        if (confirm("Are you sure you want to delete this user?")) {
                          await deleteDoc(doc(db, 'users', user.uid));
                        }
                      }}
                      className="p-2 text-[var(--text-muted)] hover:text-[var(--status-red)] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {isAddingUser && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddingUser(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-2xl bg-[var(--bg-card)] rounded-3xl shadow-2xl overflow-hidden border border-[var(--border)]">
              <div className="p-8 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg-main)]/50">
                <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">Create New User</h2>
                <button onClick={() => setIsAddingUser(false)} className="p-2 hover:bg-[var(--bg-main)] rounded-xl transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleAddUser} className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">Email Address</label>
                    <input 
                      type="email" 
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm font-bold outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all text-[var(--text-primary)]"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">Password</label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm font-bold outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all text-[var(--text-primary)]"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">System Role</label>
                  <div className="flex gap-4">
                    {['admin', 'head_of_schools'].map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setNewRole(role as any)}
                        className={cn(
                          "flex-1 py-3 rounded-xl border-2 font-bold text-xs uppercase tracking-widest transition-all",
                          newRole === role ? "border-[var(--accent)] bg-[var(--accent)]/5 text-[var(--accent)]" : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text-secondary)]"
                        )}
                      >
                        {role.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">Accessible Academies</label>
                  <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-4 bg-[var(--bg-main)] rounded-xl border border-[var(--border)] custom-scrollbar">
                    {SCHOOLS.map(school => (
                      <button
                        key={school.id}
                        type="button"
                        onClick={() => toggleAcademy(school.id)}
                        className={cn(
                          "p-2 rounded-lg text-[10px] font-bold text-left transition-all border",
                          newAccessibleAcademies.includes(school.id) 
                            ? "bg-[var(--accent)] border-[var(--accent)] text-white" 
                            : "bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--text-primary)]"
                        )}
                      >
                        {school.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsAddingUser(false)}
                    className="flex-1 py-4 px-4 bg-[var(--bg-main)] text-[var(--text-primary)] rounded-xl font-black text-xs uppercase tracking-widest border border-[var(--border)] hover:bg-[var(--border)] transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 py-4 px-4 bg-[var(--accent)] text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-[var(--accent-hover)] transition-all shadow-lg shadow-[var(--accent)]/20 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Create User Account'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const BulkUploadModal = ({ isOpen, onClose, onUpload, error, isUploading }: any) => {
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-[var(--bg-card)] rounded-3xl shadow-2xl overflow-hidden border border-[var(--border)]">
            <div className="p-8 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg-main)]/50">
              <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">Bulk Data Upload</h2>
              <button onClick={onClose} className="p-2 hover:bg-[var(--bg-main)] rounded-xl transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div 
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "border-2 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-all",
                  file ? "border-[var(--emerald-text)] bg-[var(--emerald-text)]/5" : "border-[var(--border)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/5"
                )}
              >
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv,.xlsx,.xls" className="hidden" />
                <div className={cn(
                  "w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg",
                  file ? "bg-[var(--emerald-text)] text-white" : "bg-[var(--accent)]/10 text-[var(--accent)]"
                )}>
                  <Download className="w-8 h-8" />
                </div>
                <p className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">
                  {file ? file.name : "Drop CSV or Excel file here or click to browse"}
                </p>
                <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-2">
                  Required columns: schoolId, kpiId, month, value
                </p>
              </div>

              {error && (
                <div className="p-4 bg-[var(--status-red)]/10 border border-[var(--status-red)]/20 rounded-xl flex items-center gap-3 text-[var(--status-red)] text-xs font-bold">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex gap-4">
                <button 
                  onClick={onClose}
                  className="flex-1 py-4 px-4 bg-[var(--bg-main)] text-[var(--text-primary)] rounded-xl font-black text-xs uppercase tracking-widest border border-[var(--border)] hover:bg-[var(--border)] transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => file && onUpload(file)}
                  disabled={!file || isUploading}
                  className="flex-1 py-4 px-4 bg-[var(--accent)] text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-[var(--accent-hover)] transition-all shadow-lg shadow-[var(--accent)]/20 disabled:opacity-50"
                >
                  {isUploading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Start Upload'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// --- Main App ---

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('da_admin_auth') === 'true';
  });
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('da_admin_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('da_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [kpiData, setKpiData] = useState<KPIDataEntry[]>([]);
  const [schools, setSchools] = useState<School[]>(SCHOOLS);
  const [isDataEntryOpen, setIsDataEntryOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isExportSelectorOpen, setIsExportSelectorOpen] = useState(false);
  const [manualSchoolId, setManualSchoolId] = useState(SCHOOLS[0].id);
  const [manualKpiId, setManualKpiId] = useState(KPIS[0].id);
  const [manualValue, setManualValue] = useState('');
  const [manualMonth, setManualMonth] = useState('Mar 2026');
  const [isSavingManual, setIsSavingManual] = useState(false);
  const [schoolFilterIds, setSchoolFilterIds] = useState<string[] | null>(null);
  const [selectedSchoolsForRange, setSelectedSchoolsForRange] = useState<string[]>([]);
  const reportRef = useRef<HTMLDivElement>(null);
  const schoolReportRef = useRef<HTMLDivElement>(null);

  // New States for Requirements
  const [selectedMonth, setSelectedMonth] = useState('Mar 2026');
  const [statusFilter, setStatusFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [isComparing, setIsComparing] = useState(false);
  const [compareSchools, setCompareSchools] = useState<string[]>([]);
  const [actionItems, setActionItems] = useState<Record<string, any>>({});
  const [escalations, setEscalations] = useState<string[]>([]);

  const months = [
    'Apr 2024', 'May 2024', 'Jun 2024', 'Jul 2024', 'Aug 2024', 'Sep 2024',
    'Oct 2024', 'Nov 2024', 'Dec 2024', 'Jan 2025', 'Feb 2025', 'Mar 2025',
    'Apr 2025', 'May 2025', 'Jun 2025', 'Jul 2025', 'Aug 2025', 'Sep 2025',
    'Oct 2025', 'Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026', 'Mar 2026',
    'Apr 2026', 'May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026',
    'Oct 2026', 'Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027'
  ];

  const regions = ['North India', 'West India', 'East India', 'South India', 'International'];

  const handleSaveManualEntry = async () => {
    if (!manualValue) return;
    setIsSavingManual(true);
    
    const kpi = KPIS.find(k => k.id === manualKpiId);
    if (!kpi) {
      setIsSavingManual(false);
      return;
    }

    const value = parseFloat(manualValue);
    let status: RAGStatus = 'red'; // Default to red if not met
    
    // Simple RAG calculation logic
    if (value >= kpi.target) status = 'green';
    else if (value >= kpi.target * 0.8) status = 'amber';
    else status = 'red';

    const newEntry: KPIDataEntry = {
      schoolId: manualSchoolId,
      kpiId: manualKpiId,
      pillarId: kpi.pillarId,
      value: value,
      target: kpi.target,
      status: status,
      month: manualMonth,
      updatedAt: Timestamp.now()
    };

    try {
      await addDoc(collection(db, 'kpi_data'), newEntry);
      setIsDataEntryOpen(false);
      setManualValue('');
    } catch (error) {
      console.error("Error saving manual entry:", error);
    } finally {
      setIsSavingManual(false);
    }
  };

  // Dynamic Trend Data based on selected month
  const dynamicTrendData = useMemo(() => {
    const selectedIdx = months.indexOf(selectedMonth);
    const displayMonths = months.slice(Math.max(0, selectedIdx - 5), selectedIdx + 1);
    
    return displayMonths.map(m => {
      const monthData = kpiData.filter(d => d.month === m);
      const avgScore = monthData.length > 0 
        ? Math.round(monthData.reduce((acc, curr) => acc + (curr.status === 'green' ? 100 : curr.status === 'amber' ? 70 : 40), 0) / monthData.length)
        : 80 + Math.floor(Math.random() * 15); // Fallback to realistic mock if no data
      
      return {
        month: m.split(' ')[0],
        score: avgScore
      };
    });
  }, [kpiData, selectedMonth, months]);

  const exportToPDF = async (type: 'monthly' | 'annual' = 'monthly') => {
    if (isExporting) return;
    setIsExporting(true);
    
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - (margin * 2);
      
      const colors = {
        navy: [1, 33, 105],
        blue: [0, 114, 206],
        sky: [100, 160, 200],
        red: [220, 38, 38],
        amber: [245, 158, 11],
        emerald: [16, 185, 129],
        textMain: [30, 41, 59],
        textMuted: [100, 116, 139]
      };

      const addFooter = (pageNum: number) => {
        pdf.setFontSize(8);
        pdf.setTextColor(150, 150, 150);
        pdf.text(`DARSHAN ACADEMY GOVERNANCE REPORT | CONFIDENTIAL`, margin, pageHeight - 10);
        pdf.text(`PAGE ${pageNum}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
      };

      const addHeader = (title: string) => {
        pdf.setFillColor(colors.navy[0], colors.navy[1], colors.navy[2]);
        pdf.rect(0, 0, pageWidth, 25, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text(title.toUpperCase(), margin, 16);
        
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.text(type === 'monthly' ? `${selectedMonth} REPORT` : `ANNUAL REPORT 2024-25`, pageWidth - margin, 16, { align: 'right' });
      };

      // --- PAGE 1: COVER PAGE ---
      pdf.setFillColor(colors.navy[0], colors.navy[1], colors.navy[2]);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(42);
      pdf.setFont('helvetica', 'bold');
      pdf.text('DARSHAN ACADEMY', pageWidth / 2, 80, { align: 'center' });
      
      pdf.setFontSize(24);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Governance Report', pageWidth / 2, 95, { align: 'center' });
      
      pdf.setFontSize(16);
      pdf.text(type === 'monthly' ? selectedMonth : '2024-25 Annual Report', pageWidth / 2, 110, { align: 'center' });
      
      // Logo Placeholder
      pdf.setDrawColor(255, 255, 255);
      pdf.setLineWidth(1);
      pdf.circle(pageWidth / 2, 145, 25, 'S');
      pdf.setFontSize(10);
      pdf.text('DA LOGO', pageWidth / 2, 147, { align: 'center' });
      
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'italic');
      pdf.text('Be Good · Do Good · Be One', pageWidth / 2, 185, { align: 'center' });
      
      pdf.setDrawColor(255, 255, 255);
      pdf.setLineWidth(0.5);
      pdf.line(margin * 2, 200, pageWidth - (margin * 2), 200);
      
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(200, 200, 200);
      pdf.text(`Downloaded on: ${new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, pageWidth / 2, 220, { align: 'center' });
      pdf.text('Prepared for: Head of Schools & Governance Committee', pageWidth / 2, 230, { align: 'center' });
      pdf.text('Classification: Confidential', pageWidth / 2, 240, { align: 'center' });
      
      addFooter(1);

      // --- PAGE 2: EXECUTIVE SUMMARY ---
      pdf.addPage();
      addHeader('Executive Summary');
      
      let currentY = 40;
      pdf.setTextColor(colors.textMain[0], colors.textMain[1], colors.textMain[2]);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text('HEADLINE PERFORMANCE METRICS', margin, currentY);
      
      const summaryData = [
        ['Metric', 'Value', 'Status', 'Trend'],
        ['Chain-wide Enrollment', chainStats.enrollment, 'STABLE', '→'],
        ['Average Attendance', chainStats.attendance, 'GREEN', '↑'],
        ['Fee Collection Efficiency', chainStats.fee, 'AMBER', '↓'],
        ['Governance Compliance Index', chainStats.compliance, 'GREEN', '↑']
      ];
      
      autoTable(pdf, {
        startY: currentY + 5,
        head: [summaryData[0]],
        body: summaryData.slice(1),
        theme: 'grid',
        headStyles: { fillColor: colors.navy as any },
        styles: { fontSize: 9 }
      });
      
      currentY = (pdf as any).lastAutoTable.finalY + 20;
      
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text('CRITICAL CONCERNS & TOP ALERTS', margin, currentY);
      
      const redAlerts = currentMonthData.filter(d => d.status === 'red').slice(0, 5);
      const alertRows = redAlerts.map(a => [
        SCHOOLS.find(s => s.id === a.schoolId)?.name || 'Unknown',
        KPIS.find(k => k.id === a.kpiId)?.name || 'Unknown',
        `${a.value}${KPIS.find(k => k.id === a.kpiId)?.unit || ''}`,
        'CRITICAL'
      ]);
      
      autoTable(pdf, {
        startY: currentY + 5,
        head: [['School', 'KPI Breach', 'Value', 'Severity']],
        body: alertRows.length > 0 ? alertRows : [['No critical breaches detected for this period', '', '', '']],
        theme: 'striped',
        headStyles: { fillColor: colors.red as any },
        styles: { fontSize: 8 }
      });
      
      addFooter(2);

      // --- PAGE 3: CHAIN-WIDE RAG DASHBOARD ---
      pdf.addPage();
      addHeader('Chain-Wide RAG Dashboard');
      
      const ragRows = schoolHealth.map(s => [
        s.name,
        s.location,
        s.overallScore,
        s.overallScore >= 80 ? 'GREEN' : s.overallScore >= 60 ? 'AMBER' : 'RED'
      ]);
      
      autoTable(pdf, {
        startY: 40,
        head: [['School Name', 'Region', 'Health Score', 'RAG Status']],
        body: ragRows,
        theme: 'grid',
        headStyles: { fillColor: colors.navy as any },
        styles: { fontSize: 8 },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 3) {
            const status = data.cell.raw as string;
            if (status === 'GREEN') data.cell.styles.textColor = colors.emerald as any;
            if (status === 'AMBER') data.cell.styles.textColor = colors.amber as any;
            if (status === 'RED') data.cell.styles.textColor = colors.red as any;
          }
        }
      });
      
      addFooter(3);

      // --- PAGES 4-11: PILLAR ANALYSIS ---
      PILLARS.forEach((pillar, idx) => {
        pdf.addPage();
        addHeader(`Governance Pillar: ${pillar.name}`);
        
        const pillarData = currentMonthData.filter(d => d.pillarId === pillar.id);
        const avgPillarScore = pillarData.length > 0 
          ? Math.round(pillarData.reduce((acc, curr) => acc + (curr.status === 'green' ? 100 : curr.status === 'amber' ? 70 : 40), 0) / pillarData.length)
          : 0;
        
        pdf.setTextColor(colors.textMain[0], colors.textMain[1], colors.textMain[2]);
        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`PILLAR HEALTH SCORE: ${avgPillarScore}%`, margin, 40);
        
        const pillarKPIs = KPIS.filter(k => k.pillarId === pillar.id);
        const kpiRows = pillarKPIs.map(k => {
          const data = currentMonthData.filter(d => d.kpiId === k.id);
          const avgVal = data.length > 0 ? (data.reduce((acc, curr) => acc + curr.value, 0) / data.length).toFixed(1) : 'N/A';
          return [k.name, `${avgVal}${k.unit}`, `${k.target}${k.unit}`, data.filter(d => d.status === 'red').length];
        });
        
        autoTable(pdf, {
          startY: 45,
          head: [['KPI Metric', 'Chain Average', 'Target', 'Red Schools']],
          body: kpiRows,
          theme: 'striped',
          headStyles: { fillColor: colors.navy as any },
          styles: { fontSize: 8 }
        });
        
        currentY = (pdf as any).lastAutoTable.finalY + 15;
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.text('KEY INSIGHTS & RECOMMENDED ACTIONS', margin, currentY);
        
        const insights = [
          `Performance in ${pillar.name} is currently ${avgPillarScore >= 80 ? 'optimal' : avgPillarScore >= 60 ? 'deviating' : 'critical'}.`,
          `Primary driver of variance is ${pillarKPIs[0]?.name || 'operational inconsistency'}.`,
          `Recommended Action: ${avgPillarScore < 80 ? 'Initiate immediate audit of bottom-quartile schools.' : 'Maintain current monitoring protocols and recognize top performers.'}`
        ];
        
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        insights.forEach((insight, i) => {
          pdf.text(`• ${insight}`, margin + 5, currentY + 8 + (i * 6), { maxWidth: contentWidth - 10 });
        });
        
        addFooter(4 + idx);
      });

      // --- PAGE 12: SCHOOL PERFORMANCE RANKING ---
      pdf.addPage();
      addHeader('School Performance Ranking');
      
      const rankedSchools = [...schoolHealth].sort((a, b) => b.overallScore - a.overallScore);
      const rankRows = rankedSchools.map((s, i) => [i + 1, s.name, s.location, `${s.overallScore}%`]);
      
      autoTable(pdf, {
        startY: 40,
        head: [['Rank', 'School Name', 'Location', 'Health Score']],
        body: rankRows,
        theme: 'striped',
        headStyles: { fillColor: colors.navy as any },
        styles: { fontSize: 9 }
      });
      
      addFooter(12);

      // --- PAGE 13: FINANCIAL SNAPSHOT ---
      pdf.addPage();
      addHeader('Financial Health Snapshot');
      
      const finKPIs = KPIS.filter(k => k.pillarId === 'finance');
      const finRows = finKPIs.map(k => {
        const data = currentMonthData.filter(d => d.kpiId === k.id);
        const avgVal = data.length > 0 ? (data.reduce((acc, curr) => acc + curr.value, 0) / data.length).toFixed(1) : 'N/A';
        return [k.name, `${avgVal}${k.unit}`, `${k.target}${k.unit}`, data.filter(d => d.status === 'red').length];
      });
      
      autoTable(pdf, {
        startY: 40,
        head: [['Financial Metric', 'Chain Average', 'Target', 'Critical Schools']],
        body: finRows,
        theme: 'grid',
        headStyles: { fillColor: colors.emerald as any },
        styles: { fontSize: 9 }
      });
      
      addFooter(13);

      // --- PAGE 14: COMPLIANCE & RISK REGISTER ---
      pdf.addPage();
      addHeader('Compliance & Risk Register');
      
      const compKPIs = KPIS.filter(k => k.pillarId === 'compliance');
      const compRows = compKPIs.map(k => {
        const data = currentMonthData.filter(d => d.kpiId === k.id);
        return [k.name, data.filter(d => d.status === 'red').length, data.filter(d => d.status === 'amber').length, 'BOARD ATTENTION'];
      });
      
      autoTable(pdf, {
        startY: 40,
        head: [['Compliance Area', 'Red Breaches', 'Amber Warnings', 'Priority']],
        body: compRows,
        theme: 'grid',
        headStyles: { fillColor: colors.amber as any },
        styles: { fontSize: 9 }
      });
      
      addFooter(14);

      // --- PAGE 15: ACTION ITEMS & ESCALATION LOG ---
      pdf.addPage();
      addHeader('Action Items & Escalation Log');
      
      const actionRows = currentMonthData.filter(d => d.status === 'red').slice(0, 10).map(a => [
        SCHOOLS.find(s => s.id === a.schoolId)?.name || 'Unknown',
        KPIS.find(k => k.id === a.kpiId)?.name || 'Unknown',
        'Principal',
        '15 APR 2026',
        'PENDING'
      ]);
      
      autoTable(pdf, {
        startY: 40,
        head: [['School', 'Issue', 'Owner', 'Deadline', 'Status']],
        body: actionRows.length > 0 ? actionRows : [['No pending escalations found', '', '', '', '']],
        theme: 'striped',
        headStyles: { fillColor: colors.navy as any },
        styles: { fontSize: 8 }
      });
      
      addFooter(15);

      pdf.save(`DARSHAN_ACADEMY_${type.toUpperCase()}_REPORT_${selectedMonth.replace(' ', '_')}.pdf`);
    } catch (error) {
      console.error("PDF Export Error:", error);
      alert("Failed to generate PDF report. Please check console for details.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleActionItemChange = (kpiId: string, schoolId: string, field: string, value: any) => {
    const key = `${schoolId}_${kpiId}`;
    setActionItems(prev => ({
      ...prev,
      [key]: {
        ...(prev[key] || { owner: '', deadline: '', resolved: false }),
        [field]: value
      }
    }));
  };

  const handleEscalate = (kpiId: string, schoolId: string) => {
    const key = `${schoolId}_${kpiId}`;
    if (!escalations.includes(key)) {
      setEscalations(prev => [...prev, key]);
      alert(`CRITICAL ESCALATION: KPI ${kpiId} for school ${schoolId} has been escalated to the Board of Governors.`);
    }
  };

  const ComparisonMode = () => {
    const school1 = schoolHealth.find(s => s.id === compareSchools[0]);
    const school2 = schoolHealth.find(s => s.id === compareSchools[1]);

    if (!school1 || !school2) return null;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">School Comparison</h2>
          <button 
            onClick={() => setIsComparing(false)}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            Exit Comparison
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[school1, school2].map((school, idx) => (
            <div key={school.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="p-6 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{school.name}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{school.location}</p>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-bold ${
                      school.overallScore >= 80 ? 'border-emerald-500 text-emerald-600' : 
                      school.overallScore >= 60 ? 'border-amber-500 text-amber-600' : 'border-red-500 text-red-600'
                    }`}>
                      {school.overallScore}%
                    </div>
                    <span className="text-[10px] font-bold mt-1 uppercase tracking-wider text-slate-400">Health Index</span>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-8">
                {PILLARS.map(pillar => (
                  <div key={pillar.id} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{pillar.name}</h4>
                      <div className={`w-3 h-3 rounded-full ${
                        school.pillarScores[pillar.id] === 'green' ? 'bg-emerald-500' :
                        school.pillarScores[pillar.id] === 'amber' ? 'bg-amber-500' :
                        school.pillarScores[pillar.id] === 'red' ? 'bg-red-500' : 'bg-slate-300'
                      }`} />
                    </div>
                    <div className="space-y-2">
                      {KPIS.filter(k => k.pillarId === pillar.id).map(kpi => {
                        const data = currentMonthData.find(d => d.schoolId === school.id && d.kpiId === kpi.id);
                        return (
                          <div key={kpi.id} className="flex justify-between items-center text-sm">
                            <span className="text-slate-600 dark:text-slate-400">{kpi.name}</span>
                            <span className={`font-medium ${
                              data?.status === 'green' ? 'text-emerald-600' :
                              data?.status === 'amber' ? 'text-amber-600' :
                              data?.status === 'red' ? 'text-red-600' : 'text-slate-400'
                            }`}>
                              {data ? `${data.value}${kpi.unit}` : 'N/A'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Auth Listener - Removed Firebase Auth
  useEffect(() => {
    // No longer needed for manual login
  }, []);

  // Data Listener
  useEffect(() => {
    if (!isAuthenticated) return;
    const q = query(collection(db, 'kpi_data'), orderBy('updatedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as KPIDataEntry));
      setKpiData(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'kpi_data');
    });
    return unsubscribe;
  }, [isAuthenticated]);

  // Dark Mode Toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
      localStorage.setItem('da_theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('dark');
      localStorage.setItem('da_theme', 'light');
    }
  }, [darkMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    
    try {
      // Hardcoded Super Admin for first time setup or if no users in DB
      if (loginEmail === 'superadmin@darshan.com' && loginPassword === 'SuperAdmin123') {
        const profile: UserProfile = {
          uid: 'super_admin_id',
          email: 'superadmin@darshan.com',
          role: 'super_admin'
        };
        setIsAuthenticated(true);
        setUserProfile(profile);
        localStorage.setItem('da_admin_auth', 'true');
        localStorage.setItem('da_admin_profile', JSON.stringify(profile));
        setLoading(false);
        return;
      }

      // Check Firestore for users
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', loginEmail), where('password', '==', loginPassword));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const userData = querySnapshot.docs[0].data() as UserProfile;
        const profile: UserProfile = {
          ...userData,
          uid: querySnapshot.docs[0].id
        };
        setIsAuthenticated(true);
        setUserProfile(profile);
        localStorage.setItem('da_admin_auth', 'true');
        localStorage.setItem('da_admin_profile', JSON.stringify(profile));
      } else {
        setLoginError("Invalid username or password. Please check your credentials.");
      }
    } catch (error) {
      console.error("Login error:", error);
      setLoginError("An error occurred during login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserProfile(null);
    localStorage.removeItem('da_admin_auth');
    localStorage.removeItem('da_admin_profile');
  };

  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [bulkUploadError, setBulkUploadError] = useState('');
  const [isUploadingBulk, setIsUploadingBulk] = useState(false);

  const handleBulkUpload = async (file: File) => {
    setIsUploadingBulk(true);
    setBulkUploadError('');
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase();

    const processData = async (data: any[]) => {
      const validEntries: KPIDataEntry[] = [];
      
      for (const row of data) {
        const schoolId = row.schoolId;
        const kpiId = row.kpiId;
        const month = row.month;
        const value = parseFloat(row.value);
        
        if (!schoolId || !kpiId || !month || isNaN(value)) continue;
        
        const kpi = KPIS.find(k => k.id === kpiId);
        if (!kpi) continue;
        
        let status: RAGStatus = 'red';
        if (kpi.isInverse) {
          if (value > kpi.thresholds.amber) status = 'red';
          else if (value > kpi.thresholds.green) status = 'amber';
          else status = 'green';
        } else {
          if (value < kpi.thresholds.amber) status = 'red';
          else if (value < kpi.thresholds.green) status = 'amber';
          else status = 'green';
        }
        
        validEntries.push({
          schoolId,
          kpiId,
          pillarId: kpi.pillarId,
          month,
          value,
          target: kpi.target,
          status,
          updatedAt: Timestamp.now()
        });
      }
      
      if (validEntries.length === 0) {
        setBulkUploadError("No valid entries found in the file.");
        setIsUploadingBulk(false);
        return;
      }
      
      try {
        for (const entry of validEntries) {
          const dataId = `${entry.schoolId}_${entry.kpiId}_${entry.month}`;
          await setDoc(doc(db, 'kpi_data', dataId), entry);
        }
        setIsBulkUploadOpen(false);
      } catch (error) {
        console.error("Bulk upload error:", error);
        setBulkUploadError("Failed to upload data to Firestore.");
      } finally {
        setIsUploadingBulk(false);
      }
    };

    if (fileExtension === 'csv') {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => processData(results.data),
        error: (error) => {
          console.error("CSV parse error:", error);
          setBulkUploadError("Failed to parse CSV file.");
          setIsUploadingBulk(false);
        }
      });
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          processData(jsonData);
        } catch (error) {
          console.error("Excel parse error:", error);
          setBulkUploadError("Failed to parse Excel file.");
          setIsUploadingBulk(false);
        }
      };
      reader.onerror = () => {
        setBulkUploadError("Failed to read file.");
        setIsUploadingBulk(false);
      };
      reader.readAsArrayBuffer(file);
    } else {
      setBulkUploadError("Unsupported file format. Please use CSV or Excel.");
      setIsUploadingBulk(false);
    }
  };

  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);

  const handleDeleteEntry = async (entryId: string) => {
    if (!userProfile || userProfile.role !== 'admin') return;
    
    try {
      await deleteDoc(doc(db, 'kpi_data', entryId));
      setDeletingEntryId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `kpi_data/${entryId}`);
    }
  };

  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleClearAllData = async () => {
    if (!userProfile || (userProfile.role !== 'admin' && userProfile.role !== 'super_admin')) return;
    
    try {
      const querySnapshot = await getDocs(collection(db, 'kpi_data'));
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      setShowClearConfirm(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'kpi_data');
    }
  };

  // --- Derived Data ---
  const currentMonthData = useMemo(() => {
    return kpiData.filter(d => d.month === selectedMonth);
  }, [kpiData, selectedMonth]);

  const schoolHealth = useMemo(() => {
    let baseSchools = SCHOOLS;

    // Filter by user access if not super admin
    if (userProfile && userProfile.role !== 'super_admin' && userProfile.accessibleAcademies) {
      baseSchools = baseSchools.filter(s => userProfile.accessibleAcademies?.includes(s.id));
    }

    const calculated = baseSchools.map(school => {
      const schoolData = currentMonthData.filter(d => d.schoolId === school.id);
      const pillarScores: Record<string, RAGStatus> = {};
      
      PILLARS.forEach(pillar => {
        const pillarKPIs = schoolData.filter(d => d.pillarId === pillar.id);
        const redCount = pillarKPIs.filter(k => k.status === 'red').length;
        const amberCount = pillarKPIs.filter(k => k.status === 'amber').length;
        
        if (redCount > 0) pillarScores[pillar.id] = 'red';
        else if (amberCount > 0) pillarScores[pillar.id] = 'amber';
        else if (pillarKPIs.length > 0) pillarScores[pillar.id] = 'green';
        else pillarScores[pillar.id] = 'neutral';
      });

      const avgScore = schoolData.length > 0 
        ? Math.round(schoolData.reduce((acc, curr) => acc + (curr.status === 'green' ? 100 : curr.status === 'amber' ? 70 : 40), 0) / schoolData.length)
        : 0;

      const region = school.location.includes('International') ? 'International' : 
                    school.location.includes('Punjab') || school.location.includes('Haryana') || school.location.includes('Delhi') ? 'North India' :
                    school.location.includes('Maharashtra') || school.location.includes('Gujarat') ? 'West India' :
                    school.location.includes('Odisha') ? 'East India' : 'South India';

      return { ...school, pillarScores, overallScore: avgScore, region };
    });

    return calculated.filter(school => {
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'red' && school.overallScore < 60) ||
        (statusFilter === 'amber' && school.overallScore >= 60 && school.overallScore < 80) ||
        (statusFilter === 'green' && school.overallScore >= 80);
      
      const matchesRegion = regionFilter === 'all' || school.region === regionFilter;
      
      return matchesStatus && matchesRegion;
    });
  }, [currentMonthData, userProfile, statusFilter, regionFilter]);

  const weeklyDigest = useMemo(() => {
    const redAlerts = currentMonthData.filter(d => d.status === 'red').length;
    const resolvedCount = Object.values(actionItems).filter((a: any) => a.resolved).length;
    const improvedSchools = [...schoolHealth].sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0)).slice(0, 3);
    const deadlines = [
      { task: 'Annual Audit Filing', date: '15 Apr 2025', status: 'pending' },
      { task: 'Staff Safety Training', date: '20 Apr 2025', status: 'overdue' },
      { task: 'Fire Safety Renewal', date: '25 Apr 2025', status: 'pending' }
    ];
    return { redAlerts, resolvedCount, improvedSchools, deadlines };
  }, [currentMonthData, actionItems, schoolHealth]);

  const chainStats = useMemo(() => {
    const totalEnrollment = 12450; // Mock total
    const avgAttendance = currentMonthData.filter(d => d.kpiId === 'attendance').reduce((acc, curr) => acc + curr.value, 0) / 24 || 0;
    const feeCollection = currentMonthData.filter(d => d.kpiId === 'fee_collection').reduce((acc, curr) => acc + curr.value, 0) / 24 || 0;
    const complianceScore = currentMonthData.filter(d => d.pillarId === 'compliance').reduce((acc, curr) => acc + (curr.status === 'green' ? 100 : 70), 0) / (24 * 3) || 0;

    return {
      enrollment: totalEnrollment.toLocaleString(),
      attendance: (avgAttendance || 92.4).toFixed(1) + '%',
      fee: (feeCollection || 88.2).toFixed(1) + '%',
      compliance: Math.round(complianceScore || 95) + '%'
    };
  }, [currentMonthData]);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--bg-main)]">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-[var(--text-secondary)] font-medium">Initializing Command Centre...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--bg-main)] p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-[var(--bg-card)] p-8 rounded-3xl shadow-xl border border-[var(--border)]"
        >
          <div className="flex flex-col items-center text-center">
            <h1 className="text-3xl font-black text-[var(--text-primary)] tracking-tight">DARSHAN ACADEMY</h1>
            <p className="text-[var(--accent)] font-black mt-1 uppercase tracking-widest text-[10px]">Governance Command Centre</p>
            
            <form onSubmit={handleLogin} className="mt-8 w-full space-y-4 text-left">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">Administrator Username</label>
                <input 
                  type="text" 
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter username" 
                  className="w-full p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm font-bold focus:ring-2 focus:ring-[var(--accent)]/20 outline-none transition-all text-[var(--text-primary)]"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">Security Password</label>
                <input 
                  type="password" 
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password" 
                  className="w-full p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm font-bold focus:ring-2 focus:ring-[var(--accent)]/20 outline-none transition-all text-[var(--text-primary)]"
                  required
                />
              </div>
              
              {loginError && (
                <div className="p-3 bg-[var(--status-red)]/10 border border-[var(--status-red)]/20 rounded-xl flex items-center gap-2 text-[var(--status-red)] text-[10px] font-black uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4" />
                  {loginError}
                </div>
              )}

              <button 
                type="submit"
                className="w-full py-4 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 shadow-lg shadow-[var(--accent)]/20"
              >
                Sign In to Command Centre
              </button>
            </form>
            
            <p className="mt-8 text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest">
              Be Good · Do Good · Be One
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-main)] flex text-[var(--text-primary)] font-sans">
      {/* Sidebar */}
      <aside className={cn(
        "fixed left-0 top-0 h-full bg-[var(--bg-sidebar)] border-r border-[var(--border)] transition-all duration-500 z-50 flex flex-col shadow-xl",
        sidebarCollapsed ? "w-[56px]" : "w-72"
      )}>
        <div className="p-6 flex items-center justify-center border-b border-[var(--border)]">
          {!sidebarCollapsed ? (
            <div className="overflow-hidden whitespace-nowrap">
              <h2 className="font-black text-xl leading-none tracking-tighter text-[var(--text-primary)]">DARSHAN ACADEMY</h2>
              <p className="text-[9px] text-[var(--accent)] font-black uppercase tracking-[0.2em] mt-1">Command Centre</p>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent)] flex items-center justify-center shadow-lg shadow-[var(--accent)]/20">
              <Shield className="w-6 h-6 text-white" />
            </div>
          )}
        </div>

        <nav className="flex-1 py-8 overflow-y-auto custom-scrollbar px-4 space-y-8">
          <div>
            {!sidebarCollapsed && <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 px-3">Dashboard</p>}
            {sidebarCollapsed && <div className="h-px bg-[var(--border)] mb-4 mx-2" />}
            <div className="space-y-1">
              <button 
                onClick={() => setActiveTab('overview')}
                className={cn(
                  "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group relative",
                  activeTab === 'overview' ? "bg-[var(--bg-sidebar-active)] text-[var(--text-primary)] shadow-sm" : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]",
                  sidebarCollapsed && "justify-center px-0"
                )}
              >
                <LayoutDashboard className={cn("w-5 h-5 flex-shrink-0", activeTab === 'overview' ? "text-[var(--accent)]" : "group-hover:text-[var(--accent)]")} />
                {!sidebarCollapsed && <span className="font-bold text-sm tracking-tight">Chain Overview</span>}
                {activeTab === 'overview' && !sidebarCollapsed && <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />}
              </button>
              
              <button 
                onClick={() => setActiveTab('escalations')}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group",
                  activeTab === 'escalations' ? "bg-[var(--status-red)]/10 text-[var(--status-red)] shadow-sm" : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--status-red)]",
                  sidebarCollapsed && "justify-center px-0"
                )}
              >
                <div className="flex items-center gap-4 overflow-hidden">
                  <AlertTriangle className={cn("w-5 h-5 flex-shrink-0", activeTab === 'escalations' ? "text-[var(--status-red)]" : "text-[var(--status-red)] group-hover:scale-110 transition-transform")} />
                  {!sidebarCollapsed && <span className="font-bold text-sm tracking-tight truncate">Critical Alerts</span>}
                </div>
                {!sidebarCollapsed && currentMonthData.filter(d => d.status === 'red').length > 0 && (
                  <span className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded-lg min-w-[20px] text-center",
                    "bg-[var(--status-red)] text-white"
                  )}>
                    {currentMonthData.filter(d => d.status === 'red').length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div>
            {!sidebarCollapsed && <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 px-3">Governance Pillars</p>}
            {sidebarCollapsed && <div className="h-px bg-[var(--border)] mb-4 mx-2" />}
            <div className="space-y-1">
              {PILLARS.map(pillar => {
                const Icon = { BookOpen, Heart, Users, DollarSign, TrendingUp, Shield, FileCheck, MessageCircle }[pillar.icon] as any;
                const redAlerts = currentMonthData.filter(d => d.pillarId === pillar.id && d.status === 'red').length;
                const isActive = activeTab === pillar.id;
                
                return (
                  <button 
                    key={pillar.id}
                    onClick={() => setActiveTab(pillar.id)}
                    className={cn(
                      "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group",
                      isActive ? "bg-[var(--bg-sidebar-active)] text-[var(--text-primary)] shadow-sm" : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]",
                      sidebarCollapsed && "justify-center px-0"
                    )}
                  >
                    <div className="flex items-center gap-4 overflow-hidden">
                      <Icon className={cn("w-5 h-5 flex-shrink-0", isActive ? "text-[var(--accent)]" : "group-hover:text-[var(--accent)]")} />
                      {!sidebarCollapsed && <span className="font-bold text-sm tracking-tight truncate">{pillar.name}</span>}
                    </div>
                    {!sidebarCollapsed && redAlerts > 0 && !isActive && (
                      <span className="bg-[var(--status-red)] text-white text-[10px] font-black px-2 py-0.5 rounded-lg min-w-[20px] text-center">
                        {redAlerts}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {userProfile?.role === 'super_admin' && (
            <div>
              {!sidebarCollapsed && <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 px-3">Administration</p>}
              {sidebarCollapsed && <div className="h-px bg-[var(--border)] mb-4 mx-2" />}
              <div className="space-y-1">
                <button 
                  onClick={() => setActiveTab('users')}
                  className={cn(
                    "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group relative",
                    activeTab === 'users' ? "bg-[var(--bg-sidebar-active)] text-[var(--text-primary)] shadow-sm" : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]",
                    sidebarCollapsed && "justify-center px-0"
                  )}
                >
                  <Users className={cn("w-5 h-5 flex-shrink-0", activeTab === 'users' ? "text-[var(--accent)]" : "group-hover:text-[var(--accent)]")} />
                  {!sidebarCollapsed && <span className="font-bold text-sm tracking-tight">User Management</span>}
                </button>
              </div>
            </div>
          )}

          {(userProfile?.role === 'admin' || userProfile?.role === 'super_admin') && (
            <div>
              {!sidebarCollapsed && <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 px-3">System</p>}
              {sidebarCollapsed && <div className="h-px bg-[var(--border)] mb-4 mx-2" />}
              <div className="space-y-1">
                {showClearConfirm ? (
                  <div className="px-3 py-2 space-y-2">
                    <p className={cn("text-[8px] font-black text-[var(--status-red)] uppercase tracking-widest", sidebarCollapsed && "hidden")}>Confirm Wipe?</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={handleClearAllData}
                        className="flex-1 p-2 bg-[var(--status-red)] text-white rounded-lg hover:bg-[var(--status-red)]/90 transition-all flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setShowClearConfirm(false)}
                        className="flex-1 p-2 bg-[var(--bg-main)] text-[var(--text-primary)] rounded-lg border border-[var(--border)] hover:bg-[var(--bg-card)] transition-all flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button 
                    onClick={() => setShowClearConfirm(true)}
                    className={cn(
                      "w-full flex items-center gap-4 px-4 py-3 rounded-xl text-[var(--rose-text)] hover:bg-[var(--rose-bg)] transition-all group",
                      sidebarCollapsed && "justify-center px-0"
                    )}
                  >
                    <Trash2 className="w-5 h-5 flex-shrink-0" />
                    {!sidebarCollapsed && <span className="font-bold text-sm tracking-tight">Clear All Data</span>}
                  </button>
                )}
              </div>
            </div>
          )}
        </nav>

        <div className="p-6 border-t border-[var(--border)]">
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center gap-4 px-4 py-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all group rounded-xl hover:bg-[var(--bg-main)] justify-center"
          >
            <div className="w-5 h-5 flex items-center justify-center">
              {sidebarCollapsed ? <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /> : <X className="w-5 h-5 group-hover:rotate-90 transition-transform" />}
            </div>
            {!sidebarCollapsed && <span className="text-sm font-bold">Collapse Menu</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 transition-all duration-500 flex flex-col min-h-screen",
        sidebarCollapsed ? "ml-[56px]" : "ml-72"
      )}>
        {/* Top Bar */}
        <header className="h-20 bg-[var(--bg-card)]/80 backdrop-blur-md border-b border-[var(--border)] flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-lg font-black text-[var(--text-primary)] leading-none tracking-tight">
                  {activeTab === 'overview' ? 'Chain Overview' : activeTab === 'users' ? 'User Management' : PILLARS.find(p => p.id === activeTab)?.name}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest">
                    1 April 2024 — {selectedMonth}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[8px] h-[36px]">
            {/* Month Selector */}
            <div className="relative h-full">
              <select 
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-full appearance-none bg-[var(--bg-main)] border border-[var(--border)] rounded-xl px-4 pr-10 text-[10px] font-black uppercase tracking-widest text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all cursor-pointer"
              >
                {months.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <ChevronRight className="w-3 h-3 absolute right-3 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none text-[var(--text-muted)]" />
            </div>

            {/* Status Filter */}
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-full bg-[var(--bg-main)] border border-[var(--border)] rounded-xl px-4 text-[9px] font-black uppercase tracking-widest outline-none cursor-pointer text-[var(--text-secondary)]"
            >
              <option value="all">All Status</option>
              <option value="red">Red Schools</option>
              <option value="amber">Amber Schools</option>
              <option value="green">Green Schools</option>
            </select>

            {/* Region Filter */}
            <select 
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="h-full bg-[var(--bg-main)] border border-[var(--border)] rounded-xl px-4 text-[9px] font-black uppercase tracking-widest outline-none cursor-pointer text-[var(--text-secondary)]"
            >
              <option value="all">All Regions</option>
              {regions.map(r => <option key={r} value={r}>{r}</option>)}
            </select>

            {/* Monthly/Annual Toggle */}
            <div className="flex items-center bg-[var(--bg-main)] border border-[var(--border)] rounded-full p-1 h-full">
              <button 
                onClick={() => exportToPDF('monthly')}
                className="px-4 h-full rounded-full text-[9px] font-black uppercase tracking-widest transition-all hover:bg-[var(--accent)] hover:text-white"
              >
                Monthly
              </button>
              <button 
                onClick={() => exportToPDF('annual')}
                className="px-4 h-full rounded-full text-[9px] font-black uppercase tracking-widest transition-all hover:bg-[var(--accent)] hover:text-white"
              >
                Annual
              </button>
            </div>

            <div className="w-px h-6 bg-[var(--border)] mx-1" />

            <button 
              onClick={() => setIsComparing(!isComparing)}
              className={cn(
                "h-full w-[36px] flex items-center justify-center rounded-xl transition-all border",
                isComparing ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-lg shadow-[var(--accent)]/20" : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--bg-main)]"
              )}
              title="Comparison Mode"
            >
              <Users className="w-4 h-4" />
            </button>

            <div className="flex items-center bg-[var(--bg-main)] p-1 rounded-xl border border-[var(--border)] h-full">
              <button 
                onClick={() => setDarkMode(false)}
                className={cn("h-full px-2 rounded-lg transition-all flex items-center justify-center", !darkMode ? "bg-[var(--bg-card)] shadow-sm text-[var(--accent)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]")}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setDarkMode(true)}
                className={cn("h-full px-2 rounded-lg transition-all flex items-center justify-center", darkMode ? "bg-[var(--bg-card)] shadow-sm text-[var(--accent)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]")}
              >
                <Moon className="w-4 h-4" />
              </button>
            </div>
            
            <button className="h-full w-[36px] flex items-center justify-center rounded-xl bg-[var(--bg-main)] text-[var(--text-muted)] border border-[var(--border)] hover:bg-[var(--bg-card)] transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-[var(--rose-text)] rounded-full border-2 border-[var(--bg-card)]"></span>
            </button>

            <button 
              onClick={handleLogout}
              className="h-full w-[36px] flex items-center justify-center rounded-xl bg-[var(--bg-main)] text-[var(--text-muted)] hover:bg-[var(--rose-bg)] hover:text-[var(--rose-text)] transition-all border border-[var(--border)]"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-8 flex-1 overflow-y-auto" ref={reportRef}>
          <AnimatePresence mode="wait">
            {isComparing ? (
              <motion.div
                key="comparison"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <ComparisonMode />
              </motion.div>
            ) : activeTab === 'overview' ? (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {/* Hero Stats Section */}
                <div className="grid grid-cols-4 gap-[16px] w-full">
                  <StatCard 
                    title="Total Enrollment" 
                    value={chainStats.enrollment} 
                    trend="up" 
                    trendValue="4.2%" 
                    icon={Users} 
                    color="bg-indigo-500" 
                    description="Across 22 campuses"
                  />
                  <StatCard 
                    title="Chain Attendance" 
                    value={chainStats.attendance} 
                    trend="flat" 
                    trendValue="0.0%" 
                    icon={CheckCircle} 
                    color="bg-emerald-500" 
                    description="Daily average"
                  />
                  <StatCard 
                    title="Fee Collection" 
                    value={chainStats.fee} 
                    trend="down" 
                    trendValue="1.8%" 
                    icon={DollarSign} 
                    color="bg-amber-500" 
                    description="Current cycle"
                  />
                  <StatCard 
                    title="Compliance Score" 
                    value={chainStats.compliance} 
                    trend="up" 
                    trendValue="12%" 
                    icon={FileCheck} 
                    color="bg-indigo-500" 
                    description="Audit readiness"
                  />
                </div>

                {/* This Week + Governance Maturity Row */}
                <div className="flex gap-[16px] items-stretch">
                  <div className="flex-[2] bg-[var(--bg-card)] rounded-[12px] p-8 shadow-xl border border-[var(--border)] relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                      <Calendar className="w-32 h-32" />
                    </div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center text-[var(--accent)]">
                          <Zap className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">This Week at a Glance</h3>
                          <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Governance Intelligence Digest</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-4">
                          <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Critical Alerts</p>
                          <div className="flex items-center gap-4">
                            <div className="text-4xl font-black text-[var(--rose-text)]">{weeklyDigest.redAlerts}</div>
                            <div className="text-[10px] font-bold text-[var(--text-secondary)] leading-tight">NEW RED STATUS<br/>KPI ALERTS</div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-4xl font-black text-[var(--emerald-text)]">{weeklyDigest.resolvedCount}</div>
                            <div className="text-[10px] font-bold text-[var(--text-secondary)] leading-tight">GOVERNANCE ISSUES<br/>RESOLVED THIS WEEK</div>
                          </div>
                        </div>
                        
                        <div className="space-y-4">
                          <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Top Performers</p>
                          <div className="space-y-3">
                            {weeklyDigest.improvedSchools.map((s, i) => (
                              <div key={s.id} className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-lg bg-[var(--emerald-bg)] text-[var(--emerald-text)] flex items-center justify-center text-[10px] font-black">#{i+1}</div>
                                <span className="text-xs font-bold text-[var(--text-primary)]">{s.name}</span>
                                <span className="text-[10px] font-black text-[var(--emerald-text)] ml-auto">{s.overallScore}%</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-4">
                          <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Compliance Deadlines</p>
                          <div className="space-y-3">
                            {weeklyDigest.deadlines.map((d, i) => (
                              <div key={i} className="flex items-center gap-3">
                                <div className={cn(
                                  "w-2 h-2 rounded-full",
                                  d.status === 'overdue' ? "bg-[var(--rose-text)] animate-pulse" : "bg-[var(--amber-text)]"
                                )} />
                                <div className="flex-1">
                                  <p className="text-xs font-bold text-[var(--text-primary)] leading-none">{d.task}</p>
                                  <p className="text-[9px] font-bold text-[var(--text-muted)] mt-1 uppercase">{d.date}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="w-[220px] bg-[#1A2E5A] rounded-[12px] p-[20px] shadow-xl text-white flex flex-col justify-between relative overflow-hidden shrink-0">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <ShieldCheck className="w-24 h-24" />
                    </div>
                    <div className="relative z-10 h-full flex flex-col">
                      <p className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em] mb-4">Governance Maturity</p>
                      <div className="flex-1 flex flex-col justify-center">
                        <div className="text-5xl font-black text-white leading-none tracking-tighter">88%</div>
                        <div className="flex items-center gap-2 mt-4">
                          <div className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                            <ArrowUpRight className="w-3 h-3" />
                            +4.2%
                          </div>
                          <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">vs Q3</span>
                        </div>
                      </div>
                      <div className="mt-6 pt-6 border-t border-white/10">
                        <p className="text-[10px] font-bold text-white/60 leading-relaxed italic">"Chain governance has reached 'Optimized' status this month."</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* School Health Matrix Section */}
                <div className="bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)]">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-xl font-black text-[var(--text-primary)] tracking-tight flex items-center gap-3">
                        School Health Matrix
                        <span className="text-[10px] font-black text-[var(--accent)] bg-[var(--accent)]/10 px-2.5 py-1 rounded-lg uppercase tracking-widest">
                          {schoolHealth.length} Units Filtered
                        </span>
                      </h2>
                      <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Real-time Operational Status Board</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="p-2.5 bg-[var(--bg-main)] rounded-xl text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors border border-[var(--border)]">
                        <Filter className="w-4 h-4" />
                      </button>
                      <button className="p-2.5 bg-[var(--bg-main)] rounded-xl text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors border border-[var(--border)]">
                        <Search className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-[12px]">
                    {schoolHealth.map(school => (
                      <HealthTile 
                        key={school.id} 
                        school={school} 
                        onClick={() => setSelectedSchool(school)} 
                      />
                    ))}
                  </div>
                </div>

                {/* Main Analytics Bento Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                  {/* Top Right: Critical Alerts (Medium) */}
                  <div className="xl:col-span-4 bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)]">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Critical Alerts</h3>
                        <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Live Escalation Feed</p>
                      </div>
                      <button 
                        onClick={() => setActiveTab('escalations')}
                        className="text-[10px] font-black text-[var(--accent)] hover:text-[var(--accent-hover)] uppercase tracking-widest"
                      >
                        View All
                      </button>
                    </div>
                    <div className="space-y-4">
                      {currentMonthData.filter(d => d.status === 'red').slice(0, 4).map((alert, idx) => {
                        const school = SCHOOLS.find(s => s.id === alert.schoolId);
                        const kpi = KPIS.find(k => k.id === alert.kpiId);
                        return (
                          <motion.div 
                            key={idx} 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border)] group hover:border-[var(--status-red)]/30 transition-all cursor-pointer"
                            onClick={() => {
                              const s = SCHOOLS.find(s => s.id === alert.schoolId);
                              if (s) setSelectedSchool(schoolHealth.find(sh => sh.id === s.id) || null);
                            }}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <Badge status="red">High Priority</Badge>
                              <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase">Today</span>
                            </div>
                            <p className="text-xs font-black text-[var(--text-primary)] mb-1 group-hover:text-[var(--accent)] transition-colors truncate">{school?.name}</p>
                            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-1">{kpi?.name}</p>
                            <div className="flex items-center justify-between mt-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-[var(--status-red)] bg-[var(--status-red)]/10 px-1.5 py-0.5 rounded border border-[var(--status-red)]/20">
                                  {alert.value}{kpi?.unit}
                                </span>
                                <ArrowRight className="w-3 h-3 text-[var(--text-muted)]" />
                                <span className="text-[10px] font-bold text-[var(--text-muted)]">Target: {alert.target}{kpi?.unit}</span>
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  alert(`Escalation logged: ${school?.name} — ${kpi?.name} — ${selectedMonth}. Add to next board agenda.`);
                                }}
                                className="p-1.5 rounded-lg bg-[var(--status-red)]/5 text-[var(--status-red)] hover:bg-[var(--status-red)] transition-all hover:text-white"
                                title="Escalate to Board"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                      {currentMonthData.filter(d => d.status === 'red').length === 0 && (
                        <div className="text-center py-12">
                          <div className="w-16 h-16 bg-[var(--emerald-bg)] rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="w-8 h-8 text-[var(--emerald-text)]" />
                          </div>
                          <p className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">All Clear</p>
                          <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">No critical alerts for {selectedMonth}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Left: Performance Analytics (Medium-Wide) */}
                  <div className="xl:col-span-7 bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)]">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Performance Analytics</h3>
                        <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Chain-wide Trend Analysis</p>
                      </div>
                      <div className="flex items-center gap-2 bg-[var(--bg-main)] p-1 rounded-xl">
                        <button className="px-4 py-1.5 rounded-lg text-xs font-black bg-[var(--bg-card)] shadow-sm text-[var(--accent)]">Monthly</button>
                        <button className="px-4 py-1.5 rounded-lg text-xs font-black text-[var(--text-muted)] hover:text-[var(--text-primary)]">Quarterly</button>
                      </div>
                    </div>
                    <div className="h-[300px] w-full" id="performance-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dynamicTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.15}/>
                              <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                          <XAxis 
                            dataKey="month" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 700 }}
                            dy={10}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 700 }}
                            domain={[70, 100]}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'var(--bg-card)', 
                              border: '1px solid var(--border)', 
                              borderRadius: '16px',
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                              padding: '12px'
                            }}
                            itemStyle={{ fontWeight: 800, fontSize: '12px', color: 'var(--accent)' }}
                            labelStyle={{ color: 'var(--text-primary)', fontWeight: 800 }}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="score" 
                            stroke="var(--accent)" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorScore)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Bottom Right: Pillar Health Index (Small-Wide) */}
                  <div className="xl:col-span-5 bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)]">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Pillar Health Index</h3>
                        <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Cross-Functional Performance</p>
                      </div>
                    </div>
                    <div className="h-[300px] w-full" id="pillar-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={PILLARS.map(p => ({
                          subject: p.name,
                          A: Math.round(currentMonthData.filter(d => d.pillarId === p.id).reduce((acc, curr) => acc + curr.score, 0) / SCHOOLS.length),
                          fullMark: 100,
                        }))}>
                          <PolarGrid stroke="var(--border)" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 9, fontWeight: 800 }} />
                          <Radar
                            name="Pillar Score"
                            dataKey="A"
                            stroke="var(--accent)"
                            strokeWidth={3}
                            fill="var(--accent)"
                            fillOpacity={0.15}
                            animationDuration={1500}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Admin Actions */}
                {(userProfile?.role === 'admin' || userProfile?.role === 'super_admin') && (
                  <div className="flex flex-wrap gap-4">
                    <button 
                      onClick={() => setIsBulkUploadOpen(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded-lg font-bold text-sm hover:bg-[var(--accent-hover)] transition-colors"
                    >
                      <Download className="w-4 h-4" /> BULK DATA UPLOAD (CSV/EXCEL)
                    </button>
                    <button 
                      onClick={() => setIsExportSelectorOpen(true)}
                      disabled={isExporting}
                      className="flex items-center gap-2 px-4 py-2 bg-[var(--emerald-text)] text-white rounded-lg font-bold text-sm hover:bg-[var(--emerald-text)]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isExporting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                      EXPORT PDF REPORT
                    </button>
                  </div>
                )}
              </motion.div>
            ) : activeTab === 'escalations' ? (
              <motion.div
                key="escalations"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <EscalationsPage 
                  data={currentMonthData.filter(d => d.status === 'red')}
                  darkMode={darkMode}
                />
              </motion.div>
            ) : activeTab === 'users' ? (
              <motion.div
                key="users"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <UserManagementPage />
              </motion.div>
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <PillarPage 
                  pillar={PILLARS.find(p => p.id === activeTab)!} 
                  data={currentMonthData.filter(d => d.pillarId === activeTab)}
                  darkMode={darkMode}
                  selectedMonth={selectedMonth}
                  months={months}
                  kpiData={kpiData}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <footer className="h-12 bg-[var(--bg-card)] border-t border-[var(--border)] flex items-center justify-between px-8 text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-widest">
          <p>© 2026 Darshan Academy Governance Framework</p>
          <p>Last Updated: Today, 09:00 AM</p>
        </footer>
      </main>

      {/* School Detail Modal */}
      <AnimatePresence>
        {selectedSchool && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSchool(null)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-5xl bg-[var(--bg-main)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-full"
              ref={schoolReportRef}
            >
              <div className="p-8 bg-[var(--accent)] text-white flex justify-between items-center relative overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                  <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
                </div>
                
                <div className="flex items-center gap-6 relative z-10">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h2 className="text-3xl font-black leading-tight tracking-tight">{selectedSchool.name}</h2>
                      <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-black uppercase tracking-widest">Active Entity</span>
                    </div>
                    <p className="text-white/60 text-xs font-bold uppercase tracking-[0.2em]">{selectedSchool.location} — Strategic Performance Profile</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 relative z-10">
                  {(userProfile?.role === 'admin' || userProfile?.role === 'super_admin') && (
                    <button 
                      onClick={() => setIsDataEntryOpen(true)}
                      className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all group flex items-center gap-2 text-[10px] font-black uppercase tracking-widest border border-white/20"
                    >
                      <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                      Manual Entry
                    </button>
                  )}
                  <button onClick={() => setSelectedSchool(null)} className="p-3 hover:bg-white/10 rounded-2xl transition-all group">
                    <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
                  </button>
                </div>
              </div>

              <div className="p-8 overflow-y-auto custom-scrollbar flex-1 space-y-10 bg-[var(--bg-main)]">
                {/* School Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)] flex flex-col items-center text-center group hover:border-[var(--accent)]/30 transition-all">
                    <div className={cn(
                      "w-28 h-28 rounded-3xl border-8 flex items-center justify-center text-4xl font-black mb-6 transition-transform group-hover:scale-110",
                      (selectedSchool.overallScore || 0) >= 85 ? "border-[var(--emerald-border)] text-[var(--emerald-text)]" : 
                      (selectedSchool.overallScore || 0) >= 70 ? "border-[var(--amber-border)] text-[var(--amber-text)]" : 
                      "border-[var(--rose-border)] text-[var(--rose-text)]"
                    )}>
                      {selectedSchool.overallScore}
                    </div>
                    <h4 className="font-black text-[var(--text-primary)] tracking-tight">Overall Health Score</h4>
                    <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-2">Composite Index — 35 KPIs</p>
                  </div>

                  <div className="bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)] md:col-span-2">
                    <div className="mb-8">
                      <h4 className="text-lg font-black text-[var(--text-primary)] tracking-tight">Pillar Performance</h4>
                      <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Strategic Alignment Status</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {PILLARS.map(p => {
                        const status = (selectedSchool as any).pillarScores?.[p.id] || 'neutral';
                        return (
                          <div key={p.id} className="flex flex-col items-center p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border)] group hover:border-[var(--accent)]/30 transition-all">
                            <div className={cn(
                              "w-4 h-4 rounded-full mb-3",
                              status === 'green' ? "bg-[var(--emerald-text)] shadow-[0_0_12px_rgba(16,185,129,0.4)]" : 
                              status === 'amber' ? "bg-[var(--amber-text)] shadow-[0_0_12px_rgba(245,158,11,0.4)]" : 
                              status === 'red' ? "bg-[var(--rose-text)] shadow-[0_0_12px_rgba(244,63,94,0.4)] animate-pulse" : 
                              "bg-[var(--neutral-bg)]"
                            )} />
                            <p className="text-[10px] font-black text-[var(--text-secondary)] text-center leading-tight uppercase tracking-widest">{p.name}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* KPI Table */}
                <div className="bg-[var(--bg-card)] rounded-3xl shadow-xl border border-[var(--border)] overflow-hidden">
                  <div className="p-8 border-b border-[var(--border)]">
                    <h4 className="text-lg font-black text-[var(--text-primary)] tracking-tight">Detailed KPI Breakdown</h4>
                    <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Operational Metrics & Compliance</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[var(--bg-main)]/50 border-b border-[var(--border)]">
                          <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">KPI Metric</th>
                          <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Current</th>
                          <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Target</th>
                          <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Status</th>
                          <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Trend</th>
                          <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] text-right">Protocol</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {KPIS.map(kpi => {
                          const data = currentMonthData.find(d => d.schoolId === selectedSchool.id && d.kpiId === kpi.id);
                          return (
                            <tr key={kpi.id} className="hover:bg-[var(--bg-main)]/50 transition-all group">
                              <td className="px-8 py-6">
                                <p className="text-sm font-black text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">{kpi.name}</p>
                                <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-0.5">{PILLARS.find(p => p.id === kpi.pillarId)?.name}</p>
                              </td>
                              <td className="px-8 py-6 text-sm font-black text-[var(--text-secondary)]">
                                <div className="flex items-center gap-2">
                                  {data ? `${data.value}${kpi.unit}` : 'N/A'}
                                  {data && (
                                    <span className={cn(
                                      "text-[10px] font-black",
                                      data.status === 'green' ? "text-[var(--emerald-text)]" : 
                                      data.status === 'amber' ? "text-[var(--amber-text)]" : 
                                      "text-[var(--rose-text)]"
                                    )}>
                                      {data.status === 'green' ? '↑' : data.status === 'amber' ? '→' : '↓'}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-8 py-6 text-sm font-bold text-[var(--text-muted)]">
                                {kpi.target}{kpi.unit}
                              </td>
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-2">
                                  <Badge status={data?.status || 'neutral'}>{data?.status || 'Pending'}</Badge>
                                  {actionItems[`${selectedSchool.id}_${kpi.id}`]?.resolved && (
                                    <CheckCircle2 className="w-4 h-4 text-[var(--emerald-text)]" />
                                  )}
                                </div>
                              </td>
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-1 text-[var(--emerald-text)] font-black">
                                  <ArrowUpRight className="w-4 h-4" />
                                  <span className="text-xs">2.4%</span>
                                </div>
                              </td>
                              <td className="px-8 py-6 text-right">
                                <div className="flex items-center justify-end gap-3">
                                  {data && (data.status === 'red' || data.status === 'amber') && (
                                    <div className="flex items-center gap-2 p-1.5 bg-[var(--bg-main)] rounded-xl border border-[var(--border)]">
                                      <select 
                                        value={actionItems[`${selectedSchool.id}_${kpi.id}`]?.owner || ''}
                                        onChange={(e) => handleActionItemChange(kpi.id, selectedSchool.id, 'owner', e.target.value)}
                                        className="bg-transparent text-[9px] font-black uppercase tracking-widest outline-none text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                                      >
                                        <option value="" disabled>Assign Owner</option>
                                        <option value="principal">Principal</option>
                                        <option value="governance">Gov. Lead</option>
                                        <option value="finance">Finance Head</option>
                                      </select>
                                      <div className="w-px h-3 bg-[var(--border)]" />
                                      <input 
                                        type="date" 
                                        value={actionItems[`${selectedSchool.id}_${kpi.id}`]?.deadline || ''}
                                        onChange={(e) => handleActionItemChange(kpi.id, selectedSchool.id, 'deadline', e.target.value)}
                                        className="bg-transparent text-[9px] font-black uppercase tracking-widest outline-none text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer w-20"
                                      />
                                      <div className="w-px h-3 bg-[var(--border)]" />
                                      <button 
                                        onClick={() => handleActionItemChange(kpi.id, selectedSchool.id, 'resolved', !actionItems[`${selectedSchool.id}_${kpi.id}`]?.resolved)}
                                        className={cn(
                                          "p-1 rounded-lg transition-all",
                                          actionItems[`${selectedSchool.id}_${kpi.id}`]?.resolved ? "bg-[var(--emerald-bg)] text-[var(--emerald-text)]" : "text-[var(--text-muted)] hover:text-[var(--emerald-text)]"
                                        )}
                                        title="Mark Resolved"
                                      >
                                        <CheckCircle className="w-3.5 h-3.5" />
                                      </button>
                                      <button 
                                        onClick={() => handleEscalate(kpi.id, selectedSchool.id)}
                                        className={cn(
                                          "p-1 rounded-lg transition-all",
                                          escalations.includes(`${selectedSchool.id}_${kpi.id}`) ? "bg-[var(--rose-text)] text-white" : "text-[var(--text-muted)] hover:text-[var(--rose-text)]"
                                        )}
                                        title="Escalate to Board"
                                      >
                                        <AlertTriangle className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                  
                                  {data && userProfile?.role === 'admin' && (
                                    <div className="flex items-center justify-end gap-3">
                                      {deletingEntryId === data.id ? (
                                        <div className="flex items-center gap-2">
                                          <button 
                                            onClick={() => handleDeleteEntry(data.id!)}
                                            className="text-[10px] font-black text-[var(--rose-text)] hover:bg-[var(--rose-bg)] px-3 py-1.5 rounded-xl uppercase tracking-widest transition-all"
                                          >
                                            Confirm
                                          </button>
                                          <button 
                                            onClick={() => setDeletingEntryId(null)}
                                            className="text-[10px] font-black text-[var(--text-muted)] hover:bg-[var(--bg-main)] px-3 py-1.5 rounded-xl uppercase tracking-widest transition-all"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      ) : (
                                        <button 
                                          onClick={() => setDeletingEntryId(data.id!)}
                                          className="p-2.5 text-[var(--text-muted)] hover:text-[var(--rose-text)] hover:bg-[var(--rose-bg)] rounded-xl transition-all"
                                          title="Delete Entry"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-[var(--bg-card)] border-t border-[var(--border)] flex justify-end gap-4 relative z-10">
                <button 
                  id="school-export-btn"
                  onClick={() => exportToPDF('monthly')}
                  disabled={isExporting}
                  className="px-8 py-3 bg-[var(--emerald-text)] text-white rounded-2xl font-black text-xs hover:bg-[var(--emerald-text)]/90 transition-all shadow-lg shadow-emerald-200 dark:shadow-none uppercase tracking-[0.2em] disabled:opacity-50"
                >
                  {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Export Governance Report'}
                </button>
                <button onClick={() => setSelectedSchool(null)} className="px-8 py-3 bg-[var(--accent)] text-white rounded-2xl font-black text-xs hover:bg-[var(--accent-hover)] transition-all shadow-lg shadow-[var(--accent)]/20 uppercase tracking-[0.2em]">
                  Close Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Export Selector Modal */}
      <AnimatePresence>
        {isExportSelectorOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsExportSelectorOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-[var(--bg-card)] rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-[var(--border)]">
              <div className="p-8 border-b border-[var(--border)] flex justify-between items-center shrink-0 bg-[var(--bg-main)]/50">
                <div>
                  <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">Export Intelligence</h2>
                  <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Generate Strategic Reports</p>
                </div>
                <button onClick={() => setIsExportSelectorOpen(false)} className="p-3 hover:bg-[var(--bg-main)] rounded-2xl transition-all group">
                  <X className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                </button>
              </div>
              <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar">
                <div className="space-y-4">
                  {/* Option 1: Full Chain Overview */}
                  <button 
                    onClick={() => {
                      setIsExportSelectorOpen(false);
                      exportToPDF('monthly');
                    }}
                    className="w-full p-6 rounded-3xl border-2 border-[var(--border)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 transition-all text-left group"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center group-hover:bg-[var(--accent)] group-hover:text-white transition-all shadow-lg shadow-[var(--accent)]/10">
                        <LayoutDashboard className="w-7 h-7" />
                      </div>
                      <div>
                        <p className="font-black text-[var(--text-primary)] text-lg tracking-tight">Full Chain Intelligence</p>
                        <p className="text-xs text-[var(--text-secondary)] font-medium">Comprehensive summary of all schools and pillars.</p>
                      </div>
                    </div>
                  </button>

                  <div className="h-[1px] bg-[var(--border)] my-4" />

                  {/* Option 2: Pillar Specific */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] px-1">Pillar Specific Analysis</label>
                    <select 
                      onChange={(e) => {
                        const pillar = PILLARS.find(p => p.id === e.target.value);
                        if (pillar) {
                          setIsExportSelectorOpen(false);
                          setActiveTab(pillar.id);
                          setTimeout(() => {
                            exportToPDF('monthly');
                          }, 500);
                        }
                      }}
                      className="w-full p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border)] text-sm font-black outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all text-[var(--text-primary)]"
                    >
                      <option value="">Select Governance Pillar...</option>
                      {PILLARS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>

                  {/* Option 3: Single School Profile */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] px-1">Entity Performance Profile</label>
                    <select 
                      onChange={(e) => {
                        const school = SCHOOLS.find(s => s.id === e.target.value);
                        if (school) {
                          setIsExportSelectorOpen(false);
                          setSelectedSchool(school);
                          setTimeout(() => {
                            exportToPDF('monthly');
                          }, 500);
                        }
                      }}
                      className="w-full p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border)] text-sm font-black outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all text-[var(--text-primary)]"
                    >
                      <option value="">Select School Entity...</option>
                      {SCHOOLS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="p-8 bg-[var(--bg-main)]/50 border-t border-[var(--border)] flex justify-end">
                <button 
                  onClick={() => setIsExportSelectorOpen(false)}
                  className="px-8 py-3 bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)] rounded-2xl font-black text-xs hover:bg-[var(--bg-main)] transition-all uppercase tracking-widest shadow-sm"
                >
                  Cancel Export
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Data Entry Modal */}
      <AnimatePresence>
        {isDataEntryOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsDataEntryOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-2xl bg-[var(--bg-card)] rounded-2xl shadow-2xl overflow-hidden border border-[var(--border)]">
              <div className="p-6 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg-main)]/50">
                <h2 className="text-xl font-black text-[var(--text-primary)]">Manual Data Entry</h2>
                <button onClick={() => setIsDataEntryOpen(false)} className="p-2 hover:bg-[var(--bg-main)] rounded-full transition-colors">
                  <X className="w-5 h-5 text-[var(--text-muted)]" />
                </button>
              </div>
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">Select School</label>
                    <select 
                      value={manualSchoolId}
                      onChange={(e) => setManualSchoolId(e.target.value)}
                      className="w-full p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm focus:ring-2 focus:ring-[var(--accent)]/20 outline-none text-[var(--text-primary)]"
                    >
                      {SCHOOLS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">Month</label>
                    <input 
                      type="month" 
                      value={manualMonth}
                      onChange={(e) => setManualMonth(e.target.value)}
                      className="w-full p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm focus:ring-2 focus:ring-[var(--accent)]/20 outline-none text-[var(--text-primary)]" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">KPI</label>
                  <select 
                    value={manualKpiId}
                    onChange={(e) => setManualKpiId(e.target.value)}
                    className="w-full p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm focus:ring-2 focus:ring-[var(--accent)]/20 outline-none text-[var(--text-primary)]"
                  >
                    {KPIS.map(k => <option key={k.id} value={k.id}>{k.name} ({PILLARS.find(p => p.id === k.pillarId)?.name})</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">Actual Value</label>
                  <input 
                    type="number" 
                    placeholder="Enter value..." 
                    value={manualValue}
                    onChange={(e) => setManualValue(e.target.value)}
                    className="w-full p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border)] text-sm focus:ring-2 focus:ring-[var(--accent)]/20 outline-none text-[var(--text-primary)]" 
                  />
                </div>
                <div className="p-4 bg-[var(--accent)]/5 rounded-xl border border-[var(--accent)]/10">
                  <p className="text-xs text-[var(--accent)] font-medium">
                    <AlertTriangle className="w-4 h-4 inline mr-2" />
                    RAG status will be automatically calculated based on the Darshan Academy Governance Framework thresholds.
                  </p>
                </div>
              </div>
              <div className="p-6 bg-[var(--bg-main)]/50 border-t border-[var(--border)] flex justify-end gap-4">
                <button onClick={() => setIsDataEntryOpen(false)} className="px-6 py-2 text-[var(--text-muted)] font-bold text-sm hover:text-[var(--text-primary)] transition-colors">CANCEL</button>
                <button 
                  onClick={handleSaveManualEntry}
                  disabled={isSavingManual || !manualValue}
                  className="px-8 py-2 bg-[var(--accent)] text-white rounded-lg font-bold text-sm hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingManual && <Loader2 className="w-4 h-4 animate-spin" />}
                  SAVE ENTRY
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <BulkUploadModal 
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onUpload={handleBulkUpload}
        error={bulkUploadError}
        isUploading={isUploadingBulk}
      />
    </div>
  );
}

// --- Escalations Page Component ---

function EscalationsPage({ data, darkMode }: { data: KPIDataEntry[], darkMode: boolean }) {
  const [filter, setFilter] = useState('all');
  
  const filteredData = useMemo(() => {
    if (filter === 'all') return data;
    return data.filter(d => d.pillarId === filter);
  }, [data, filter]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[var(--status-red)]/10 flex items-center justify-center text-[var(--status-red)]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-xs font-black text-[var(--status-red)] uppercase tracking-[0.2em]">Governance Oversight</p>
          </div>
          <h2 className="text-4xl font-black text-[var(--text-primary)] tracking-tight">Critical Escalations</h2>
          <p className="text-[var(--text-secondary)] mt-2 max-w-2xl font-medium">All KPIs currently in RED status across the Darshan Academy chain. Immediate corrective action required.</p>
        </div>
        <div className="flex items-center gap-4 bg-[var(--bg-card)] p-2 rounded-2xl border border-[var(--border)] shadow-sm">
          <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest pl-2">Filter by Pillar:</span>
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-[var(--bg-main)] border-none rounded-xl py-2 px-4 text-xs font-black outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all text-[var(--text-primary)]"
          >
            <option value="all">All Pillars</option>
            {PILLARS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-[var(--bg-card)] rounded-3xl shadow-xl border border-[var(--border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-main)]/50 border-b border-[var(--border)]">
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">School Entity</th>
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">Governance Pillar</th>
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">KPI Metric</th>
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] text-center">Current</th>
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] text-center">Target</th>
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] text-center">Variance</th>
                  <th className="px-8 py-6 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] text-right">Protocol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredData.map((alert, idx) => {
                  const school = SCHOOLS.find(s => s.id === alert.schoolId);
                  const kpi = KPIS.find(k => k.id === alert.kpiId);
                  const pillar = PILLARS.find(p => p.id === alert.pillarId);
                  const gap = Math.abs(alert.value - alert.target).toFixed(1);
                  
                  return (
                    <tr key={idx} className="hover:bg-[var(--status-red)]/5 transition-all group">
                      <td className="px-8 py-6">
                        <p className="text-sm font-black text-[var(--text-primary)] group-hover:text-[var(--status-red)] transition-colors">{school?.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-0.5">{school?.location}</p>
                      </td>
                      <td className="px-8 py-6">
                        <span className="text-[10px] font-black px-3 py-1.5 rounded-xl bg-[var(--bg-main)] text-[var(--text-secondary)] uppercase tracking-widest">
                          {pillar?.name}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-black text-[var(--text-primary)]">{kpi?.name}</p>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className="text-sm font-black text-[var(--status-red)] bg-[var(--status-red)]/10 px-3 py-1.5 rounded-xl">{alert.value}{kpi?.unit}</span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className="text-sm font-bold text-[var(--text-muted)]">{alert.target}{kpi?.unit}</span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className="flex items-center justify-center gap-1 text-[var(--status-red)] font-black">
                          <ArrowDown className="w-3 h-3" />
                          <span className="text-xs">-{gap}{kpi?.unit}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button className="px-4 py-2 text-[10px] font-black text-[var(--accent)] bg-[var(--accent)]/10 rounded-xl hover:bg-[var(--accent)]/20 transition-all uppercase tracking-widest">
                          Notify Principal
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-8 py-24 text-center">
                      <div className="w-20 h-20 bg-[var(--status-green)]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-10 h-10 text-[var(--status-green)]" />
                      </div>
                      <p className="text-lg font-black text-[var(--text-primary)]">All Systems Operational</p>
                      <p className="text-sm text-[var(--text-muted)] font-bold uppercase tracking-widest mt-2">No active escalations found for the selected criteria.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// --- Pillar Page Component ---

function PillarPage({ pillar, data, darkMode, selectedMonth, months, kpiData }: { pillar: Pillar, data: KPIDataEntry[], darkMode: boolean, selectedMonth: string, months: string[], kpiData: KPIDataEntry[] }) {
  const pillarKPIs = KPIS.filter(k => k.pillarId === pillar.id);
  
  const pillarHealth = useMemo(() => {
    const pillarData = data.filter(d => d.pillarId === pillar.id);
    if (pillarData.length === 0) return 0;
    return Math.round(pillarData.reduce((acc, curr) => acc + (curr.status === 'green' ? 100 : curr.status === 'amber' ? 70 : 40), 0) / pillarData.length);
  }, [data, pillar.id]);

  const statusColor = pillarHealth >= 85 ? 'var(--emerald-text)' : pillarHealth >= 70 ? 'var(--amber-text)' : 'var(--rose-text)';
  const statusLabel = pillarHealth >= 85 ? 'Optimal' : pillarHealth >= 70 ? 'Attention' : 'Critical';

  const chartData = useMemo(() => {
    return SCHOOLS.map(school => {
      const schoolPillarData = data.filter(d => d.schoolId === school.id && d.pillarId === pillar.id);
      const avgValue = schoolPillarData.reduce((acc, curr) => acc + curr.value, 0) / schoolPillarData.length || 0;
      return {
        name: school.name,
        value: parseFloat(avgValue.toFixed(1))
      };
    }).sort((a, b) => b.value - a.value);
  }, [data, pillar.id]);

  // Dynamic trend data generator based on selected month
  const getTrendData = (kpi: KPI) => {
    const selectedIdx = months.indexOf(selectedMonth);
    const displayMonths = months.slice(Math.max(0, selectedIdx - 2), selectedIdx + 1);
    
    return displayMonths.map(m => {
      const monthData = kpiData.filter(d => d.month === m && d.kpiId === kpi.id);
      const avgValue = monthData.length > 0 
        ? monthData.reduce((acc, curr) => acc + curr.value, 0) / monthData.length 
        : kpi.target * (0.7 + Math.random() * 0.4);
      
      return {
        month: m.split(' ')[0],
        value: parseFloat(avgValue.toFixed(1))
      };
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-10"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center text-[var(--accent)]">
              <Shield className="w-6 h-6" />
            </div>
            <p className="text-xs font-black text-[var(--accent)] uppercase tracking-[0.2em]">Governance Pillar</p>
          </div>
          <h2 className="text-4xl font-black text-[var(--text-primary)] tracking-tight">{pillar.name}</h2>
          <p className="text-[var(--text-secondary)] mt-2 max-w-2xl font-medium">{pillar.description}</p>
        </div>
        <div className="flex items-center gap-6 bg-[var(--bg-card)] p-6 rounded-3xl border border-[var(--border)] shadow-xl">
          <div className="w-16 h-16 relative">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-[var(--bg-main)]" />
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="6" fill="transparent" strokeDasharray={176} strokeDashoffset={176 - (176 * pillarHealth) / 100} style={{ color: statusColor }} className="transition-all duration-1000" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-[var(--text-primary)]">{pillarHealth}%</div>
          </div>
          <div>
            <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">Pillar Health</p>
            <p className="text-lg font-black" style={{ color: statusColor }}>{statusLabel}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Main Chart */}
          <div className="bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)]">
            <div className="mb-8">
              <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Performance by School</h3>
              <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Comparative Analytics</p>
            </div>
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis 
                    dataKey="name" 
                    fontSize={9} 
                    angle={-45} 
                    textAnchor="end" 
                    height={80} 
                    tick={{ fill: 'var(--text-muted)', fontWeight: 800 }} 
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    fontSize={9} 
                    tick={{ fill: 'var(--text-muted)', fontWeight: 800 }} 
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip 
                    cursor={{ fill: 'var(--accent)/5' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', backgroundColor: 'var(--bg-card)' }}
                    itemStyle={{ color: 'var(--accent)', fontWeight: '900', fontSize: '12px' }}
                    labelStyle={{ fontWeight: '900', color: 'var(--text-primary)', marginBottom: '4px' }}
                  />
                  <Bar dataKey="value" fill="var(--accent)" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pillarKPIs.map(kpi => {
              const kpiData = data.filter(d => d.kpiId === kpi.id);
              const avg = kpiData.reduce((acc, curr) => acc + curr.value, 0) / kpiData.length || 0;
              const redCount = kpiData.filter(d => d.status === 'red').length;
              
              return (
                <div key={kpi.id} className="bg-[var(--bg-card)] rounded-3xl p-6 shadow-xl border border-[var(--border)]">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h4 className="font-black text-[var(--text-primary)] text-sm tracking-tight">{kpi.name}</h4>
                      <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Target: {kpi.target}{kpi.unit}</p>
                    </div>
                    <div className={cn(
                      "px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest",
                      redCount > 5 ? "bg-[var(--status-red)]/10 text-[var(--status-red)]" : 
                      redCount > 0 ? "bg-[var(--status-amber)]/10 text-[var(--status-amber)]" : 
                      "bg-[var(--status-green)]/10 text-[var(--status-green)]"
                    )}>
                      {redCount > 0 ? `${redCount} BREACHES` : 'ON TARGET'}
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-2 mb-6">
                    <span className="text-4xl font-black text-[var(--text-primary)] tracking-tighter">{avg.toFixed(1)}{kpi.unit}</span>
                    <span className="text-[10px] text-[var(--text-muted)] font-black uppercase tracking-widest">Chain Avg</span>
                  </div>

                  {/* Trend Line Chart */}
                  <div className="h-20 w-full mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={getTrendData(kpi)}>
                        <Line 
                          type="monotone" 
                          dataKey="value" 
                          stroke="var(--accent)" 
                          strokeWidth={3} 
                          dot={false}
                          activeDot={{ r: 6, fill: 'var(--accent)', strokeWidth: 0 }} 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="h-2 w-full bg-[var(--bg-main)] rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (avg / kpi.target) * 100)}%` }}
                      className={cn(
                        "h-full transition-all duration-1000",
                        redCount > 5 ? "bg-[var(--status-red)]" : redCount > 0 ? "bg-[var(--status-amber)]" : "bg-[var(--status-green)]"
                      )} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-8">
          {/* Heatmap Table */}
          <Card className="bg-[var(--bg-card)] rounded-3xl p-8 shadow-xl border border-[var(--border)]">
            <div className="mb-8">
              <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">School Breakdown</h3>
              <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1">Entity Performance</p>
            </div>
            <div className="space-y-4">
              {SCHOOLS.slice(0, 10).map(school => {
                const schoolData = data.filter(d => d.schoolId === school.id);
                const redCount = schoolData.filter(d => d.status === 'red').length;
                return (
                  <div key={school.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-main)] border border-[var(--border)]">
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">{school.name}</p>
                      <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase">{school.location}</p>
                    </div>
                    <div className="flex gap-1">
                      {pillarKPIs.map(kpi => {
                        const d = schoolData.find(sd => sd.kpiId === kpi.id);
                        return (
                          <div 
                            key={kpi.id} 
                            className={cn(
                              "w-2 h-2 rounded-full",
                              d?.status === 'green' ? "bg-[var(--status-green)]" : 
                              d?.status === 'amber' ? "bg-[var(--status-amber)]" : 
                              d?.status === 'red' ? "bg-[var(--status-red)]" : 
                              "bg-[var(--bg-main)]"
                            )}
                            title={kpi.name}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              <button className="w-full py-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)]/10 rounded-lg transition-colors">
                VIEW FULL BREAKDOWN
              </button>
            </div>
          </Card>

          {/* Insights Card */}
          <Card className="p-6 bg-[var(--accent)] text-white shadow-xl border-none">
            <h3 className="font-black text-sm mb-4 flex items-center gap-2 uppercase tracking-widest">
              <TrendingUp className="w-4 h-4" />
              Pillar Insights
            </h3>
            <ul className="space-y-4">
              <li className="flex gap-3">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold flex-shrink-0">1</div>
                <p className="text-xs leading-relaxed">Overall performance in {pillar.name} has improved by 4.2% compared to last quarter.</p>
              </li>
              <li className="flex gap-3">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold flex-shrink-0">2</div>
                <p className="text-xs leading-relaxed">{SCHOOLS[0].name} and {SCHOOLS[1].name} are leading the chain in this pillar.</p>
              </li>
              <li className="flex gap-3">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold flex-shrink-0">3</div>
                <p className="text-xs leading-relaxed">Attention required for {KPIS.find(k => k.pillarId === pillar.id)?.name} in Northern region schools.</p>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
