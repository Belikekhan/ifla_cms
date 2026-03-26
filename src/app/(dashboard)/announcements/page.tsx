'use client';

import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface Announcement {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  priority: 'Low' | 'Medium' | 'High';
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);

  const [formData, setFormData] = useState<{ title: string; body: string; priority: 'Low' | 'Medium' | 'High' }>({ title: '', body: '', priority: 'Medium' });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  async function fetchAnnouncements() {
    try {
      setLoading(true);
      const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const data: Announcement[] = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Announcement);
      });
      setAnnouncements(data);
    } catch (error) {
      console.error("Error fetching announcements:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'announcements', editingId), formData);
      } else {
        await addDoc(collection(db, 'announcements'), {
          ...formData,
          createdAt: new Date().toISOString(),
        });
      }
      setFormData({ title: '', body: '', priority: 'Medium' });
      setIsFormOpen(false);
      setEditingId(null);
      await fetchAnnouncements();
    } catch (error) {
      console.error("Error saving announcement:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (ann: Announcement) => {
    setFormData({ title: ann.title, body: ann.body, priority: ann.priority });
    setEditingId(ann.id);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this announcement?")) {
      try {
        await deleteDoc(doc(db, 'announcements', id));
        fetchAnnouncements();
      } catch (error) {
        console.error("Error deleting announcement:", error);
      }
    }
  };

  const openNewForm = () => {
    setFormData({ title: '', body: '', priority: 'Medium' });
    setEditingId(null);
    setIsFormOpen(true);
  };

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'High': return 'badge-red';
      case 'Medium': return 'badge-amber';
      case 'Low': return 'badge-emerald';
      default: return 'badge-indigo';
    }
  };

  return (
    <div className="dashboard-page relative max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fade-in">
        <div>
          <h1 className="heading-primary">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-8 bg-amber-500 rounded-full shadow-[0_0_10px_rgba(245,158,11,0.8)]"></div>
              School Announcements
            </div>
          </h1>
          <p className="text-muted mt-2 ml-4">Publish and view wide-scale priority notices.</p>
        </div>
        {!isFormOpen && (
          <button onClick={openNewForm} className="btn-primary group !bg-amber-600 hover:!bg-amber-500 !shadow-amber-500/20">
            <span className="mr-2 group-hover:scale-125 transition-transform">📢</span> Post Update
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="saas-card p-8 mb-10 animate-slide-down border-t-4 border-t-amber-500">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white">{editingId ? 'Edit Announcement' : 'New Announcement'}</h2>
            <button onClick={() => setIsFormOpen(false)} className="btn-icon">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-3">
                <label className="saas-label">Title / Headline</label>
                <input type="text" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="saas-input focus:border-amber-500 focus:ring-amber-500/20" placeholder="e.g. Schedule Change for Friday" />
              </div>
              <div>
                <label className="saas-label">Priority Level</label>
                <select required value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value as 'Low' | 'Medium' | 'High'})} className="saas-input appearance-none focus:border-amber-500 focus:ring-amber-500/20">
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High Priority</option>
                </select>
              </div>
            </div>
            
            <div>
              <label className="saas-label">Announcement Body</label>
              <textarea required rows={5} value={formData.body} onChange={e => setFormData({...formData, body: e.target.value})} className="saas-input w-full resize-none focus:border-amber-500 focus:ring-amber-500/20 font-sans" placeholder="Write the details of the announcement here..." />
            </div>
            
            <div className="flex justify-end gap-3 mt-4 pt-6 border-t border-slate-700/50">
              <button type="button" onClick={() => setIsFormOpen(false)} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={formLoading} className="btn-primary min-w-[120px] !bg-amber-600 hover:!bg-amber-500 !shadow-amber-500/20">
                {formLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Publish'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20 animate-pulse">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-amber-500 animate-spin"></div>
        </div>
      ) : announcements.length > 0 ? (
        <div className="flex flex-col gap-5 animate-slide-up delay-100">
          {announcements.map((ann) => (
            <div key={ann.id} className="saas-card p-6 md:p-8 saas-card-hover group border-l-4 border-l-amber-500/20 hover:border-l-amber-500 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none group-hover:scale-150 transition-transform duration-700"></div>
              
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-3">
                    <span className={getPriorityColor(ann.priority)}>{ann.priority} Priority</span>
                    <span className="text-xs text-slate-500 font-medium">Published: {new Date(ann.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3 tracking-tight group-hover:text-amber-400 transition-colors">{ann.title}</h3>
                  <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{ann.body}</p>
                </div>
                
                <div className="flex flex-row md:flex-col justify-end gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleEdit(ann)} className="btn-ghost !px-4 !py-2 hover:text-amber-400 hover:bg-amber-500/10 hover:border hover:border-amber-500/20">Edit</button>
                  <button onClick={() => handleDelete(ann.id)} className="btn-danger">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="saas-card p-12 text-center animate-slide-up delay-100 border-dashed border-2 border-slate-700 bg-transparent">
          <div className="text-6xl mb-4 grayscale opacity-50">📢</div>
          <h3 className="text-xl font-bold text-white mb-2">No announcements found</h3>
          <p className="text-slate-400 mb-6 max-w-sm mx-auto">There are no updates to show at this time.</p>
          <button onClick={openNewForm} className="btn-primary !bg-amber-600">Post Update</button>
        </div>
      )}
    </div>
  );
}
