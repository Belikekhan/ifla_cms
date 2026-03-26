'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface Student {
  id: string;
  name: string;
  grade: string;
  fatherName: string;
  address: string;
  rollNumber: string;
  phone: string;
  depositedFees?: number;
}

interface ClassOption {
  id: string;
  classNumber: number;
  section: string;
  fees: number;
}

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [classesList, setClassesList] = useState<ClassOption[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);

  const [formData, setFormData] = useState({ 
    name: '', 
    grade: '', 
    fatherName: '', 
    address: '', 
    rollNumber: '', 
    phone: '',
    depositedFees: 0
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchStudents();
    fetchClasses();
  }, []);

  async function fetchClasses() {
    try {
      const q = query(collection(db, 'classes'), orderBy('classNumber'));
      const snapshot = await getDocs(q);
      const data: ClassOption[] = [];
      snapshot.forEach((d) => data.push({ id: d.id, ...d.data() } as ClassOption));
      setClassesList(data);
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  }

  async function fetchStudents() {
    try {
      setLoading(true);
      const q = query(collection(db, 'students'), orderBy('name'));
      const querySnapshot = await getDocs(q);
      const data: Student[] = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Student);
      });
      setStudents(data);
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const payload = {
        name: formData.name,
        grade: formData.grade,
        fatherName: formData.fatherName,
        address: formData.address,
        rollNumber: formData.rollNumber,
        phone: formData.phone,
        // we intentionally do NOT update depositedFees here so admins can't manually overwrite it arbitrarily
      };
      
      if (editingId) {
        await updateDoc(doc(db, 'students', editingId), payload);
      } else {
        // new students start with 0 deposited fees
        await addDoc(collection(db, 'students'), { ...payload, depositedFees: 0 });
      }
      setFormData({ name: '', grade: '', fatherName: '', address: '', rollNumber: '', phone: '', depositedFees: 0 });
      setIsFormOpen(false);
      setEditingId(null);
      await fetchStudents();
    } catch (error) {
      console.error("Error saving student:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (student: Student) => {
    setFormData({ 
      name: student.name, 
      grade: student.grade, 
      fatherName: student.fatherName || '', 
      address: student.address || '', 
      rollNumber: student.rollNumber || '', 
      phone: student.phone,
      depositedFees: student.depositedFees || 0
    });
    setEditingId(student.id);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this student?")) {
      try {
        await deleteDoc(doc(db, 'students', id));
        fetchStudents();
      } catch (error) {
        console.error("Error deleting student:", error);
      }
    }
  };

  const openNewForm = () => {
    setFormData({ name: '', grade: '', fatherName: '', address: '', rollNumber: '', phone: '', depositedFees: 0 });
    setEditingId(null);
    setIsFormOpen(true);
  };

  return (
    <div className="dashboard-page relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fade-in">
        <div>
          <h1 className="heading-primary">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-8 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)]"></div>
              Students Directory
            </div>
          </h1>
          <p className="text-muted mt-2 ml-4">Manage and track all enrolled students across the organization.</p>
        </div>
        {!isFormOpen && (
          <button onClick={openNewForm} className="btn-primary group">
            <span className="mr-2 group-hover:rotate-90 transition-transform">➕</span> Add Student
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="saas-card p-8 mb-10 animate-slide-down border-t-4 border-t-indigo-500 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white">{editingId ? 'Edit Student Details' : 'Add New Student'}</h2>
            <button onClick={() => setIsFormOpen(false)} className="btn-icon bg-slate-800 hover:bg-slate-700">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="saas-label">Full Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="saas-input" placeholder="e.g. Jane Doe" />
            </div>
            <div>
              <label className="saas-label">Class</label>
              <select required value={formData.grade} onChange={e => setFormData({...formData, grade: e.target.value})} className="saas-input appearance-none bg-slate-900">
                <option value="" disabled>Select Class</option>
                {classesList.map((c) => (
                  <option key={c.id} value={`Class ${c.classNumber} - ${c.section}`}>
                    Class {c.classNumber} - {c.section}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="saas-label">Roll Number</label>
              <input type="text" required value={formData.rollNumber} onChange={e => setFormData({...formData, rollNumber: e.target.value})} className="saas-input" placeholder="e.g. 1042" />
            </div>
            <div>
              <label className="saas-label">Father&apos;s Name</label>
              <input type="text" required value={formData.fatherName} onChange={e => setFormData({...formData, fatherName: e.target.value})} className="saas-input" placeholder="e.g. John Doe Sr." />
            </div>
            <div>
              <label className="saas-label">Address</label>
              <input type="text" required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="saas-input" placeholder="123 Main St" />
            </div>
            <div>
              <label className="saas-label">Phone Number</label>
              <input type="tel" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="saas-input" placeholder="(555) 123-4567" />
            </div>

            {/* Read Only Fees display for editing */}
            {editingId && (
              <div className="md:col-span-2 mt-2 p-5 bg-slate-900/60 rounded-xl border border-slate-700/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 block">Total Deposited Fees</label>
                  <div className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                    <span className="text-emerald-500">₹</span> {formData.depositedFees.toLocaleString()}
                  </div>
                </div>
                <button 
                  type="button" 
                  onClick={() => router.push(`/fees?search=${encodeURIComponent(formData.name)}`)} 
                  className="btn-ghost !px-4 !py-2 text-sm text-indigo-400 border border-indigo-500/30 hover:bg-indigo-500/10 shadow-sm"
                >
                  View Transactions →
                </button>
              </div>
            )}
            
            <div className="md:col-span-2 flex justify-end gap-3 mt-4 pt-6 border-t border-slate-700/50">
              <button type="button" onClick={() => setIsFormOpen(false)} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={formLoading} className="btn-primary min-w-[140px]">
                {formLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div> : 'Save Student'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20 animate-pulse">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-indigo-500 animate-spin"></div>
        </div>
      ) : students.length > 0 ? (
        <div className="saas-table-container animate-slide-up delay-100 min-h-[400px]">
          <table className="saas-table w-full">
            <thead>
              <tr>
                <th className="saas-th">Name & Father</th>
                <th className="saas-th">Class</th>
                <th className="saas-th">Roll No.</th>
                <th className="saas-th">Fees Deposited</th>
                <th className="saas-th">Contact Info</th>
                <th className="saas-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => {
                // Calculate fee badge styling
                const studentClass = classesList.find(c => `Class ${c.classNumber} - ${c.section}` === student.grade || student.grade.includes(String(c.classNumber)));
                const classFee = studentClass?.fees || 0;
                const deposited = student.depositedFees || 0;
                const isPaid = classFee > 0 && deposited >= classFee;
                const isPartial = deposited > 0 && deposited < classFee;
                // const isNone = deposited === 0;

                return (
                  <tr key={student.id} className="saas-tr group">
                    <td className="saas-td">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md shrink-0">
                          {student.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white group-hover:text-indigo-400 transition-colors truncate">{student.name}</div>
                          <div className="text-xs text-slate-500 truncate">D/O, S/O: {student.fatherName}</div>
                        </div>
                      </div>
                    </td>
                    <td className="saas-td">
                      <span className="badge-indigo whitespace-nowrap">{student.grade}</span>
                    </td>
                    <td className="saas-td text-white font-semibold">
                      {student.rollNumber}
                    </td>
                    <td className="saas-td">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide whitespace-nowrap ${
                        isPaid ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        isPartial ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        ₹ {deposited.toLocaleString()}
                      </span>
                    </td>
                    <td className="saas-td">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 text-slate-300 text-xs">
                          <span className="text-slate-500">🏠</span> <span className="truncate max-w-[150px]" title={student.address}>{student.address}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-xs whitespace-nowrap">
                          <span className="text-slate-500">📞</span> {student.phone}
                        </div>
                      </div>
                    </td>
                    <td className="saas-td text-right">
                      <div className="flex justify-end gap-2 opacity-100 xl:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleEdit(student)} className="btn-ghost !px-3 !py-1 text-xs">Edit</button>
                        <button onClick={() => handleDelete(student.id)} className="btn-danger text-xs">Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="saas-card p-12 text-center animate-slide-up delay-100 border-dashed border-2 border-slate-700 bg-transparent">
          <div className="text-6xl mb-4 grayscale opacity-50">👨‍🎓</div>
          <h3 className="text-xl font-bold text-white mb-2">No students found</h3>
          <p className="text-slate-400 mb-6 max-w-sm mx-auto">Get started by adding your first student to the system.</p>
          <button onClick={openNewForm} className="btn-primary">Add Student</button>
        </div>
      )}
    </div>
  );
}
