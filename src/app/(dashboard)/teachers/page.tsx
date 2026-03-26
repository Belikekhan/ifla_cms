'use client';

import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface Teacher {
  id: string;
  name: string;
  subject: string;
  email: string;
  phone: string;
  joinDate: string;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);

  const [formData, setFormData] = useState({ name: '', subject: '', email: '', phone: '', joinDate: '' });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchTeachers();
  }, []);

  async function fetchTeachers() {
    try {
      setLoading(true);
      const q = query(collection(db, 'teachers'), orderBy('name'));
      const querySnapshot = await getDocs(q);
      const data: Teacher[] = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Teacher);
      });
      setTeachers(data);
    } catch (error) {
      console.error("Error fetching teachers:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'teachers', editingId), formData);
      } else {
        await addDoc(collection(db, 'teachers'), formData);
      }
      setFormData({ name: '', subject: '', email: '', phone: '', joinDate: '' });
      setIsFormOpen(false);
      setEditingId(null);
      await fetchTeachers();
    } catch (error) {
      console.error("Error saving teacher:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (teacher: Teacher) => {
    setFormData({ name: teacher.name, subject: teacher.subject, email: teacher.email, phone: teacher.phone, joinDate: teacher.joinDate });
    setEditingId(teacher.id);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this teacher?")) {
      try {
        await deleteDoc(doc(db, 'teachers', id));
        fetchTeachers();
      } catch (error) {
        console.error("Error deleting teacher:", error);
      }
    }
  };

  const openNewForm = () => {
    setFormData({ name: '', subject: '', email: '', phone: '', joinDate: new Date().toISOString().split('T')[0] });
    setEditingId(null);
    setIsFormOpen(true);
  };

  return (
    <div className="dashboard-page relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fade-in">
        <div>
          <h1 className="heading-primary">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-8 bg-cyan-500 rounded-full shadow-[0_0_10px_rgba(6,182,212,0.8)]"></div>
              Teachers Roster
            </div>
          </h1>
          <p className="text-muted mt-2 ml-4">Manage academic staff and departmental assignments.</p>
        </div>
        {!isFormOpen && (
          <button onClick={openNewForm} className="btn-primary group !bg-cyan-600 hover:!bg-cyan-500 !shadow-cyan-500/20">
            <span className="mr-2 group-hover:rotate-90 transition-transform">➕</span> Add Teacher
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="saas-card p-8 mb-10 animate-slide-down border-t-4 border-t-cyan-500">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white">{editingId ? 'Edit Teacher' : 'Add New Teacher'}</h2>
            <button onClick={() => setIsFormOpen(false)} className="btn-icon">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="saas-label">Full Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="saas-input focus:border-cyan-500 focus:ring-cyan-500/20" placeholder="e.g. Dr. John Smith" />
            </div>
            <div>
              <label className="saas-label">Subject Dept</label>
              <select required value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="saas-input appearance-none focus:border-cyan-500 focus:ring-cyan-500/20">
                <option value="" disabled>Select Department</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="English">English</option>
                <option value="History">History</option>
                <option value="Physical Education">Physical Education</option>
                <option value="Computer Science">Computer Science</option>
              </select>
            </div>
            <div>
              <label className="saas-label">Email Address</label>
              <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="saas-input focus:border-cyan-500 focus:ring-cyan-500/20" placeholder="teacher@school.com" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="saas-label">Phone</label>
                <input type="tel" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="saas-input focus:border-cyan-500 focus:ring-cyan-500/20" placeholder="(555) 000-0000" />
              </div>
              <div>
                <label className="saas-label">Join Date</label>
                <input type="date" required value={formData.joinDate} onChange={e => setFormData({...formData, joinDate: e.target.value})} className="saas-input focus:border-cyan-500 focus:ring-cyan-500/20" />
              </div>
            </div>
            
            <div className="md:col-span-2 flex justify-end gap-3 mt-4 pt-6 border-t border-slate-700/50">
              <button type="button" onClick={() => setIsFormOpen(false)} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={formLoading} className="btn-primary min-w-[120px] !bg-cyan-600 hover:!bg-cyan-500 !shadow-cyan-500/20">
                {formLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Save Teacher'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20 animate-pulse">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-cyan-500 animate-spin"></div>
        </div>
      ) : teachers.length > 0 ? (
        <div className="saas-table-container animate-slide-up delay-100">
          <table className="saas-table">
            <thead>
              <tr>
                <th className="saas-th">Educator</th>
                <th className="saas-th">Department</th>
                <th className="saas-th">Contact Info</th>
                <th className="saas-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((teacher) => (
                <tr key={teacher.id} className="saas-tr group">
                  <td className="saas-td">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold shadow-md">
                          {teacher.name.charAt(0)}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-800 rounded-full"></div>
                      </div>
                      <div>
                        <div className="font-bold text-white group-hover:text-cyan-400 transition-colors">{teacher.name}</div>
                        <div className="text-xs text-slate-500 border border-slate-700 inline-block px-1.5 rounded mt-0.5">Joined {teacher.joinDate}</div>
                      </div>
                    </div>
                  </td>
                  <td className="saas-td">
                    <span className="badge-cyan">{teacher.subject}</span>
                  </td>
                  <td className="saas-td">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-slate-300">
                        <span className="text-slate-500">✉️</span> {teacher.email}
                      </div>
                      <div className="flex items-center gap-2 text-slate-400 text-xs">
                        <span className="text-slate-500">📞</span> {teacher.phone}
                      </div>
                    </div>
                  </td>
                  <td className="saas-td text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEdit(teacher)} className="btn-ghost !px-3 !py-1 text-xs hover:text-cyan-400">Edit</button>
                      <button onClick={() => handleDelete(teacher.id)} className="btn-danger text-xs">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="saas-card p-12 text-center animate-slide-up delay-100 border-dashed border-2 border-slate-700 bg-transparent">
          <div className="text-6xl mb-4 grayscale opacity-50">👨‍🏫</div>
          <h3 className="text-xl font-bold text-white mb-2">No teachers found</h3>
          <p className="text-slate-400 mb-6 max-w-sm mx-auto">Get started by adding academic staff to your organization.</p>
          <button onClick={openNewForm} className="btn-primary !bg-cyan-600">Add Teacher</button>
        </div>
      )}
    </div>
  );
}
