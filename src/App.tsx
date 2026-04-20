/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserSquare2, 
  GraduationCap, 
  Database, 
  FileText, 
  Search, 
  Download, 
  Bell, 
  ChevronRight, 
  Menu,
  MoreVertical,
  CircleUser,
  LayoutDashboard,
  FileSpreadsheet,
  UserPlus,
  RefreshCcw,
  LogOut,
  Clock,
  Heart,
  UserMinus,
  Mail,
  TrendingUp,
  FolderOpen,
  ClipboardCheck,
  MapPin,
  ClipboardList,
  Eye,
  Archive,
  CheckCircle2,
  X,
  ShieldCheck,
  Calendar,
  Building2,
  Stamp,
  Upload,
  AlertCircle,
  Loader2,
  AlertTriangle,
  Pencil,
  Trash2,
  ArrowUpDown,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import { 
  signInWithGoogle, 
  signOutUser, 
  getTeachers, 
  getStaff,
  addTeacherToCloud, 
  addStaffToCloud,
  deleteTeacherFromCloud,
  deleteStaffFromCloud,
  updateTeacherInCloud,
  updateStaffInCloud,
  getSchedules,
  addScheduleToCloud,
  deleteScheduleFromCloud,
  auth
} from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

// --- Types ---
interface Teacher {
  id: string;
  nik: string;
  nip: string;
  nama: string;
  tipePegawai: string;
  bebanMengajar: number;
}

interface Staff {
  id: string;
  nik: string;
  nip: string;
  nama: string;
  jabatan: string;
  statusKepegawaian: string;
}

interface Schedule {
  id: string;
  teacherId: string;
  teacherName: string;
  classId: string;
  day: string; // 'Senin', 'Selasa', etc.
  period: number; // 1, 2, 3, etc.
  subject: string;
  startTime: string;
  endTime: string;
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  subValue?: string;
  key?: React.Key;
}

interface NavItemProps {
  icon: React.ElementType;
  label: string;
  active?: boolean;
  onClick: () => void;
  badge?: string;
}

// --- Components ---

const NavItem = ({ icon: Icon, label, active, onClick, badge }: NavItemProps) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all duration-200 group ${
      active 
        ? 'bg-accent/10 text-accent' 
        : 'text-text-dim hover:bg-white/5 hover:text-text-main'
    }`}
  >
    <div className="flex items-center gap-3">
      <Icon size={18} className={active ? 'text-accent' : 'text-text-dim group-hover:text-text-main'} />
      <span className="text-sm font-medium">{label}</span>
    </div>
    {badge && (
      <span className="bg-accent/20 text-accent text-[10px] px-2 py-0.5 rounded-full font-bold">
        {badge}
      </span>
    )}
    {!badge && active && <ChevronRight size={14} className="text-accent/50" />}
  </button>
);

// --- Components ---
const SortHeader = ({ label, sortKey, currentSort, onSort, align = 'center' }: { 
  label: string; 
  sortKey: string; 
  currentSort: { key: any; direction: 'asc' | 'desc' }; 
  onSort: (key: any) => void;
  align?: 'left' | 'center' | 'right';
}) => {
  const isActive = currentSort.key === sortKey;
  return (
    <th 
      className={`px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5 cursor-pointer hover:text-white transition-colors ${align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'}`}
      onClick={() => onSort(sortKey)}
    >
      <div className={`flex items-center gap-1 ${align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'}`}>
        {label}
        {isActive ? (
          currentSort.direction === 'asc' ? <ChevronUp size={10} className="text-accent" /> : <ChevronDown size={10} className="text-accent" />
        ) : (
          <ArrowUpDown size={10} className="opacity-30" />
        )}
      </div>
    </th>
  );
};

const StatCard = ({ label, value, icon: Icon, color, subValue }: StatCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="sleek-card p-6 flex flex-col justify-between"
  >
    <div className="flex justify-between items-start">
      <div className="space-y-1">
        <h3 className="text-4xl font-bold font-sans tracking-tight text-text-main">{value}</h3>
        <p className="text-sm text-text-dim font-medium">{label}</p>
      </div>
      <div className={`p-3 rounded-xl bg-white/5 ${
        color === 'blue' ? 'text-blue-400' : 
        color === 'teal' ? 'text-teal-400' : 
        color === 'orange' ? 'text-orange-400' : 
        color === 'red' ? 'text-red-400' :
        color === 'sky' ? 'text-sky-400' :
        'text-accent'
      }`}>
        <Icon size={24} />
      </div>
    </div>
    {subValue && (
      <div className="mt-4 pt-4 border-t border-white/5">
        <p className="text-[10px] text-text-dim font-bold uppercase tracking-widest">{subValue}</p>
      </div>
    )}
  </motion.div>
);

const SchedulingView = ({ teachers, schedules, onAdd, onDelete, filterTeacher, setFilterTeacher, initialTab = 'Umum' }: { 
  teachers: Teacher[], 
  schedules: Schedule[], 
  onAdd: (s: any) => Promise<any>, 
  onDelete: (id: string) => Promise<any>,
  filterTeacher: Teacher | null,
  setFilterTeacher: (t: Teacher | null) => void,
  initialTab?: 'Umum' | 'Guru' | 'Kelas' | 'Beban'
}) => {
  const [schedTab, setSchedTab] = useState<'Umum' | 'Guru' | 'Kelas' | 'Beban'>(initialTab);

  useEffect(() => {
    setSchedTab(initialTab);
  }, [initialTab]);

  const [isAdding, setIsAdding] = useState(false);
  const [newSched, setNewSched] = useState({
    teacherId: '',
    classId: '',
    day: 'Senin',
    period: 1,
    subject: '',
    startTime: '07:30',
    endTime: '08:15'
  });

  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const periods = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const classes = ['X-A', 'X-B', 'XI-A', 'XI-B', 'XII-A', 'XII-B'];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = teachers.find(t => t.id === newSched.teacherId);
    
    // Conflict detection
    const hasConflict = schedules.find(s => 
      s.day === newSched.day && 
      s.period === newSched.period && 
      (s.teacherId === newSched.teacherId || s.classId === newSched.classId)
    );

    if (hasConflict) {
      alert(`BENTROK JADWAL! ${hasConflict.teacherId === newSched.teacherId ? 'Guru' : 'Kelas'} sudah memiliki jadwal pada Hari ${newSched.day} Jam ke-${newSched.period}`);
      return;
    }

    try {
      await onAdd({
        ...newSched,
        teacherName: teacher?.nama || 'Unknown'
      });
      setIsAdding(false);
      setNewSched({ ...newSched, subject: '', teacherId: '', classId: '' });
    } catch (error) {
      console.error(error);
      alert("Gagal menyimpan jadwal.");
    }
  };

  const calculateHours = (tid: string) => {
    return schedules.filter(s => s.teacherId === tid).length;
  };

  const exportToPDF = (type: 'Umum' | 'Kelas', identifier?: string) => {
    const doc = new jsPDF('landscape');
    const title = type === 'Umum' ? 'JADWAL UMUM SEKOLAH' : `JADWAL KELAS ${identifier}`;
    
    doc.setFontSize(18);
    doc.text('SMKN 1 GUNUNGGURUH', 14, 15);
    doc.setFontSize(12);
    doc.text(title, 14, 22);
    doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')}`, 14, 28);

    if (type === 'Umum') {
      const body = periods.map(p => {
        const row: any[] = [`Jam ${p}`];
        days.forEach(d => {
          const items = schedules.filter(s => s.day === d && s.period === p);
          row.push(items.map(i => `${i.subject}\n(${i.classId})`).join('\n\n'));
        });
        return row;
      });

      autoTable(doc, {
        startY: 35,
        head: [['Jam', ...days]],
        body: body,
        theme: 'grid',
        headStyles: { fillColor: [45, 212, 191], textColor: 255 },
        styles: { fontSize: 8, cellPadding: 2 },
      });
    } else if (type === 'Kelas' && identifier) {
      const classScheds = schedules.filter(s => s.classId === identifier);
      const body = periods.map(p => {
        const row: any[] = [`Jam ${p}`];
        days.forEach(d => {
          const item = classScheds.find(s => s.day === d && s.period === p);
          row.push(item ? `${item.subject}\n${item.teacherName}` : '-');
        });
        return row;
      });

      autoTable(doc, {
        startY: 35,
        head: [['Jam', ...days]],
        body: body,
        theme: 'grid',
        headStyles: { fillColor: [45, 212, 191], textColor: 255 },
        styles: { fontSize: 9, cellPadding: 3 },
      });
    }

    doc.save(`${title.replace(/ /g, '_')}.pdf`);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-white/5 pb-6">
        <div className="flex items-center gap-4">
          {['Umum', 'Guru', 'Kelas', 'Beban'].map((t) => (
            <button 
              key={t}
              onClick={() => setSchedTab(t as any)}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${
                schedTab === t ? 'bg-accent text-white shadow-lg shadow-accent/20' : 'text-text-dim hover:bg-white/5'
              }`}
            >
              JADWAL {t.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => exportToPDF(schedTab === 'Kelas' ? 'Kelas' : 'Umum')}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-text-dim px-5 py-2.5 rounded-xl text-xs font-bold transition-all border border-white/10"
          >
            <Download size={16} />
            CETAK PDF
          </button>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-accent px-5 py-2.5 rounded-xl text-xs font-bold transition-all border border-accent/20"
          >
            <Calendar size={16} />
            BUAT JADWAL BARU
          </button>
        </div>
      </div>

      {schedTab === 'Umum' && (
        <div className="grid grid-cols-7 gap-4">
          <div className="col-span-1 space-y-4">
            <div className="h-14 flex items-center justify-center font-bold text-[10px] text-text-dim uppercase tracking-widest bg-white/5 rounded-xl">Waktu / Hari</div>
            {periods.map(p => (
              <div key={p} className="h-20 flex flex-col items-center justify-center bg-bg-surface border border-white/5 rounded-xl">
                <span className="text-xs font-bold text-text-main">Jam {p}</span>
                <span className="text-[10px] text-text-dim font-mono">07:{30 + (p-1)*45}</span>
              </div>
            ))}
          </div>
          {days.map(d => (
            <div key={d} className="col-span-1 space-y-4">
              <div className="h-14 flex items-center justify-center font-bold text-xs text-text-main uppercase bg-accent/10 text-accent rounded-xl border border-accent/20">{d}</div>
              {periods.map(p => {
                const item = schedules.filter(s => s.day === d && s.period === p);
                return (
                  <div key={p} className="h-20 p-2 bg-bg-surface border border-white/5 rounded-xl overflow-y-auto space-y-1">
                    {item.length === 0 ? (
                      <div className="h-full flex items-center justify-center opacity-10"><Database size={12} /></div>
                    ) : (
                      item.map(i => (
                        <div key={i.id} className="text-[8px] bg-accent/10 border border-accent/20 rounded p-1 text-accent font-bold truncate group relative">
                          <p className="truncate">{i.subject}</p>
                          <p className="opacity-50 truncate">{i.classId}</p>
                          <button onClick={() => onDelete(i.id)} className="absolute top-0 right-0 p-0.5 text-red-500 opacity-0 group-hover:opacity-100 bg-bg-surface rounded shadow-sm transition-opacity">
                            <X size={8} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {schedTab === 'Beban' && (
        <div className="sleek-card overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5">
                <th className="px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5">Nama Guru</th>
                <th className="px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5 text-center">Total Tatap Muka</th>
                <th className="px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5 text-center">Status Beban Kerja</th>
                <th className="px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5 text-center">Kesehatan Kerja</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map(t => {
                const hours = calculateHours(t.id);
                const isUnder = hours < 24;
                const isOver = hours > 40;
                return (
                  <tr key={t.id} className="hover:bg-white/5 border-b border-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-text-main uppercase">{t.nama}</p>
                      <p className="text-[10px] text-text-dim uppercase tracking-widest">{t.tipePegawai}</p>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-lg font-mono font-bold text-text-main">{hours}</span>
                      <span className="text-xs text-text-dim ml-1">Jam</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {isUnder ? (
                        <div className="flex items-center justify-center gap-2 text-red-400">
                          <AlertTriangle size={14} />
                          <span className="text-[10px] font-bold uppercase">Kurang (Min 24h)</span>
                        </div>
                      ) : isOver ? (
                        <div className="flex items-center justify-center gap-2 text-orange-400">
                          <AlertTriangle size={14} />
                          <span className="text-[10px] font-bold uppercase">Berlebih (Max 40h)</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 text-green-400">
                          <CheckCircle2 size={14} />
                          <span className="text-[10px] font-bold uppercase">Sesuai Standar</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${isUnder ? 'bg-red-500' : isOver ? 'bg-orange-500' : 'bg-accent'}`}
                          style={{ width: `${Math.min((hours / 40) * 100, 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {schedTab === 'Guru' && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 mb-6">
            <label className="text-xs font-bold text-text-dim uppercase tracking-widest whitespace-nowrap">PILIH GURU:</label>
            <select 
              className="bg-bg-surface border border-white/10 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-accent/20"
              value={filterTeacher?.id || ''}
              onChange={(e) => setFilterTeacher(teachers.find(t => t.id === e.target.value) || null)}
            >
              <option value="">-- Semua Guru --</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.nama}</option>)}
            </select>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachers.filter(t => !filterTeacher || t.id === filterTeacher.id).map(teacher => {
              const teacherScheds = schedules.filter(s => s.teacherId === teacher.id);
              return (
                <div key={teacher.id} className="sleek-card p-6 border border-white/5 hover:border-accent/20 transition-all bg-white/5">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-text-main uppercase">{teacher.nama}</h4>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${calculateHours(teacher.id) >= 24 ? 'bg-green-400/10 text-green-400' : 'bg-red-400/10 text-red-400'}`}>
                      {calculateHours(teacher.id)} JAM
                    </span>
                  </div>
                  <div className="space-y-2">
                    {days.map(d => {
                      const dayScheds = teacherScheds.filter(s => s.day === d).sort((a,b) => a.period - b.period);
                      if (dayScheds.length === 0) return null;
                      return (
                        <div key={d} className="space-y-1">
                          <p className="text-[10px] font-bold text-accent uppercase tracking-widest">{d}</p>
                          {dayScheds.map(s => (
                            <div key={s.id} className="flex items-center justify-between p-2 bg-bg-deep rounded-lg border border-white/5">
                              <span className="text-[10px] text-text-main">{s.subject} ({s.classId})</span>
                              <span className="text-[10px] text-text-dim font-mono">Jam {s.period}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {schedTab === 'Kelas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map(cls => {
            const classScheds = schedules.filter(s => s.classId === cls);
            return (
              <div key={cls} className="sleek-card p-6 border border-white/5 hover:border-accent/20 transition-all bg-white/5">
                <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-2">
                  <h4 className="text-sm font-bold text-text-main uppercase">KELAS {cls}</h4>
                  <button 
                    onClick={() => exportToPDF('Kelas', cls)}
                    className="p-1.5 text-text-dim hover:text-accent transition-colors"
                    title="Cetak Jadwal Kelas"
                  >
                    <Download size={14} />
                  </button>
                </div>
                <div className="space-y-4">
                  {days.map(d => {
                    const dayScheds = classScheds.filter(s => s.day === d).sort((a,b) => a.period - b.period);
                    if (dayScheds.length === 0) return null;
                    return (
                      <div key={d} className="space-y-2">
                        <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest">{d}</p>
                        {dayScheds.map(s => (
                          <div key={s.id} className="flex items-center justify-between p-2 bg-bg-deep rounded-lg border border-white/5">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-text-main">{s.subject}</span>
                              <span className="text-[8px] text-text-dim uppercase">{s.teacherName}</span>
                            </div>
                            <span className="text-[10px] text-text-dim font-mono">Jam {s.period}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Add Schedule */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAdding(false)} className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-lg bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-accent/20 rounded-xl text-accent"><Calendar size={20} /></div>
                  <h3 className="text-lg font-bold">BUAT JADWAL MENGAJAR</h3>
                </div>
                <button onClick={() => setIsAdding(false)} className="text-text-dim hover:text-white"><X size={20} /></button>
              </div>
              <form onSubmit={handleAdd} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Pilih Guru</label>
                  <select required value={newSched.teacherId} onChange={e => setNewSched({...newSched, teacherId: e.target.value})} className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none">
                    <option value="">-- Pilih Guru --</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.nama}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Hari</label>
                    <select value={newSched.day} onChange={e => setNewSched({...newSched, day: e.target.value})} className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none">
                      {days.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Jam Ke-</label>
                    <select value={newSched.period} onChange={e => setNewSched({...newSched, period: parseInt(e.target.value)})} className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none">
                      {periods.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Kelas</label>
                    <select value={newSched.classId} onChange={e => setNewSched({...newSched, classId: e.target.value})} className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none">
                      <option value="">-- Pilih Kelas --</option>
                      {classes.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Mata Pelajaran</label>
                    <input required type="text" value={newSched.subject} onChange={e => setNewSched({...newSched, subject: e.target.value})} className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" placeholder="Contoh: Matematika" />
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsAdding(false)} className="flex-1 px-6 py-3 rounded-xl border border-white/10 text-text-dim font-bold text-xs">BATAL</button>
                  <button type="submit" className="flex-1 px-6 py-3 bg-accent text-white rounded-xl font-bold text-xs shadow-lg shadow-accent/20">SIMPAN JADWAL</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('Guru');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  
  // Teacher State
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Staff State
  const [staff, setStaff] = useState<Staff[]>([]);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isStaffEditModalOpen, setIsStaffEditModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  
  // UI Features State
  const [isRelocationModalOpen, setIsRelocationModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [filterTeacher, setFilterTeacher] = useState<Teacher | null>(null);
  const [schedInitialTab, setSchedInitialTab] = useState<'Umum' | 'Guru' | 'Kelas' | 'Beban'>('Umum');
  const [searchQuery, setSearchQuery] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [selectedRelocationTeacher, setSelectedRelocationTeacher] = useState<Teacher | null>(null);
  const [relocationFormData, setRelocationFormData] = useState({
    sekolahTujuan: '',
    alasan: 'Kebutuhan Formasi',
    tanggalEfektif: ''
  });
  const [showRelocationSuccess, setShowRelocationSuccess] = useState(false);
  const [teacherSort, setTeacherSort] = useState<{ key: keyof Teacher; direction: 'asc' | 'desc' }>({ key: 'nama', direction: 'asc' });
  const [staffSort, setStaffSort] = useState<{ key: keyof Staff; direction: 'asc' | 'desc' }>({ key: 'nama', direction: 'asc' });
  
  const handleSortTeacher = (key: keyof Teacher) => {
    setTeacherSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSortStaff = (key: keyof Staff) => {
    setStaffSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const sortedTeachers = [...teachers]
    .filter(t => 
      t.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.nip.includes(searchQuery) || 
      t.nik.includes(searchQuery)
    )
    .sort((a, b) => {
      const valA = a[teacherSort.key];
      const valB = b[teacherSort.key];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return teacherSort.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      if (typeof valA === 'number' && typeof valB === 'number') {
        return teacherSort.direction === 'asc' ? valA - valB : valB - valA;
      }
      return 0;
    });

  const sortedStaff = [...staff]
    .filter(s => 
      s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.nip.includes(searchQuery) || 
      s.nik.includes(searchQuery)
    )
    .sort((a, b) => {
      const valA = a[staffSort.key];
      const valB = b[staffSort.key];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return staffSort.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      if (typeof valA === 'number' && typeof valB === 'number') {
        return staffSort.direction === 'asc' ? valA - valB : valB - valA;
      }
      return 0;
    });

  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [newTeacher, setNewTeacher] = useState<Omit<Teacher, 'id'>>({
    nik: '',
    nip: '',
    nama: '',
    tipePegawai: 'PNS',
    bebanMengajar: 0
  });

  const [newStaff, setNewStaff] = useState<Omit<Staff, 'id'>>({
    nik: '',
    nip: '',
    nama: '',
    jabatan: 'TAS',
    statusKepegawaian: 'Honorer'
  });

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthChecking(false);
    });

    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    
    return () => {
      unsubAuth();
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (user) {
      const unsubTeachers = getTeachers((data) => {
        setTeachers(data as Teacher[]);
      });
      const unsubStaff = getStaff((data) => {
        setStaff(data as Staff[]);
      });
      const unsubSchedules = getSchedules((data) => {
        setSchedules(data as Schedule[]);
      });
      return () => {
        unsubTeachers();
        unsubStaff();
        unsubSchedules();
      };
    } else {
      setTeachers([]);
      setStaff([]);
      setSchedules([]);
    }
  }, [user]);

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Anda harus login terlebih dahulu");
      return;
    }
    
    try {
      await addTeacherToCloud(newTeacher);
      setIsModalOpen(false);
      setNewTeacher({
        nik: '',
        nip: '',
        nama: '',
        tipePegawai: 'PNS',
        bebanMengajar: 0
      });
    } catch (error) {
      console.error("Error adding teacher:", error);
      alert("Gagal menambah data. Pastikan Anda memiliki izin.");
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Anda harus login terlebih dahulu");
      return;
    }
    
    try {
      await addStaffToCloud(newStaff);
      setIsStaffModalOpen(false);
      setNewStaff({
        nik: '',
        nip: '',
        nama: '',
        jabatan: 'TAS',
        statusKepegawaian: 'Honorer'
      });
    } catch (error) {
      console.error("Error adding staff:", error);
      alert("Gagal menambah data.");
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus data guru ini?')) {
      try {
        await deleteTeacherFromCloud(id);
      } catch (error) {
        console.error("Error deleting teacher:", error);
        alert("Gagal menghapus data.");
      }
    }
  };

  const handleDeleteStaff = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus data tenaga kependidikan ini?')) {
      try {
        await deleteStaffFromCloud(id);
      } catch (error) {
        console.error("Error deleting staff:", error);
        alert("Gagal menghapus data.");
      }
    }
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingTeacher) return;
    
    try {
      await updateTeacherInCloud(editingTeacher.id, editingTeacher);
      setIsEditModalOpen(false);
      setEditingTeacher(null);
    } catch (error) {
      console.error("Error updating teacher:", error);
      alert("Gagal memperbarui data.");
    }
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingStaff) return;
    
    try {
      await updateStaffInCloud(editingStaff.id, editingStaff);
      setIsStaffEditModalOpen(false);
      setEditingStaff(null);
    } catch (error) {
      console.error("Error updating staff:", error);
      alert("Gagal memperbarui data.");
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Failed to sign in:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  const downloadTemplate = () => {
    // Standard Headers mapping required by user
    const headers = ["NO.", "NIK", "NIP", "NAMA", "TIPE PEGAWAI", "BEBAN MENGAJAR", "AKSI"];
    
    // Example rows
    // Using ' prefix for NIK/NIP to prevent Excel from automatically converting to scientific notation
    const rows = [
      ["1", "'3201234567890001", "'198505202010011002", "Drs. Ahmad Subarjo", "PNS", "24", ""],
      ["2", "'3201234567890002", "-", "Siti Aminah, S.Pd.", "Non-ASN", "18", ""]
    ];

    // Added BOM (\uFEFF) to ensure Excel opens CSV with UTF-8 encoding properly
    const csvContent = "\uFEFF" + [
      headers.join(","),
      ...rows.map(e => e.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "TEMPLATE_DATA_GURU_SMK.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const handleImportData = async () => {
    if (!uploadFile || !user) return;
    
    setIsImporting(true);
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        // Split by lines and remove empty ones
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
        
        if (lines.length <= 1) {
          alert("File kosong atau hanya berisi header.");
          return;
        }

        // Skip header
        const dataLines = lines.slice(1);
        let successCount = 0;

        for (const line of dataLines) {
          // Robust Delimiter Detection (Comma or Semicolon)
          const commaCount = (line.match(/,/g) || []).length;
          const semiCount = (line.match(/;/g) || []).length;
          const delimiter = semiCount > commaCount ? ';' : ',';

          // Robust CSV Parser that handles quoted values
          const regex = new RegExp(`(?:${delimiter}|\\n|^)(?:"([^"]*(?:""[^"]*)*)"|([^${delimiter}\\n]*))`, 'g');
          const cols: string[] = [];
          
          let matches;
          while ((matches = regex.exec(line)) !== null) {
            let m = matches[1] || matches[2] || "";
            m = m.replace(/""/g, '"').trim().replace(/^'/, "");
            cols.push(m);
          }

          // If the regex missed something or indices are shifted
          // We target the standard mapping: NO(0), NIK(1), NIP(2), NAMA(3), TIPE(4), BEBAN(5)
          if (cols.length >= 6) {
            const rawNik = cols[1];
            const rawNip = cols[2];
            const nama = cols[3];
            const tipe = cols[4];
            const beban = parseInt(cols[5]) || 0;

            if (nama && tipe) {
              await addTeacherToCloud({
                nik: rawNik,
                nip: (rawNip === "-" || rawNip === "NIP: -") ? "" : rawNip,
                nama: nama,
                tipePegawai: tipe,
                bebanMengajar: beban
              });
              successCount++;
            }
          }
        }

        if (successCount > 0) {
          alert(`Berhasil mengimport ${successCount} data guru.`);
          setIsUploadModalOpen(false);
          setUploadFile(null);
        } else {
          alert("Tidak ada data valid yang ditemukan. Pastikan format kolom sesuai template.");
        }
      } catch (error) {
        console.error("Import error:", error);
        alert("Terjadi kesalahan saat mengimport data. Mohon gunakan template yang disediakan.");
      } finally {
        setIsImporting(false);
      }
    };

    reader.readAsText(uploadFile);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short'
    });
  };

  return (
    <div className="flex min-h-screen bg-bg-deep text-text-main font-sans">
      {/* Sidebar */}
      <aside className="w-72 bg-bg-sidebar border-r border-border-sleek hidden lg:flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-3 px-2 mb-8">
            <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center text-white shadow-lg shadow-accent/20">
              <Database size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight leading-none text-text-main uppercase">DIBA GTK</h1>
              <p className="text-[10px] text-text-dim font-bold uppercase tracking-widest mt-1">SMKN 1 Gunungguruh</p>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <p className="px-4 text-[11px] font-bold text-text-dim/50 uppercase tracking-[0.2em] mb-4">Master</p>
              <nav className="space-y-1">
                <NavItem icon={Users} label="GURU" active={activeTab === 'Guru'} onClick={() => setActiveTab('Guru')} />
                <NavItem icon={Users} label="TENAGA KEPENDIDIKAN" active={activeTab === 'Tenaga'} onClick={() => setActiveTab('Tenaga')} />
                <NavItem icon={Calendar} label="PENJADWALAN SEKOLAH" active={activeTab === 'Jadwal'} onClick={() => setActiveTab('Jadwal')} />
                <NavItem icon={ClipboardCheck} label="TUGAS KEPEGAWAIAN" active={activeTab === 'Tugas'} onClick={() => setActiveTab('Tugas')} />
              </nav>
            </div>

            <div>
              <p className="px-4 text-[11px] font-bold text-text-dim/50 uppercase tracking-[0.2em] mb-4">Layanan Administrasi</p>
              <nav className="space-y-1">
                <NavItem icon={Database} label="DATA STATISTIK ORGANISASI" onClick={() => {}} />
                <NavItem icon={RefreshCcw} label="RELOKASI PPPK" onClick={() => {}} />
                <NavItem icon={UserSquare2} label="MUTASI GURU PNS" onClick={() => {}} />
                <NavItem icon={FileText} label="PENGAJUAN NUPTK" onClick={() => {}} />
              </nav>
            </div>

            <div>
              <p className="px-4 text-[11px] font-bold text-text-dim/50 uppercase tracking-[0.2em] mb-4">Aneka Tunjangan</p>
              <nav className="space-y-1">
                <NavItem icon={GraduationCap} label="SIM TUNJANGAN PROFESI" onClick={() => {}} />
                <NavItem icon={Database} label="TAMBAHAN PENGHASILAN" onClick={() => {}} />
              </nav>
            </div>
          </div>
        </div>

        <div className="mt-auto p-6 border-t border-white/5">
          {user ? (
            <button 
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 w-full text-left text-text-dim hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium">Logout</p>
                <p className="text-[10px] truncate opacity-50">{user.email}</p>
              </div>
            </button>
          ) : (
            <button 
              onClick={handleLogin}
              className="flex items-center gap-3 px-4 py-3 w-full text-left text-accent bg-accent/10 hover:bg-accent/20 rounded-lg transition-colors"
            >
              <CircleUser size={18} />
              <span className="text-sm font-bold uppercase tracking-widest">Login Operator</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-bg-deep/80 backdrop-blur-md border-b border-border-sleek flex items-center justify-between px-8 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 text-text-dim">
              <Menu size={20} />
            </button>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-text-dim uppercase tracking-wider">{formatTime(currentTime)}</span>
              <div className="flex items-center gap-1 mt-0.5">
                <MapPin size={12} className="text-accent" />
                <span className="text-[10px] font-medium text-text-dim/80">Kabupaten Sukabumi</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative">
              <button className="p-2 text-text-dim hover:text-text-main transition-colors">
                <Bell size={20} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full border-2 border-bg-deep"></span>
              </button>
            </div>
            
            <div className="h-6 w-px bg-white/10"></div>

            <div className="flex items-center gap-3 group cursor-pointer" onClick={user ? undefined : handleLogin}>
              <div className="text-right">
                <p className="text-xs font-bold text-text-main group-hover:text-accent transition-colors uppercase tracking-tight">
                  {user ? user.displayName?.toUpperCase() : 'TAMU / GUEST'}
                </p>
                <p className="text-[10px] text-text-dim font-medium uppercase tracking-tighter">
                  {user ? 'OPERATOR TERVERIFIKASI' : 'SILAHKAN LOGIN'}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-text-dim group-hover:border-accent/30 group-hover:bg-accent/10 group-hover:text-accent transition-all overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <CircleUser size={20} />
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Area */}
        <div className="p-8 space-y-8 overflow-y-auto">
          {/* Modal Add Teacher */}
          <AnimatePresence>
            {isModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsModalOpen(false)}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-lg bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/20 rounded-xl text-accent">
                        <UserPlus size={20} />
                      </div>
                      <h3 className="text-lg font-bold tracking-tight">TAMBAH DATA GURU</h3>
                    </div>
                    <button 
                      onClick={() => setIsModalOpen(false)}
                      className="text-text-dim hover:text-text-main transition-colors"
                    >
                      <LogOut size={20} />
                    </button>
                  </div>
                  
                  <form onSubmit={handleAddTeacher} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIK</label>
                        <input
                          required
                          type="text"
                          value={newTeacher.nik}
                          onChange={e => setNewTeacher({...newTeacher, nik: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                          placeholder="Masukkan NIK"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIP</label>
                        <input
                          required
                          type="text"
                          value={newTeacher.nip}
                          onChange={e => setNewTeacher({...newTeacher, nip: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                          placeholder="Masukkan NIP"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Nama Lengkap</label>
                      <input
                        required
                        type="text"
                        value={newTeacher.nama}
                        onChange={e => setNewTeacher({...newTeacher, nama: e.target.value})}
                        className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        placeholder="Nama Lengkap dengan Gelar"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Tipe Pegawai</label>
                        <select
                          value={newTeacher.tipePegawai}
                          onChange={e => setNewTeacher({...newTeacher, tipePegawai: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                        >
                          <option value="PNS">PNS</option>
                          <option value="PNS DPK">PNS DPK</option>
                          <option value="PPPK">PPPK</option>
                          <option value="PPPK PW">PPPK PW</option>
                          <option value="PNS Non-Disdik">PNS Non-Disdik</option>
                          <option value="Non-ASN">Non-ASN</option>
                          <option value="Guru Non-Dapodik">Guru Non-Dapodik</option>
                          <option value="Guru Tidak Aktif">Guru Tidak Aktif</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Beban Mengajar (Jam)</label>
                        <input
                          required
                          type="number"
                          value={newTeacher.bebanMengajar}
                          onChange={e => setNewTeacher({...newTeacher, bebanMengajar: parseInt(e.target.value) || 0})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="flex-1 px-6 py-3 rounded-xl border border-white/10 text-text-dim font-bold text-xs hover:bg-white/5 transition-all"
                      >
                        BATAL
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-6 py-3 bg-accent hover:bg-accent/90 text-white rounded-xl font-bold text-xs shadow-lg shadow-accent/20 transition-all active:scale-95"
                      >
                        SIMPAN DATA
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}

            {isStaffModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsStaffModalOpen(false)}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-lg bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/20 rounded-xl text-accent">
                        <UserPlus size={20} />
                      </div>
                      <h3 className="text-lg font-bold tracking-tight">TAMBAH DATA TENDIK</h3>
                    </div>
                    <button 
                      onClick={() => setIsStaffModalOpen(false)}
                      className="text-text-dim hover:text-text-main transition-colors"
                    >
                      <LogOut size={20} />
                    </button>
                  </div>
                  
                  <form onSubmit={handleAddStaff} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIK</label>
                        <input
                          required
                          type="text"
                          value={newStaff.nik}
                          onChange={e => setNewStaff({...newStaff, nik: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                          placeholder="NIK"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIP</label>
                        <input
                          type="text"
                          value={newStaff.nip}
                          onChange={e => setNewStaff({...newStaff, nip: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                          placeholder="NIP (Jika Ada)"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Nama Lengkap</label>
                      <input
                        required
                        type="text"
                        value={newStaff.nama}
                        onChange={e => setNewStaff({...newStaff, nama: e.target.value})}
                        className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        placeholder="Nama Lengkap dengan Gelar"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Jabatan</label>
                        <select
                          value={newStaff.jabatan}
                          onChange={e => setNewStaff({...newStaff, jabatan: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                        >
                          <option value="TAS">TAS (Administrasi)</option>
                          <option value="Laboran">Laboran</option>
                          <option value="Pustakawan">Pustakawan</option>
                          <option value="Penjaga">Penjaga Sekolah</option>
                          <option value="Kebersihan">Petugas Kebersihan</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Status Kepegawaian</label>
                        <select
                          value={newStaff.statusKepegawaian}
                          onChange={e => setNewStaff({...newStaff, statusKepegawaian: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                        >
                          <option value="Honorer">Honorer</option>
                          <option value="PNS">PNS</option>
                          <option value="PPPK">PPPK</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setIsStaffModalOpen(false)}
                        className="flex-1 px-6 py-3 rounded-xl border border-white/10 text-text-dim font-bold text-xs hover:bg-white/5 transition-all"
                      >
                        BATAL
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-6 py-3 bg-accent hover:bg-accent/90 text-white rounded-xl font-bold text-xs shadow-lg shadow-accent/20 transition-all active:scale-95"
                      >
                        SIMPAN DATA
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}

            {isEditModalOpen && editingTeacher && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingTeacher(null);
                  }}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-lg bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400">
                        <Pencil size={20} />
                      </div>
                      <h3 className="text-lg font-bold tracking-tight">PERBAIKI DATA GURU</h3>
                    </div>
                    <button 
                      onClick={() => {
                        setIsEditModalOpen(false);
                        setEditingTeacher(null);
                      }}
                      className="text-text-dim hover:text-text-main transition-colors"
                    >
                      <LogOut size={20} />
                    </button>
                  </div>
                  
                  <form onSubmit={handleUpdateTeacher} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIK</label>
                        <input
                          required
                          type="text"
                          value={editingTeacher.nik}
                          onChange={e => setEditingTeacher({...editingTeacher, nik: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIP</label>
                        <input
                          required
                          type="text"
                          value={editingTeacher.nip}
                          onChange={e => setEditingTeacher({...editingTeacher, nip: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Nama Lengkap</label>
                      <input
                        required
                        type="text"
                        value={editingTeacher.nama}
                        onChange={e => setEditingTeacher({...editingTeacher, nama: e.target.value})}
                        className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Tipe Pegawai</label>
                        <select
                          value={editingTeacher.tipePegawai}
                          onChange={e => setEditingTeacher({...editingTeacher, tipePegawai: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                        >
                          <option value="PNS">PNS</option>
                          <option value="PNS DPK">PNS DPK</option>
                          <option value="PPPK">PPPK</option>
                          <option value="PPPK PW">PPPK PW</option>
                          <option value="PNS Non-Disdik">PNS Non-Disdik</option>
                          <option value="Non-ASN">Non-ASN</option>
                          <option value="Guru Non-Dapodik">Guru Non-Dapodik</option>
                          <option value="Guru Tidak Aktif">Guru Tidak Aktif</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Beban Mengajar (Jam)</label>
                        <input
                          required
                          type="number"
                          value={editingTeacher.bebanMengajar}
                          onChange={e => setEditingTeacher({...editingTeacher, bebanMengajar: parseInt(e.target.value) || 0})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditModalOpen(false);
                          setEditingTeacher(null);
                        }}
                        className="flex-1 px-6 py-3 rounded-xl border border-white/10 text-text-dim font-bold text-xs hover:bg-white/5 transition-all"
                      >
                        BATAL
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/20 transition-all active:scale-95"
                      >
                        SIMPAN PERUBAHAN
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}

            {isStaffEditModalOpen && editingStaff && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => {
                    setIsStaffEditModalOpen(false);
                    setEditingStaff(null);
                  }}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-lg bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400">
                        <Pencil size={20} />
                      </div>
                      <h3 className="text-lg font-bold tracking-tight">PERBAIKI DATA TENDIK</h3>
                    </div>
                    <button 
                      onClick={() => {
                        setIsStaffEditModalOpen(false);
                        setEditingStaff(null);
                      }}
                      className="text-text-dim hover:text-text-main transition-colors"
                    >
                      <LogOut size={20} />
                    </button>
                  </div>
                  
                  <form onSubmit={handleUpdateStaff} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIK</label>
                        <input
                          required
                          type="text"
                          value={editingStaff.nik}
                          onChange={e => setEditingStaff({...editingStaff, nik: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">NIP</label>
                        <input
                          type="text"
                          value={editingStaff.nip}
                          onChange={e => setEditingStaff({...editingStaff, nip: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Nama Lengkap</label>
                      <input
                        required
                        type="text"
                        value={editingStaff.nama}
                        onChange={e => setEditingStaff({...editingStaff, nama: e.target.value})}
                        className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Jabatan</label>
                        <select
                          value={editingStaff.jabatan}
                          onChange={e => setEditingStaff({...editingStaff, jabatan: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                        >
                          <option value="TAS">TAS (Administrasi)</option>
                          <option value="Laboran">Laboran</option>
                          <option value="Pustakawan">Pustakawan</option>
                          <option value="Penjaga">Penjaga Sekolah</option>
                          <option value="Kebersihan">Petugas Kebersihan</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Status Kepegawaian</label>
                        <select
                          value={editingStaff.statusKepegawaian}
                          onChange={e => setEditingStaff({...editingStaff, statusKepegawaian: e.target.value})}
                          className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                        >
                          <option value="Honorer">Honorer</option>
                          <option value="PNS">PNS</option>
                          <option value="PPPK">PPPK</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsStaffEditModalOpen(false);
                          setEditingStaff(null);
                        }}
                        className="flex-1 px-6 py-3 rounded-xl border border-white/10 text-text-dim font-bold text-xs hover:bg-white/5 transition-all"
                      >
                        BATAL
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/20 transition-all active:scale-95"
                      >
                        SIMPAN PERUBAHAN
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Modal Upload Template Guru */}
          <AnimatePresence>
            {isUploadModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsUploadModalOpen(false)}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-2xl bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/20 rounded-xl text-accent">
                        <Upload size={20} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold tracking-tight uppercase">UPLOAD DATA PEGAWAI</h3>
                        <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold">Import Data secara Massal</p>
                      </div>
                    </div>
                    <button onClick={() => setIsUploadModalOpen(false)} className="text-text-dim hover:text-white transition-colors">
                      <X size={20} />
                    </button>
                  </div>
                  
                  <div className="p-8 space-y-8">
                    <div className="bg-accent/5 border border-accent/20 rounded-2xl p-6 flex items-start gap-4">
                      <div className="p-2 bg-accent/20 rounded-lg text-accent">
                        <AlertCircle size={20} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-text-main">PANDUAN UPLOAD</h4>
                        <p className="text-xs text-text-dim leading-relaxed">
                          Gunakan template resmi untuk menghindari kesalahan format data. Pastikan kolom berikut terisi sesuai petunjuk:
                        </p>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {['NO.', 'NIK', 'NIP', 'NAMA', 'TIPE PEGAWAI', 'BEBAN MENGAJAR', 'AKSI'].map(col => (
                            <span key={col} className="px-2 py-1 bg-bg-deep border border-white/5 rounded text-[9px] font-mono font-bold text-text-dim">
                              {col}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button 
                        onClick={downloadTemplate}
                        className="flex flex-col items-center justify-center gap-3 p-8 border border-white/10 border-dashed rounded-2xl bg-white/5 hover:bg-white/10 transition-all group"
                      >
                        <div className="p-3 bg-accent/10 rounded-full text-accent group-hover:scale-110 transition-transform">
                          <Download size={24} />
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-bold text-text-main">UNDUH TEMPLATE</p>
                          <p className="text-[10px] text-text-dim">Format .csv (Excel Compatible)</p>
                        </div>
                      </button>

                      <label className={`flex flex-col items-center justify-center gap-3 p-8 border-2 ${uploadFile ? 'border-green-500/50 bg-green-500/5' : 'border-accent/30 bg-accent/5'} border-dashed rounded-2xl hover:bg-accent/10 transition-all cursor-pointer group`}>
                        <div className={`p-3 ${uploadFile ? 'bg-green-500 text-white' : 'bg-accent text-white'} rounded-full shadow-lg transition-all group-hover:scale-110`}>
                          {uploadFile ? <CheckCircle2 size={24} /> : <Upload size={24} />}
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-bold text-text-main">
                            {uploadFile ? uploadFile.name : 'PILIH FILE DATA'}
                          </p>
                          <p className="text-[10px] text-text-dim">
                            {uploadFile ? `${(uploadFile.size / 1024).toFixed(2)} KB` : 'Seret file ke sini atau klik'}
                          </p>
                        </div>
                        <input type="file" className="hidden" accept=".csv" onChange={handleFileUpload} />
                      </label>
                    </div>
                  </div>

                  <div className="p-6 bg-bg-deep border-t border-white/5 flex justify-end gap-3">
                    <button 
                      disabled={isImporting}
                      onClick={() => {
                        setIsUploadModalOpen(false);
                        setUploadFile(null);
                      }} 
                      className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold transition-all border border-white/10"
                    >
                      TUTUP
                    </button>
                    <button 
                      onClick={handleImportData}
                      disabled={!uploadFile || isImporting}
                      className="px-6 py-2.5 bg-accent hover:bg-accent/90 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isImporting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          MEMPROSES...
                        </>
                      ) : (
                        'MULAI IMPORT DATA'
                      )}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Modal Relocation Non-ASN */}
          <AnimatePresence>
            {isRelocationModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => {
                    setIsRelocationModalOpen(false);
                    setSelectedRelocationTeacher(null);
                    setShowRelocationSuccess(false);
                  }}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-4xl bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/20 rounded-xl text-accent">
                        <RefreshCcw size={20} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold tracking-tight">RELOKASI PEGAWAI NON-ASN</h3>
                        <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold">Usulan Perpindahan / Mutasi Internal</p>
                      </div>
                    </div>
                    <button onClick={() => {
                      setIsRelocationModalOpen(false);
                      setSelectedRelocationTeacher(null);
                      setShowRelocationSuccess(false);
                    }} className="text-text-dim hover:text-white transition-colors">
                      <X size={20} />
                    </button>
                  </div>
                  
                  <div className="p-8 max-h-[75vh] overflow-y-auto">
                    {showRelocationSuccess ? (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center justify-center py-20 text-center space-y-6"
                      >
                        <div className="w-20 h-20 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center shadow-lg shadow-green-500/10 mb-2">
                          <CheckCircle2 size={40} />
                        </div>
                        <div>
                          <h4 className="text-2xl font-bold text-text-main">USULAN BERHASIL DIKIRIM</h4>
                          <p className="text-text-dim text-sm max-w-md mx-auto mt-2">
                            Pemberitahuan relokasi untuk <strong>{selectedRelocationTeacher?.nama}</strong> telah dikirimkan ke database pusat untuk divalidasi oleh Kepala Sekolah.
                          </p>
                        </div>
                        <button 
                          onClick={() => {
                            setIsRelocationModalOpen(false);
                            setSelectedRelocationTeacher(null);
                            setShowRelocationSuccess(false);
                          }}
                          className="px-8 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-xs transition-all border border-white/10"
                        >
                          KEMBALI KE DASHBOARD
                        </button>
                      </motion.div>
                    ) : selectedRelocationTeacher ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="space-y-6">
                          <div className="bg-white/5 rounded-2xl p-6 border border-white/5">
                            <h4 className="text-[10px] font-bold text-accent uppercase tracking-widest mb-4">Profil Pegawai Terpilih</h4>
                            <div className="flex items-center gap-4">
                              <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center text-white text-2xl font-bold font-mono">
                                {selectedRelocationTeacher.nama[0]}
                              </div>
                              <div className="space-y-1">
                                <p className="text-lg font-bold text-text-main uppercase leading-tight">{selectedRelocationTeacher.nama}</p>
                                <p className="text-xs text-text-dim font-medium">{selectedRelocationTeacher.tipePegawai} • SMKN 1 GUNUNGGURUH</p>
                                <p className="text-[10px] text-text-dim font-mono tracking-widest">{selectedRelocationTeacher.nip || 'NIP: -'}</p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-bg-deep rounded-2xl p-6 border border-white/5 space-y-4">
                            <h4 className="text-[10px] font-bold text-text-main uppercase tracking-widest flex items-center gap-2">
                              <ShieldCheck size={14} className="text-accent" />
                              Verifikasi Berkas
                            </h4>
                            <div className="space-y-2">
                              {['Scan SK Terakhir', 'Surat Rekomendasi', 'Daftar Penilaian Kinerja'].map((doc, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                                  <span className="text-[10px] font-medium text-text-dim uppercase">{doc}</span>
                                  <span className="text-[10px] font-bold text-green-400">TERSEDIA</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1 flex items-center gap-2">
                                <Building2 size={12} className="text-accent" /> Sekolah Tujuan
                              </label>
                              <input 
                                type="text"
                                placeholder="Masukkan Nama SMKN Tujuan"
                                value={relocationFormData.sekolahTujuan}
                                onChange={e => setRelocationFormData({...relocationFormData, sekolahTujuan: e.target.value})}
                                className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1 flex items-center gap-2">
                                <Calendar size={12} className="text-accent" /> Tanggal Efektif
                              </label>
                              <input 
                                type="date"
                                value={relocationFormData.tanggalEfektif}
                                onChange={e => setRelocationFormData({...relocationFormData, tanggalEfektif: e.target.value})}
                                className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest px-1">Alasan Perpindahan</label>
                              <select 
                                value={relocationFormData.alasan}
                                onChange={e => setRelocationFormData({...relocationFormData, alasan: e.target.value})}
                                className="w-full bg-bg-deep border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent outline-none transition-all appearance-none"
                              >
                                <option>Kebutuhan Formasi</option>
                                <option>Kelebihan Beban Kerja</option>
                                <option>Usulan Pribadi</option>
                                <option>Relokasi Program Unggulan</option>
                              </select>
                            </div>
                          </div>
                          
                          <div className="pt-4 flex gap-3">
                            <button 
                              onClick={() => setSelectedRelocationTeacher(null)}
                              className="flex-1 px-6 py-3 rounded-xl border border-white/10 text-text-dim font-bold text-xs hover:bg-white/5 transition-all"
                            >
                              BATAL
                            </button>
                            <button 
                              disabled={!relocationFormData.sekolahTujuan || !relocationFormData.tanggalEfektif}
                              onClick={() => setShowRelocationSuccess(true)}
                              className="flex-1 px-6 py-3 bg-accent hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-xs shadow-lg shadow-accent/20 transition-all"
                            >
                              KIRIM USULAN
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-300">
                        <div className="md:col-span-2 space-y-6">
                          <div className="bg-white/5 rounded-2xl p-6 border border-white/5">
                            <h4 className="text-xs font-bold text-accent uppercase tracking-widest mb-4">Daftar Pegawai Layak Relokasi</h4>
                            <div className="space-y-3">
                              {teachers.filter(t => t.tipePegawai === 'Non-ASN').length > 0 ? (
                                teachers.filter(t => t.tipePegawai === 'Non-ASN').map(t => (
                                  <div key={t.id} className="flex items-center justify-between p-4 bg-bg-deep rounded-xl border border-white/5 hover:border-accent/30 transition-all group">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent font-bold group-hover:bg-accent group-hover:text-white transition-all">
                                        {t.nama[0]}
                                      </div>
                                      <div>
                                        <p className="text-sm font-bold text-text-main uppercase">{t.nama}</p>
                                        <p className="text-[10px] text-text-dim font-mono">{t.nip || 'NIP: -'}</p>
                                      </div>
                                    </div>
                                    <button 
                                      onClick={() => setSelectedRelocationTeacher(t)}
                                      className="px-4 py-2 bg-accent/10 hover:bg-accent text-accent hover:text-white rounded-lg text-[10px] font-bold transition-all"
                                    >
                                      PROSES USULAN
                                    </button>
                                  </div>
                                ))
                              ) : (
                                <div className="py-12 text-center text-text-dim italic text-xs">Tidak ada pegawai Non-ASN yang ditemukan.</div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-6">
                          <div className="bg-accent/5 rounded-2xl p-6 border border-accent/10">
                            <h4 className="text-xs font-bold text-text-main uppercase tracking-widest mb-3 flex items-center gap-2">
                              <Archive size={14} className="text-accent" />
                              Informasi Relokasi
                            </h4>
                            <ul className="space-y-3">
                              <li className="flex gap-2 text-[10px] leading-relaxed text-text-dim">
                                <span className="text-accent font-bold">•</span>
                                <p>Relokasi dilakukan berdasarkan <strong>Kebutuhan Riil</strong> pemetaan formasi di Cabang Dinas.</p>
                              </li>
                              <li className="flex gap-2 text-[10px] leading-relaxed text-text-dim">
                                <span className="text-accent font-bold">•</span>
                                <p>Prioritas diberikan pada pegawai dengan masa kerja di atas 2 tahun.</p>
                              </li>
                              <li className="flex gap-2 text-[10px] leading-relaxed text-text-dim">
                                <span className="text-accent font-bold">•</span>
                                <p>Sistem akan memvalidasi sisa beban mengajar secara otomatis sebelum mutasi disetujui.</p>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Modal Preview Dokumen SPTJM */}
          <AnimatePresence>
            {isPreviewModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsPreviewModalOpen(false)}
                  className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-2xl bg-bg-surface border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-teal-500/20 rounded-xl text-teal-400">
                        <FileText size={20} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold tracking-tight uppercase">PREVIEW DOKUMEN SPTJM</h3>
                        <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold">Surat Pernyataan Tanggung Jawab Mutlak</p>
                      </div>
                    </div>
                    <button onClick={() => setIsPreviewModalOpen(false)} className="text-text-dim hover:text-white transition-colors">
                      <X size={20} />
                    </button>
                  </div>
                  <div className="p-10 bg-white shadow-inner max-h-[80vh] overflow-y-auto">
                    {/* Mock SPTJM Document */}
                    <div className="text-black font-serif p-12 bg-white border border-gray-400 shadow-lg min-h-[800px] flex flex-col items-center relative">
                      <div className="text-center mb-8 w-full border-b-2 border-black pb-4">
                        <h4 className="text-lg font-bold uppercase leading-tight">PEMERINTAH PROVINSI JAWA BARAT</h4>
                        <h5 className="text-md font-bold uppercase leading-tight">DINAS PENDIDIKAN</h5>
                        <h6 className="text-sm font-bold uppercase tracking-widest">SMK NEGERI 1 GUNUNGGURUH</h6>
                        <p className="text-[10px] mt-1 font-sans italic">Jl. Pajajaran Km. 7 Desa Gunungguruh Kec. Gunungguruh Kab. Sukabumi - 43156</p>
                      </div>
                      
                      <h4 className="text-md font-bold underline mb-8">SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)</h4>
                      
                      <div className="w-full space-y-6 text-sm leading-relaxed text-justify relative">
                        <p>Yang bertanda tangan di bawah ini:</p>
                        <div className="grid grid-cols-[160px_10px_1fr] gap-2 px-8">
                          <p>Nama Lengkap</p> <p>:</p> <p className="font-bold uppercase underline">H. Ai Jamilah, S.Pd., M.M.</p>
                          <p>NIP</p> <p>:</p> <p>19650101 198801 2 001</p>
                          <p>Pangkat/Gol. Ruang</p> <p>:</p> <p>Pembina Utama Muda, IV/c</p>
                          <p>Jabatan</p> <p>:</p> <p>Kepala Sekolah</p>
                          <p>Unit Kerja</p> <p>:</p> <p>SMK Negeri 1 Gunungguruh</p>
                        </div>
                        
                        <p>Dengan ini menyatakan dengan sesungguhnya bahwa:</p>
                        <ol className="list-decimal pl-10 space-y-4">
                          <li>Seluruh kelengkapan administrasi dan usulan data kepegawaian Guru dan Tenaga Kependidikan yang disampaikan melalui sistem kepegawaian ini adalah **BENAR**, sesuai dengan dokumen fisik pendukung.</li>
                          <li>Saya bertanggung jawab penuh atas kebenaran, keakuratan, dan validitas data tersebut sesuai dengan peraturan perundang-undangan.</li>
                          <li>Apabila di kemudian hari ditemukan data yang tidak benar atau terjadi penyalahgunaan wewenang, saya bersedia menanggung segala akibat hukum, baik secara pidana maupun perdata sesuai aturan yang berlaku.</li>
                          <li>Bersedia melakukan perbaikan atau pemutakhiran data secara berkala demi kelancaran administrasi kepegawaian di lingkungan Dinas Pendidikan Jawa Barat.</li>
                        </ol>
                        
                        <div className="pt-16 flex justify-end relative">
                          <div className="text-center w-72 space-y-20 relative">
                            <p>Sukabumi, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                            
                            {/* Digital Stamp/Signature effect */}
                            <div className="absolute top-1/2 left-0 -translate-y-1/2 opacity-60 pointer-events-none -rotate-12 translate-x-4">
                              <div className="w-24 h-24 border-4 border-blue-600 rounded-full flex items-center justify-center text-blue-600 font-bold text-center text-[8px] uppercase p-1">
                                <div className="border border-blue-600 rounded-full w-full h-full flex flex-col justify-center items-center">
                                  <span>SMKN 1</span>
                                  <span className="text-[12px]">TANDA</span>
                                  <span>TANGAN</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1 relative z-10">
                              <p className="font-bold underline uppercase">H. Ai Jamilah, S.Pd., M.M.</p>
                              <p className="text-[11px]">NIP. 19650101 198801 2 001</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 bg-bg-deep border-t border-white/5 flex justify-end gap-3">
                    <button onClick={() => setIsPreviewModalOpen(false)} className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold transition-all border border-white/10">
                      TUTUP
                    </button>
                    <button className="px-6 py-2.5 bg-accent hover:bg-accent/90 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-accent/20 flex items-center gap-2">
                      <Download size={16} />
                      CETAK DOKUMEN SPTJM
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-text-main uppercase">
                {activeTab === 'Guru' ? 'DATA GURU' : activeTab === 'Tenaga' ? 'DATA TENAGA KEPENDIDIKAN' : 'TUGAS POKOK KEPEGAWAIAN'} SMKN 1 GUNUNGGURUH
              </h2>
              <p className="text-text-dim text-sm mt-1">
                {activeTab === 'Tugas' 
                  ? 'Pengelolaan operasional dan administrasi SDM terpadu'
                  : 'Monitoring dan manajemen data kepegawaian secara real-time'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full text-[10px] font-bold border border-accent/20">
                <span className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse"></span>
                AKTIF : TAHUN AJARAN 2025/2026 SEMESTER 2
              </span>
            </div>
          </div>

          {activeTab === 'Tugas' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <TaskModule 
                icon={FileSpreadsheet} 
                title="Administrasi Data Pegawai" 
                description="Pencatatan, pembaruan, dan pengelolaan data rutin guru & staf. Integrasi sistem Dapodik dan BIOS secara berkala."
                actions={["ENTRI DATA DAPODIK", "UPDATE BIOS SMA/SMK", "VERVAL PTK"]}
              />
              <TaskModule 
                icon={FolderOpen} 
                title="Pengelolaan Dokumen" 
                description="Manajemen arsip fisik dan digital. Penyusunan file pribadi pegawai serta penanganan surat-menyurat kepegawaian."
                actions={["DIGITALISASI BERKAS", "ARSIP SK PRIBADI", "SURAT TUGAS & KETERANGAN"]}
              />
              <TaskModule 
                icon={TrendingUp} 
                title="Karier & Jabatan" 
                description="Pemrosesan usulan kenaikan pangkat, jabatan fungsional guru/tendik, serta pengelolaan Kenaikan Gaji Berkala (KGB)."
                actions={["USULAN KENAIKAN PANGKAT", "PAK FUNGSIONAL", "SURAT PEMBERITAHUAN KGB"]}
              />
              <TaskModule 
                icon={Clock} 
                title="Absensi & Disiplin" 
                description="Pemantauan absensi harian dan kedisiplinan pegawai. Pengelolaan surat izin, cuti, dan keterlambatan."
                actions={["REKAPITULASI ABSENSI", "SURAT IZIN & CUTI", "LAPORAN DISIPLIN BULANAN"]}
              />
              <TaskModule 
                icon={Heart} 
                title="Kesejahteraan & SDM" 
                description="Administrasi sertifikasi guru (TPG), peningkatan kompetensi (diklat), dan program kesejahteraan lainnya."
                actions={["INPUT SERTIFIKASI GURU", "DAFTAR DIKLAT PEGAWAI", "DATA TPP / TUNJANGAN"]}
              />
              <TaskModule 
                icon={UserMinus} 
                title="Pensiun & Pemberhentian" 
                description="Manajemen prosedur pemberhentian pegawai, pengurusan berkas pensiun, dan administrasi purna tugas."
                actions={["USULAN PENSIUN", "PEMBERHENTIAN PEGAWAI", "ARSIP PURNA BAKTI"]}
              />
            </div>
          ) : activeTab === 'Jadwal' ? (
            <SchedulingView 
              teachers={teachers} 
              schedules={schedules} 
              onDelete={deleteScheduleFromCloud} 
              onAdd={addScheduleToCloud}
              filterTeacher={filterTeacher}
              setFilterTeacher={setFilterTeacher}
              initialTab={schedInitialTab}
            />
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {activeTab === 'Guru' ? (
              <>
                <StatCard label="Total Guru" value={teachers.length} icon={Users} color="sky" />
                {[
                  'PNS', 
                  'PNS DPK', 
                  'PPPK', 
                  'PPPK PW', 
                  'PNS Non-Disdik', 
                  'Non-ASN', 
                  'Guru Non-Dapodik', 
                  'Guru Tidak Aktif'
                ].map(tipe => (
                  <StatCard 
                    key={tipe}
                    label={`${tipe}`} 
                    value={teachers.filter(t => t.tipePegawai === tipe).length} 
                    icon={tipe.includes('PNS') ? CircleUser : FileText} 
                    color={
                      tipe.includes('PNS') ? 'blue' : 
                      tipe.includes('PPPK') ? 'teal' : 
                      tipe === 'Guru Tidak Aktif' ? 'red' :
                      'orange'
                    } 
                  />
                ))}
              </>
            ) : (
              <>
                <StatCard label="Total Tendik" value={staff.length} icon={Users} color="sky" />
                {Array.from(new Set(staff.map(s => s.statusKepegawaian))).map(status => (
                  <StatCard 
                    key={status}
                    label={`${status}`} 
                    value={staff.filter(s => s.statusKepegawaian === status).length} 
                    icon={status === 'PNS' ? CircleUser : FileText} 
                    color={status === 'PNS' ? 'blue' : status === 'PPPK' ? 'teal' : 'orange'} 
                  />
                ))}
              </>
            )}
            <StatCard label="Data Terverifikasi" value={activeTab === 'Guru' ? teachers.length : staff.length} icon={RefreshCcw} color="slate" />
          </div>

          {/* Matrix Summary (Integrated for both Guru and Tenaga) */}
          {((activeTab === 'Tenaga' && staff.length > 0) || (activeTab === 'Guru' && teachers.length > 0)) && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="sleek-card p-6 overflow-x-auto"
            >
              <div className="flex items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-2">
                  <LayoutDashboard size={18} className="text-accent" />
                  <h3 className="text-xs font-bold text-text-dim uppercase tracking-widest">
                    {activeTab === 'Guru' ? 'Matriks Rekapitulasi Guru' : 'Matriks Data Kepegawaian (Berdasarkan Jabatan & Status)'}
                  </h3>
                </div>
                <button 
                  onClick={() => {
                    const doc = new jsPDF('p', 'mm', 'a4');
                    doc.setFontSize(16);
                    doc.text('SMKN 1 GUNUNGGURUH', 14, 20);
                    doc.setFontSize(10);
                    doc.text(`REKAPITULASI ${activeTab === 'Guru' ? 'GURU' : 'TENDIK'} - ${new Date().toLocaleDateString('id-ID')}`, 14, 26);
                    
                    if (activeTab === 'Guru') {
                      const data = [
                        ['Total Guru', teachers.length.toString()],
                        ...['PNS', 'PNS DPK', 'PPPK', 'PPPK PW', 'PNS Non-Disdik', 'Non-ASN', 'Guru Non-Dapodik', 'Guru Tidak Aktif'].map(t => [
                          t, teachers.filter(tea => tea.tipePegawai === t).length.toString()
                        ])
                      ];
                      autoTable(doc, {
                        startY: 35,
                        head: [['Kategori', 'Jumlah']],
                        body: data,
                        theme: 'grid',
                        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] }
                      });
                    } else {
                      const statusHeaders = Array.from(new Set(staff.map(s => s.statusKepegawaian))).sort();
                      const head = [['Jabatan', ...statusHeaders, 'Total']];
                      const jabatans = Array.from(new Set(staff.map(s => s.jabatan))).sort();
                      const body = jabatans.map(j => {
                        const row = [j];
                        statusHeaders.forEach(s => {
                          row.push(staff.filter(st => st.jabatan === j && st.statusKepegawaian === s).length.toString());
                        });
                        row.push(staff.filter(st => st.jabatan === j).length.toString());
                        return row;
                      });
                      
                      body.push([
                        'TOTAL',
                        ...statusHeaders.map(s => staff.filter(st => st.statusKepegawaian === s).length.toString()),
                        staff.length.toString()
                      ]);

                      autoTable(doc, {
                        startY: 35,
                        head: head,
                        body: body,
                        theme: 'grid',
                        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] }
                      });
                    }
                    doc.save(`REKAPITULASI_${activeTab === 'Guru' ? 'GURU' : 'TENDIK'}.pdf`);
                  }}
                  className="flex items-center gap-2 bg-white/5 hover:bg-accent/10 text-text-dim hover:text-accent px-4 py-2 rounded-xl text-[10px] font-bold transition-all border border-white/10"
                >
                  <Download size={14} />
                  CETAK REKAPITULASI
                </button>
              </div>
              
              {activeTab === 'Guru' ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                    <p className="text-[10px] font-bold text-text-dim uppercase tracking-tighter mb-1">Total Guru</p>
                    <p className="text-2xl font-mono text-white font-bold">{teachers.length}</p>
                  </div>
                  {[
                    'PNS', 
                    'PNS DPK', 
                    'PPPK', 
                    'PPPK PW', 
                    'PNS Non-Disdik', 
                    'Non-ASN', 
                    'Guru Non-Dapodik', 
                    'Guru Tidak Aktif'
                  ].map(tipe => {
                    const count = teachers.filter(t => t.tipePegawai === tipe).length;
                    return (
                      <div key={tipe} className="bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-accent/10 transition-colors">
                        <p className="text-[10px] font-bold text-text-dim uppercase tracking-tighter mb-1">{tipe}</p>
                        <p className={`text-2xl font-mono font-bold ${count > 0 ? 'text-accent' : 'text-text-dim/30'}`}>{count}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest">Jabatan / Peran</th>
                      {Array.from(new Set(staff.map(s => s.statusKepegawaian))).sort().map(status => (
                        <th key={status} className="py-3 px-4 text-[10px] font-bold text-text-dim uppercase tracking-widest text-center">{status}</th>
                      ))}
                      <th className="py-3 px-4 text-[10px] font-bold text-accent uppercase tracking-widest text-center">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from(new Set(staff.map(s => s.jabatan))).sort().map(jabatan => (
                      <tr key={jabatan} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                        <td className="py-4 text-xs font-bold text-text-main uppercase">{jabatan}</td>
                        {Array.from(new Set(staff.map(s => s.statusKepegawaian))).sort().map(status => {
                          const count = staff.filter(st => st.jabatan === jabatan && st.statusKepegawaian === status).length;
                          return (
                            <td key={status} className={`py-4 px-4 text-xs text-center font-mono ${count > 0 ? 'text-text-main' : 'text-text-dim/20'}`}>
                              {count}
                            </td>
                          );
                        })}
                        <td className="py-4 px-4 text-xs text-center font-bold text-accent bg-accent/5">
                          {staff.filter(st => st.jabatan === jabatan).length}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-white/5 font-bold">
                      <td className="py-4 px-4 text-[10px] uppercase text-text-main">TOTAL KESELURUHAN</td>
                      {Array.from(new Set(staff.map(s => s.statusKepegawaian))).sort().map(status => (
                        <td key={status} className="py-4 px-4 text-xs text-center font-mono text-accent">
                          {staff.filter(st => st.statusKepegawaian === status).length}
                        </td>
                      ))}
                      <td className="py-4 px-4 text-sm text-center text-white bg-accent">
                        {staff.length}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </motion.div>
          )}

          {activeTab !== 'Tugas' && (
            <>
              {/* Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-6 border-y border-white/5">
            <div className="flex flex-wrap items-center gap-3">
              {activeTab === 'Guru' ? (
                <>
                  <button 
                    onClick={() => setIsRelocationModalOpen(true)}
                    className="flex items-center gap-2 bg-accent hover:bg-accent/90 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-accent/20 active:scale-95"
                  >
                    <RefreshCcw size={16} />
                    PERPINDAHAN PEGAWAI NON ASN
                  </button>
                  <button 
                    onClick={() => setIsUploadModalOpen(true)}
                    className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-text-main px-5 py-2.5 rounded-xl text-xs font-bold transition-all border border-white/10"
                  >
                    <Upload size={16} className="text-accent" />
                    UPLOAD DATA TEMPLATE
                  </button>
                </>
              ) : (
                <>
                  <button className="flex items-center gap-2 bg-accent hover:bg-accent/90 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-accent/20 active:scale-95">
                    <FileText size={16} />
                    PENGELOLAAN SK BERKALA
                  </button>
                  <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-text-main px-5 py-2.5 rounded-xl text-xs font-bold transition-all border border-white/10">
                    <GraduationCap size={16} />
                    PEMANTAUAN DIKLAT TENDIK
                  </button>
                </>
              )}
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <button 
                onClick={() => setIsPreviewModalOpen(true)}
                className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-text-main px-5 py-2.5 rounded-xl text-xs font-bold transition-all border border-white/10"
              >
                <FileText size={16} />
                LIHAT DOKUMEN SPTJM
              </button>
              <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-accent px-5 py-2.5 rounded-xl text-xs font-bold transition-all border border-accent/20">
                <Download size={16} />
                DOWNLOAD DATA {activeTab === 'Guru' ? 'GURU' : 'TENDIK'}
              </button>
            </div>
          </div>

          {/* Table Area */}
          <div className="sleek-card overflow-hidden flex flex-col">
            <div className="p-6 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <LayoutDashboard size={20} className="text-accent" />
                  <h3 className="text-lg font-bold tracking-tight">Daftar {activeTab === 'Guru' ? 'Data Guru' : 'Tenaga Kependidikan'}</h3>
                </div>
                <button 
                  onClick={() => user ? (activeTab === 'Guru' ? setIsModalOpen(true) : setIsStaffModalOpen(true)) : handleLogin()}
                  className="flex items-center gap-2 bg-accent/10 border border-accent/20 hover:bg-accent/20 text-accent px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
                >
                  <UserPlus size={16} />
                  {user ? 'TAMBAH ' + (activeTab === 'Guru' ? 'GURU' : 'TENDIK') : 'LOGIN UNTUK MENAMBAH'}
                </button>
              </div>
              
              <div className="flex items-center gap-3 flex-1 md:max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`CARI ${activeTab === 'Guru' ? 'GURU' : 'TENDIK'} BERDASARKAN NAMA / NIP / NIK...`}
                    className="w-full pl-10 pr-4 py-2.5 bg-bg-deep border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all font-medium text-text-main"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5">
                    <th className="px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5 text-center">No.</th>
                    <SortHeader label="NIK" sortKey="nik" currentSort={teacherSort} onSort={handleSortTeacher} />
                    <SortHeader label="NIP" sortKey="nip" currentSort={teacherSort} onSort={handleSortTeacher} />
                    <SortHeader label="Nama" sortKey="nama" currentSort={teacherSort} onSort={handleSortTeacher} align="left" />
                    <SortHeader 
                      label={activeTab === 'Guru' ? "Tipe Pegawai" : "Jabatan"} 
                      sortKey={activeTab === 'Guru' ? "tipePegawai" : "jabatan"} 
                      currentSort={activeTab === 'Guru' ? teacherSort : staffSort} 
                      onSort={activeTab === 'Guru' ? handleSortTeacher : handleSortStaff} 
                    />
                    <SortHeader 
                      label={activeTab === 'Guru' ? "Beban Mengajar" : "Status Kepegawaian"} 
                      sortKey={activeTab === 'Guru' ? "bebanMengajar" : "statusKepegawaian"} 
                      currentSort={activeTab === 'Guru' ? teacherSort : staffSort} 
                      onSort={activeTab === 'Guru' ? handleSortTeacher : handleSortStaff} 
                    />
                    <th className="px-6 py-4 text-[10px] font-bold text-text-dim uppercase tracking-widest border-b border-white/5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {activeTab === 'Guru' ? (
                    sortedTeachers.length === 0 ? (
                      <tr><td colSpan={7} className="px-6 py-20 text-center text-text-dim text-xs uppercase tracking-widest font-bold">Data Guru Tidak Ditemukan</td></tr>
                    ) : (
                      sortedTeachers.map((teacher, index) => (
                        <tr key={teacher.id} className="hover:bg-white/5 transition-colors border-b border-white/5 group">
                          <td className="px-6 py-4 text-xs font-mono text-text-dim text-center">{index + 1}</td>
                          <td className="px-6 py-4 text-sm text-text-dim text-center">{teacher.nik}</td>
                          <td className="px-6 py-4 text-sm text-text-dim text-center">{teacher.nip}</td>
                          <td className="px-6 py-4 text-sm font-bold text-text-main uppercase">{teacher.nama}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              teacher.tipePegawai.includes('PNS') 
                                ? 'bg-blue-400/10 text-blue-400' 
                                : teacher.tipePegawai.includes('PPPK') 
                                ? 'bg-teal-400/10 text-teal-400' 
                                : teacher.tipePegawai === 'Guru Tidak Aktif'
                                ? 'bg-red-400/10 text-red-400'
                                : 'bg-orange-400/10 text-orange-400'
                            }`}>
                              {teacher.tipePegawai}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-text-dim text-center font-mono">{teacher.bebanMengajar} Jam</td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button 
                                onClick={() => {
                                  setFilterTeacher(teacher);
                                  setSchedInitialTab('Guru');
                                  setActiveTab('Jadwal');
                                }}
                                className="p-2 text-text-dim hover:text-teal-400 transition-colors opacity-0 group-hover:opacity-100"
                                title="Penjadwalan"
                              >
                                <Calendar size={14}/>
                              </button>
                              <button 
                                onClick={() => {
                                  setEditingTeacher(teacher);
                                  setIsEditModalOpen(true);
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white rounded-lg text-[10px] font-bold transition-all border border-blue-500/20 group/edit" 
                                title="Perbaiki Data"
                              >
                                <Pencil size={12} className="group-hover/edit:scale-110 transition-transform" />
                                PERBAIKI
                              </button>
                              <button className="p-2 text-text-dim hover:text-accent transition-colors opacity-0 group-hover:opacity-100" title="Lihat Detail"><Eye size={14}/></button>
                              <button onClick={() => handleDeleteTeacher(teacher.id)} className="p-2 text-text-dim hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100" title="Hapus"><Trash2 size={14}/></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )
                  ) : (
                    sortedStaff.length === 0 ? (
                      <tr><td colSpan={7} className="px-6 py-20 text-center text-text-dim text-xs uppercase tracking-widest font-bold">Data Tendik Tidak Ditemukan</td></tr>
                    ) : (
                      sortedStaff.map((s, index) => (
                        <tr key={s.id} className="hover:bg-white/5 transition-colors border-b border-white/5 group">
                          <td className="px-6 py-4 text-xs font-mono text-text-dim text-center">{index + 1}</td>
                          <td className="px-6 py-4 text-sm text-text-dim text-center">{s.nik}</td>
                          <td className="px-6 py-4 text-sm text-text-dim text-center">{s.nip}</td>
                          <td className="px-6 py-4 text-sm font-bold text-text-main uppercase">{s.nama}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 text-[10px] font-bold">{s.jabatan}</span>
                          </td>
                          <td className="px-6 py-4 text-xs font-bold text-text-dim text-center uppercase tracking-wide">{s.statusKepegawaian}</td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button 
                                onClick={() => {
                                  const teacher = teachers.find(t => t.nik === s.nik || t.nama === s.nama);
                                  if (teacher) {
                                    setFilterTeacher(teacher);
                                    setSchedInitialTab('Guru');
                                    setActiveTab('Jadwal');
                                  } else {
                                    alert("Data guru tidak ditemukan untuk penjadwalan ini.");
                                  }
                                }}
                                className="p-2 text-text-dim hover:text-teal-400 transition-colors opacity-0 group-hover:opacity-100"
                                title="Penjadwalan"
                              >
                                <Calendar size={14}/>
                              </button>
                              <button 
                                onClick={() => {
                                  setEditingStaff(s);
                                  setIsStaffEditModalOpen(true);
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white rounded-lg text-[10px] font-bold transition-all border border-blue-500/20 group/edit" 
                                title="Perbaiki Data"
                              >
                                <Pencil size={12} className="group-hover/edit:scale-110 transition-transform" />
                                PERBAIKI
                              </button>
                              <button className="p-2 text-text-dim hover:text-accent transition-colors opacity-0 group-hover:opacity-100" title="Lihat Detail"><Eye size={14}/></button>
                              <button onClick={() => handleDeleteStaff(s.id)} className="p-2 text-text-dim hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100" title="Hapus"><Trash2 size={14}/></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="p-4 bg-white/5 border-t border-white/5 flex items-center justify-between">
              <p className="text-[10px] font-bold text-text-dim uppercase tracking-widest">
                Showing {activeTab === 'Guru' ? (teachers.length > 0 ? 1 : 0) : (staff.length > 0 ? 1 : 0)} to {activeTab === 'Guru' ? teachers.length : staff.length} entries
              </p>
              <div className="flex items-center gap-2">
                <button disabled className="p-2 rounded-lg bg-bg-deep border border-white/10 text-text-dim/30 cursor-not-allowed">
                  <ChevronRight size={16} className="rotate-180" />
                </button>
                <button disabled className="p-2 rounded-lg bg-bg-deep border border-white/10 text-text-dim/30 cursor-not-allowed">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )}
</div>
</main>
</div>
);
}

const TaskModule = ({ icon: Icon, title, description, actions }: { icon: any, title: string, description: string, actions: string[] }) => (
<motion.div 
initial={{ opacity: 0, scale: 0.95 }}
animate={{ opacity: 1, scale: 1 }}
className="sleek-card p-6 flex flex-col gap-4 border border-white/5 hover:border-accent/20 transition-all hover:bg-accent/5 group"
>
<div className="flex items-center gap-3">
  <div className="p-3 bg-accent/10 rounded-2xl text-accent group-hover:bg-accent group-hover:text-white transition-all shadow-lg shadow-accent/5">
    <Icon size={24} />
  </div>
  <div>
    <h3 className="text-sm font-bold text-text-main tracking-tight uppercase">{title}</h3>
    <p className="text-[10px] text-text-dim/80 font-medium tracking-wide">AKTIF • 2026</p>
  </div>
</div>
<p className="text-xs text-text-dim leading-relaxed h-12 line-clamp-3 font-medium">
  {description}
</p>
<div className="space-y-2 mt-2">
  {actions.map((action, i) => (
    <button key={i} className="w-full text-left px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-bold text-text-main flex items-center justify-between group/btn border border-white/5 transition-all">
      <span>{action}</span>
      <ChevronRight size={14} className="text-accent opacity-0 group-hover/btn:opacity-100 -translate-x-2 group-hover/btn:translate-x-0 transition-all" />
    </button>
  ))}
</div>
</motion.div>
);
