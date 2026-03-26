'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ─── Constants ────────────────────────────────────────────────────────────────

const CLASS_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
const SECTIONS = Array.from({ length: 10 }, (_, i) => String.fromCharCode(65 + i)); // A to J

// ─── Types ────────────────────────────────────────────────────────────────────

interface TeacherOption {
  id: string;
  name: string;
  subject: string;
}

interface TeacherAssignment {
  subject: string;
  teacherId: string;
  teacherName: string;
}

interface ClassData {
  id: string;
  classNumber: number;
  section: string;
  fees: number;
  subjects: string[];
  teacherAssignments: TeacherAssignment[];
}

type TeacherFetchStatus = 'idle' | 'loading' | 'success' | 'error';

interface AssignmentRow {
  id: string;
  subject: string;
  teacherId: string;
  teacherName: string;
}

interface FormState {
  classNumber: number | '';
  section: string;
  fees: number | '';
  assignments: AssignmentRow[];
}

const EMPTY_FORM: FormState = {
  classNumber: '',
  section: '',
  fees: '',
  assignments: [],
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);

  const [formData, setFormData] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Teacher fetch state
  const [teacherOptions, setTeacherOptions] = useState<TeacherOption[]>([]);
  const [teacherFetchStatus, setTeacherFetchStatus] = useState<TeacherFetchStatus>('idle');

  // ─── Data Fetching ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchClasses();
    fetchAllTeachers();
  }, []);

  async function fetchClasses() {
    try {
      setLoading(true);
      const q = query(collection(db, 'classes'), orderBy('classNumber'));
      const snapshot = await getDocs(q);
      const data: ClassData[] = [];
      snapshot.forEach((d) => data.push({ id: d.id, ...d.data() } as ClassData));
      setClasses(data);
    } catch (error) {
      console.error('Error fetching classes:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchAllTeachers() {
    setTeacherFetchStatus('loading');
    try {
      const q = query(collection(db, 'teachers'), orderBy('name'));
      const snapshot = await getDocs(q);
      const data: TeacherOption[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, name: doc.data().name as string, subject: doc.data().subject as string });
      });
      setTeacherOptions(data);
      setTeacherFetchStatus('success');
    } catch (e) {
      console.error('Error fetching teachers:', e);
      setTeacherFetchStatus('error');
    }
  }

  // ─── Assignment Rows ────────────────────────────────────────────────────────

  const addAssignmentRow = () => {
    setFormData(prev => ({
      ...prev,
      assignments: [...prev.assignments, { id: crypto.randomUUID(), subject: '', teacherId: '', teacherName: '' }]
    }));
    setErrors(e => ({ ...e, assignments: '' }));
  };

  const updateAssignment = (id: string, field: 'subject' | 'teacherId', value: string) => {
    setFormData(prev => ({
      ...prev,
      assignments: prev.assignments.map(a => {
        if (a.id !== id) return a;
        if (field === 'subject') return { ...a, subject: value };
        if (field === 'teacherId') {
          const teacher = teacherOptions.find(t => t.id === value);
          return { ...a, teacherId: value, teacherName: teacher?.name || '' };
        }
        return a;
      })
    }));
    setErrors(e => ({ ...e, assignments: '' }));
  };

  const removeAssignment = (id: string) => {
    setFormData(prev => ({
      ...prev,
      assignments: prev.assignments.filter(a => a.id !== id)
    }));
  };

  // ─── Validation ─────────────────────────────────────────────────────────────

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (formData.classNumber === '') newErrors.classNumber = 'Class number is required.';
    if (!formData.section) newErrors.section = 'Section is required.';
    if (formData.fees === '') newErrors.fees = 'Fees is required.';
    else if (Number(formData.fees) < 0) newErrors.fees = 'Fees must be 0 or greater.';
    
    if (formData.assignments.length === 0) {
      newErrors.assignments = 'Add at least one subject and teacher.';
    } else {
      const incomplete = formData.assignments.find(a => !a.subject.trim() || !a.teacherId);
      if (incomplete) {
        newErrors.assignments = 'Please fill out all Subject Names and select a Teacher for each.';
      }

      // Check for duplicate subject names in the form
      const subjectNames = formData.assignments.map(a => a.subject.trim().toLowerCase());
      const uniqueSubjects = new Set(subjectNames);
      if (uniqueSubjects.size !== subjectNames.length) {
        newErrors.assignments = 'Duplicate subject names are not allowed within the same class.';
      }
    }

    // Uniqueness check for class/section combo
    if (formData.classNumber !== '' && formData.section) {
      const duplicate = classes.find(
        (c) =>
          c.classNumber === Number(formData.classNumber) &&
          c.section === formData.section &&
          c.id !== editingId
      );
      if (duplicate)
        newErrors.classCombo = `Class ${formData.classNumber} - Section ${formData.section} already exists.`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // ─── Submit ─────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setFormLoading(true);
    try {
      const payload = {
        classNumber: Number(formData.classNumber),
        section: formData.section,
        fees: Number(formData.fees),
        subjects: formData.assignments.map(a => a.subject.trim()), // derived array for quick queries
        teacherAssignments: formData.assignments.map(({ subject, teacherId, teacherName }) => ({
          subject: subject.trim(),
          teacherId,
          teacherName,
        })),
      };

      if (editingId) {
        await updateDoc(doc(db, 'classes', editingId), payload);
      } else {
        await addDoc(collection(db, 'classes'), payload);
      }
      closeForm();
      await fetchClasses();
    } catch (error) {
      console.error('Error saving class:', error);
    } finally {
      setFormLoading(false);
    }
  };

  // ─── Edit / Delete ──────────────────────────────────────────────────────────

  const handleEdit = (cls: ClassData) => {
    const assignmentsRows = (cls.subjects || []).map(subjectName => {
      const t = (cls.teacherAssignments || []).find(a => a.subject === subjectName);
      return {
        id: crypto.randomUUID(),
        subject: subjectName,
        teacherId: t?.teacherId || '',
        teacherName: t?.teacherName || '',
      };
    });

    setFormData({
      classNumber: cls.classNumber,
      section: cls.section,
      fees: cls.fees,
      assignments: assignmentsRows.length > 0 ? assignmentsRows : [{ id: crypto.randomUUID(), subject: '', teacherId: '', teacherName: '' }],
    });
    setEditingId(cls.id);
    setErrors({});
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this class?')) return;
    try {
      await deleteDoc(doc(db, 'classes', id));
      fetchClasses();
    } catch (error) {
      console.error('Error deleting class:', error);
    }
  };

  const openNewForm = () => {
    setFormData({
      ...EMPTY_FORM,
      assignments: [{ id: crypto.randomUUID(), subject: '', teacherId: '', teacherName: '' }] // start with 1 empty row
    });
    setEditingId(null);
    setErrors({});
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setErrors({});
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="dashboard-page relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fade-in">
        <div>
          <h1 className="heading-primary">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-8 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
              Active Classes
            </div>
          </h1>
          <p className="text-muted mt-2 ml-4">Establish and organize school curriculum and rooms.</p>
        </div>
        {!isFormOpen && (
          <button onClick={openNewForm} className="btn-primary group !bg-emerald-600 hover:!bg-emerald-500 !shadow-emerald-500/20">
            <span className="mr-2 group-hover:rotate-90 transition-transform">➕</span> Create Class
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="saas-card p-8 mb-10 animate-slide-down border-t-4 border-t-emerald-500">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-bold text-white">
              {editingId ? 'Edit Class' : 'Create New Class'}
            </h2>
            <button onClick={closeForm} type="button" className="btn-icon">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="saas-label">Class Year *</label>
                <select
                  value={formData.classNumber}
                  onChange={(e) => {
                    setFormData({ ...formData, classNumber: e.target.value ? Number(e.target.value) : '' });
                    setErrors((err) => ({ ...err, classNumber: '', classCombo: '' }));
                  }}
                  className={`saas-input appearance-none focus:border-emerald-500 focus:ring-emerald-500/20 ${errors.classNumber || errors.classCombo ? 'border-red-500/60' : ''}`}
                >
                  <option value="">Select Year</option>
                  {CLASS_NUMBERS.map((n) => (
                    <option key={n} value={n}>Class {n}</option>
                  ))}
                </select>
                {errors.classNumber && <p className="mt-1.5 text-xs text-red-400">{errors.classNumber}</p>}
              </div>

              <div>
                <label className="saas-label">Section *</label>
                <select
                  value={formData.section}
                  onChange={(e) => {
                    setFormData({ ...formData, section: e.target.value });
                    setErrors((err) => ({ ...err, section: '', classCombo: '' }));
                  }}
                  className={`saas-input appearance-none focus:border-emerald-500 focus:ring-emerald-500/20 ${errors.section || errors.classCombo ? 'border-red-500/60' : ''}`}
                >
                  <option value="">Select Section</option>
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>Section {s}</option>
                  ))}
                </select>
                {errors.section && <p className="mt-1.5 text-xs text-red-400">{errors.section}</p>}
              </div>

              <div>
                <label className="saas-label">Fees (₹) *</label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 5000"
                  value={formData.fees}
                  onChange={(e) => {
                    setFormData({ ...formData, fees: e.target.value === '' ? '' : Number(e.target.value) });
                    setErrors((err) => ({ ...err, fees: '' }));
                  }}
                  className={`saas-input focus:border-emerald-500 focus:ring-emerald-500/20 ${errors.fees ? 'border-red-500/60' : ''}`}
                />
                {errors.fees && <p className="mt-1.5 text-xs text-red-400">{errors.fees}</p>}
              </div>
            </div>

            {errors.classCombo && (
              <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                <span className="text-lg">⚠️</span>
                {errors.classCombo}
              </div>
            )}

            <div className="pt-4 border-t border-slate-700/50">
              <div className="flex justify-between items-end mb-4">
                <label className="saas-label mb-0">Custom Subjects & Teachers *</label>
                <button 
                  type="button" 
                  onClick={addAssignmentRow} 
                  className="btn-ghost !px-3 !py-1.5 text-xs font-semibold text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/10"
                >
                  + Add Subject
                </button>
              </div>
              
              <div className="space-y-3">
                {formData.assignments.length === 0 ? (
                  <div className="text-center p-6 border-2 border-dashed border-slate-700/50 rounded-xl text-slate-500 text-sm bg-slate-800/20">
                    No subjects added yet. Click &quot;Add Subject&quot; to begin designing the curriculum.
                  </div>
                ) : (
                  formData.assignments.map((assignment) => (
                    <div key={assignment.id} className="flex flex-col sm:flex-row gap-3 items-start sm:items-center bg-slate-900/60 border border-slate-700/60 rounded-xl p-3 relative group focus-within:border-emerald-500/50 focus-within:bg-slate-900 transition-colors">
                      
                      <div className="flex-[0.8] w-full">
                        <input 
                          type="text" 
                          placeholder="Subject Name (e.g. Adv. Physics)"
                          value={assignment.subject}
                          onChange={e => updateAssignment(assignment.id, 'subject', e.target.value)}
                          className="saas-input !py-2.5 text-sm focus:border-emerald-500 focus:ring-emerald-500/20"
                        />
                      </div>
                      
                      <div className="flex-1 w-full">
                        <select
                          value={assignment.teacherId}
                          onChange={e => updateAssignment(assignment.id, 'teacherId', e.target.value)}
                          className="saas-input !py-2.5 text-sm appearance-none focus:border-emerald-500 focus:ring-emerald-500/20 bg-slate-800"
                        >
                          <option value="">— Select Any Teacher —</option>
                          {teacherFetchStatus === 'loading' && <option disabled>Loading teachers...</option>}
                          {teacherOptions.map(t => (
                            <option key={t.id} value={t.id}>{t.name} (Dept: {t.subject})</option>
                          ))}
                        </select>
                      </div>
                      
                      <button 
                        type="button" 
                        onClick={() => removeAssignment(assignment.id)}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors absolute sm:relative right-2 top-2 sm:right-0 sm:top-0 h-10 w-10 flex items-center justify-center shrink-0 border border-transparent hover:border-red-500/20"
                        title="Remove Subject"
                      >
                        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  ))
                )}
                {errors.assignments && <p className="mt-3 text-sm text-red-400 font-medium flex items-center gap-2"><span>⚠️</span> {errors.assignments}</p>}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-slate-700/50">
              <button type="button" onClick={closeForm} className="btn-ghost">Cancel</button>
              <button
                type="submit"
                disabled={formLoading}
                className="btn-primary min-w-[140px] !bg-emerald-600 hover:!bg-emerald-500 !shadow-emerald-500/20"
              >
                {formLoading
                  ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                  : editingId ? 'Update Class' : 'Create Class'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20 animate-pulse">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-emerald-500 animate-spin" />
        </div>
      ) : classes.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 animate-slide-up delay-100">
          {classes.map((cls) => (
            <div
              key={cls.id}
              className="saas-card p-6 flex flex-col saas-card-hover group border-l-4 border-l-emerald-500/50 hover:border-l-emerald-500"
            >
              <div className="flex justify-between items-start mb-6 border-b border-slate-700/50 pb-4">
                <div>
                  <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                    Class {cls.classNumber} <span className="text-slate-500 font-normal ml-1">Sec {cls.section}</span>
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">{cls.subjects?.length ?? 0} subject(s)</p>
                </div>
                <div className="bg-slate-900 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-400 border border-slate-700/50 shadow-inner">
                  ₹{cls.fees?.toLocaleString()}
                </div>
              </div>

              {cls.teacherAssignments && cls.teacherAssignments.length > 0 ? (
                <div className="space-y-2 flex-1 mb-6 mt-2">
                  {cls.teacherAssignments.map((a, i) => (
                    <div key={i} className="flex items-center justify-between text-sm bg-slate-900/40 px-3 py-2 rounded-lg border border-white/5">
                      <span className="text-emerald-400/80 font-medium truncate shrink min-w-0 pr-3">{a.subject}</span>
                      <span className="text-slate-300 shrink-0 text-right">{a.teacherName}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 text-sm text-slate-500 italic mb-6">No subjects configured.</div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-700/50 mt-auto">
                <button
                  onClick={() => handleEdit(cls)}
                  className="btn-ghost !px-4 !py-1.5 text-sm hover:text-emerald-400 hover:bg-emerald-500/10 hover:border hover:border-emerald-500/20"
                >
                  Edit structure
                </button>
                <button
                  onClick={() => handleDelete(cls.id)}
                  className="btn-danger text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="saas-card p-12 text-center animate-slide-up delay-100 border-dashed border-2 border-slate-700 bg-transparent">
          <div className="text-6xl mb-4 grayscale opacity-50">🏫</div>
          <h3 className="text-xl font-bold text-white mb-2">No classes found</h3>
          <p className="text-slate-400 mb-6 max-w-sm mx-auto">Get started by creating the first class for the semester.</p>
          <button onClick={openNewForm} className="btn-primary !bg-emerald-600">Create Class</button>
        </div>
      )}
    </div>
  );
}
