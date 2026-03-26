'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
  updateDoc,
  increment,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Download, Search, FileText, Trash2, Wallet } from 'lucide-react';
import jsPDF from 'jspdf';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface StudentOption {
  id: string;
  name: string;
  grade: string;
  depositedFees?: number;
}

interface ClassData {
  id: string;
  classNumber: number;
  section: string;
  fees: number;
}

interface FeeTransaction {
  id: string;
  studentId: string;
  studentName: string;
  grade: string;
  amountPaid: number;
  amountDue: number;
  paymentDate: string;
  paymentMethod: "Cash" | "Online" | "Cheque";
  status: "Paid" | "Partial" | "Pending";
  receiptNumber: string;
  createdAt: Timestamp;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FeesPage() {
  const [transactions, setTransactions] = useState<FeeTransaction[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Form State
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [amountPaid, setAmountPaid] = useState<number | ''>('');
  const [amountDue, setAmountDue] = useState<number | ''>('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Online" | "Cheque">('Cash');

  // Filter State
  const [filterStatus, setFilterStatus] = useState<"All" | "Paid" | "Partial" | "Pending">("All");
  const [filterClass, setFilterClass] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Search filter pre-fill from URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('search')) {
        setSearchQuery(params.get('search')!);
      }
    }
  }, []);

  // ─── Data Fetching ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchInitialData() {
    setLoading(true);
    try {
      await Promise.all([fetchTransactions(), fetchStudents(), fetchClasses()]);
    } catch (err) {
      console.error("Error fetching fee data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTransactions() {
    const q = query(collection(db, 'feeTransactions'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const data: FeeTransaction[] = [];
    snapshot.forEach((d) => data.push({ id: d.id, ...d.data() } as FeeTransaction));
    setTransactions(data);
  }

  async function fetchStudents() {
    const q = query(collection(db, 'students'), orderBy('name'));
    const snapshot = await getDocs(q);
    const data: StudentOption[] = [];
    snapshot.forEach((d) => data.push({ id: d.id, ...d.data() } as StudentOption));
    setStudents(data);
  }

  async function fetchClasses() {
    const snapshot = await getDocs(collection(db, 'classes'));
    const data: ClassData[] = [];
    snapshot.forEach((d) => data.push({ id: d.id, ...d.data() } as ClassData));
    setClasses(data);
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleStudentSelect = (studentId: string) => {
    setSelectedStudentId(studentId);
    if (!studentId) {
      setAmountDue('');
      return;
    }
    const student = students.find((s) => s.id === studentId);
    if (student) {
      // Cross reference class fees
      const studentClass = classes.find(c => `Class ${c.classNumber} - ${c.section}` === student.grade || student.grade.includes(String(c.classNumber)));
      if (studentClass) {
        setAmountDue(studentClass.fees);
      } else {
        setAmountDue('');
      }
    }
  };

  const getCalculatedStatus = (paid: number, due: number) => {
    if (paid >= due) return "Paid";
    if (paid > 0 && paid < due) return "Partial";
    return "Pending";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || amountPaid === '' || amountDue === '') return;

    setFormLoading(true);
    setSuccessMessage('');
    try {
      const student = students.find((s) => s.id === selectedStudentId);
      if (!student) throw new Error("Student not found");

      const paid = Number(amountPaid);
      const due = Number(amountDue);
      const status = getCalculatedStatus(paid, due);
      const receiptNumber = `RCP-${Date.now()}`;

      const payload = {
        studentId: student.id,
        studentName: student.name,
        grade: student.grade,
        amountPaid: paid,
        amountDue: due,
        paymentDate,
        paymentMethod,
        status,
        receiptNumber,
        createdAt: Timestamp.now(),
      };

      // Add transaction
      await addDoc(collection(db, 'feeTransactions'), payload);

      // Update student's depositedFees
      const studentRef = doc(db, 'students', student.id);
      await updateDoc(studentRef, {
        depositedFees: increment(paid)
      });

      setSuccessMessage(`Payment recorded successfully! Receipt: ${receiptNumber}`);
      
      // Reset form
      setSelectedStudentId('');
      setAmountPaid('');
      setAmountDue('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentMethod('Cash');

      // Refresh Data
      await fetchInitialData();
    } catch (err) {
      console.error("Error saving payment:", err);
    } finally {
      setFormLoading(false);
      setTimeout(() => setSuccessMessage(''), 5000);
    }
  };

  const handleDelete = async (tx: FeeTransaction) => {
    if (!confirm(`Delete receipt ${tx.receiptNumber}? This will reverse the amount from the student's total deposited fees.`)) return;
    try {
      await deleteDoc(doc(db, 'feeTransactions', tx.id));
      const studentRef = doc(db, 'students', tx.studentId);
      await updateDoc(studentRef, {
        depositedFees: increment(-tx.amountPaid)
      });
      fetchInitialData();
    } catch (err) {
      console.error("Error deleting transaction", err);
    }
  };

  // ─── Export & PDF ───────────────────────────────────────────────────────────

  const exportCSV = () => {
    const headers = ['Receipt No', 'Student', 'Class', 'Amount Paid', 'Amount Due', 'Method', 'Status', 'Date'];
    const rows = filteredTransactions.map(tx => [
      tx.receiptNumber,
      tx.studentName,
      tx.grade,
      tx.amountPaid.toString(),
      tx.amountDue.toString(),
      tx.paymentMethod,
      tx.status,
      tx.paymentDate
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fees-export-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadPDF = (tx: FeeTransaction) => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text('SchoolCMS', 105, 20, { align: 'center' });
    doc.setFontSize(16);
    doc.text('Fee Receipt', 105, 30, { align: 'center' });
    
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    doc.setFontSize(12);
    doc.text(`Receipt No: ${tx.receiptNumber}`, 20, 50);
    doc.text(`Date: ${new Date(tx.paymentDate).toLocaleDateString()}`, 140, 50);
    
    doc.text(`Student Name: ${tx.studentName}`, 20, 70);
    doc.text(`Class: ${tx.grade}`, 140, 70);
    
    doc.setFillColor(240, 240, 240);
    doc.rect(20, 85, 170, 10, 'F');
    doc.setFontSize(10);
    doc.text('DESCRIPTION', 22, 92);
    doc.text('AMOUNT', 160, 92);
    
    doc.setFontSize(12);
    doc.text('Total Fees Due / Assigned', 20, 110);
    doc.text(`Rs. ${tx.amountDue.toLocaleString()}`, 160, 110);
    
    doc.text('Amount Paid', 20, 120);
    doc.text(`Rs. ${tx.amountPaid.toLocaleString()}`, 160, 120);
    
    doc.line(20, 130, 190, 130);
    
    doc.text(`Payment Method: ${tx.paymentMethod}`, 20, 140);
    doc.text(`Status: ${tx.status}`, 20, 150);
    
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text('Generated by SchoolCMS Management Portal', 105, 280, { align: 'center' });
    
    doc.save(`${tx.receiptNumber}.pdf`);
  };

  // ─── Filtering & Stats ──────────────────────────────────────────────────────

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const matchStatus = filterStatus === 'All' || tx.status === filterStatus;
      const matchClass = filterClass === 'All' || tx.grade === filterClass;
      const matchSearch = tx.studentName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          tx.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchClass && matchSearch;
    });
  }, [transactions, filterStatus, filterClass, searchQuery]);

  const uniqueClasses = Array.from(new Set(transactions.map(t => t.grade)));

  const totalCollected = transactions.reduce((acc, curr) => acc + curr.amountPaid, 0);
  const totalPending = transactions.reduce((acc, curr) => {
    if (curr.status !== 'Paid') return acc + (curr.amountDue - curr.amountPaid);
    return acc;
  }, 0);

  const selectedStudentObj = students.find(s => s.id === selectedStudentId);

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="dashboard-page relative">
      <div className="mb-8">
        <h1 className="heading-primary">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-8 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
            Fee Management
          </div>
        </h1>
        <p className="text-muted mt-2 ml-4">Process fee collections, generate receipts, and track dues.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-slide-down">
        <div className="saas-card p-6 border-l-4 border-l-emerald-500 bg-gradient-to-br from-slate-900 to-slate-800">
          <p className="text-sm font-medium text-slate-400 mb-1">Total Collected</p>
          <p className="text-3xl font-bold text-emerald-400">₹{totalCollected.toLocaleString()}</p>
        </div>
        <div className="saas-card p-6 border-l-4 border-l-amber-500 bg-gradient-to-br from-slate-900 to-slate-800">
          <p className="text-sm font-medium text-slate-400 mb-1">Pending Dues</p>
          <p className="text-3xl font-bold text-amber-400">₹{totalPending.toLocaleString()}</p>
        </div>
        <div className="saas-card p-6 border-l-4 border-l-indigo-500 bg-gradient-to-br from-slate-900 to-slate-800">
          <p className="text-sm font-medium text-slate-400 mb-1">Total Transactions</p>
          <p className="text-3xl font-bold text-indigo-400">{transactions.length}</p>
        </div>
      </div>

      {/* ADD FEE RECORD FORM */}
      <div className="saas-card p-6 mb-10 animate-fade-in border-t border-slate-800 shadow-xl">
        <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <span className="bg-indigo-500/20 text-indigo-400 p-1.5 rounded-lg"><Wallet className="w-5 h-5" /></span>
          Record New Payment
        </h2>
        
        {successMessage && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-sm font-medium">
            ✅ {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {/* Student Select */}
            <div className="lg:col-span-2">
              <label className="saas-label">Select Student *</label>
              <select 
                required 
                value={selectedStudentId} 
                onChange={(e) => handleStudentSelect(e.target.value)}
                className="saas-input appearance-none bg-slate-900 text-sm py-2.5"
              >
                <option value="">-- Start typing or select --</option>
                {/* Note: Native select works fine with native browser search on type */}
                {students.map(s => (
                  <option key={s.id} value={s.id}>{s.name} | {s.grade}</option>
                ))}
              </select>
              {selectedStudentObj && (
                <p className="text-[11px] mt-1.5 font-medium text-emerald-400/80 bg-emerald-500/10 inline-block px-2 py-0.5 rounded-md">
                  Already Deposited: ₹{selectedStudentObj.depositedFees?.toLocaleString() || 0}
                </p>
              )}
            </div>

            {/* Amount Paid */}
            <div>
              <label className="saas-label">Amount Paid (₹) *</label>
              <input 
                type="number" 
                required 
                min="0"
                value={amountPaid} 
                onChange={e => setAmountPaid(e.target.value ? Number(e.target.value) : '')}
                className="saas-input py-2.5" 
                placeholder="e.g. 2500" 
              />
            </div>

            {/* Amount Due (Calculated but editable) */}
            <div>
              <label className="saas-label">Total Semester/Class Fees *</label>
              <input 
                type="number" 
                required 
                min="0"
                value={amountDue} 
                onChange={e => setAmountDue(e.target.value ? Number(e.target.value) : '')}
                className="saas-input py-2.5" 
                placeholder="Auto-calculates" 
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="saas-label">Method *</label>
              <select 
                value={paymentMethod} 
                onChange={e => setPaymentMethod(e.target.value as "Cash" | "Online" | "Cheque")}
                className="saas-input appearance-none py-2.5 bg-slate-900"
              >
                <option value="Cash">Cash</option>
                <option value="Online">Online / UPI</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center pt-5 border-t border-slate-700/50">
            <div className="w-full sm:w-1/3 mb-4 sm:mb-0">
               <label className="saas-label text-xs mb-1">Payment Date</label>
               <input 
                  type="date" 
                  value={paymentDate} 
                  onChange={e => setPaymentDate(e.target.value)} 
                  className="saas-input !py-1.5 text-sm bg-slate-900 max-w-[200px]" 
                />
            </div>
            
            <button 
              type="submit" 
              disabled={formLoading} 
              className="btn-primary w-full sm:w-auto min-w-[160px] !bg-indigo-600 hover:!bg-indigo-500"
            >
              {formLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" /> : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>

      {/* TRANSACTIONS TABLE */}
      <div className="saas-card p-6 animate-slide-up delay-100 flex flex-col min-h-[400px]">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            Payment History
          </h2>
          
          {/* Filters & Export */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative flex-1 lg:w-48">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search name or RCP-..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="saas-input w-full pl-9 py-2 text-sm bg-slate-900"
              />
            </div>
            
            {/* Class Filter */}
            <select 
              value={filterClass} 
              onChange={e => setFilterClass(e.target.value)}
              className="saas-input appearance-none py-2 text-sm bg-slate-900 w-auto min-w-[120px]"
            >
              <option value="All">All Classes</option>
              {uniqueClasses.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            {/* Status Tabs */}
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700/50">
              {['All', 'Paid', 'Partial', 'Pending'].map(status => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status as "All" | "Paid" | "Partial" | "Pending")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    filterStatus === status 
                      ? 'bg-indigo-500/20 text-indigo-400' 
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <button onClick={exportCSV} className="btn-ghost !px-3 !py-2 text-xs flex items-center gap-2" title="Export to CSV">
              <Download className="w-4 h-4" /> Export
            </button>
          </div>
        </div>

        {/* Table layout */}
        <div className="saas-table-container flex-1">
          {loading ? (
            <div className="flex justify-center py-10 animate-pulse">
              <div className="w-8 h-8 rounded-full border-4 border-slate-700 border-t-indigo-500 animate-spin" />
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-12 text-center text-slate-500 italic text-sm border-2 border-dashed border-slate-800 rounded-xl">
              No transactions match your filters.
            </div>
          ) : (
            <table className="saas-table w-full">
              <thead>
                <tr>
                  <th className="saas-th">Receipt & Date</th>
                  <th className="saas-th">Student & Class</th>
                  <th className="saas-th">Amount Collected</th>
                  <th className="saas-th">Status</th>
                  <th className="saas-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="saas-tr group">
                    <td className="saas-td relative">
                      <div className="font-semibold text-slate-300">{tx.receiptNumber}</div>
                      <div className="text-xs text-slate-500">{new Date(tx.paymentDate).toLocaleDateString()}</div>
                    </td>
                    <td className="saas-td">
                      <div className="font-bold text-white group-hover:text-indigo-400 transition-colors">{tx.studentName}</div>
                      <div className="text-xs text-slate-400">{tx.grade}</div>
                    </td>
                    <td className="saas-td">
                      <div className="font-bold text-emerald-400">₹{tx.amountPaid.toLocaleString()}</div>
                      <div className="text-[10px] text-slate-500 tracking-wider uppercase">of ₹{tx.amountDue.toLocaleString()} {tx.paymentMethod}</div>
                    </td>
                    <td className="saas-td">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        tx.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                        tx.status === 'Partial' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 
                        'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="saas-td text-right">
                      <div className="flex justify-end gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => downloadPDF(tx)} className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors" title="Download PDF Receipt">
                          <FileText className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(tx)} className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Delete & Reverse">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
