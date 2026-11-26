import React, { useState } from 'react';
import { AttendanceRecord, AttendanceStatus, StudentProfile } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { PDFUtils } from '../../utils/pdfGenerator';
import { QRCameraScannerModal } from '../common/QRCameraScannerModal';
import { StudentQRVerificationModal } from '../common/StudentQRVerificationModal';
import {
  CalendarCheck,
  CheckCircle,
  Clock,
  XCircle,
  Download,
  QrCode,
  Save,
  Search,
  Filter,
  CheckCheck,
  History,
  Scan,
  Camera,
} from 'lucide-react';

export const AttendanceManager: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const students = DataService.getStudents();
  const availableBatches = [...new Set(students.map((student) => student.tuitionBatch).filter((batch): batch is string => !!batch))];
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>(() => DataService.getAttendance());

  // Date and Batch Selectors
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [activeTab, setActiveTab] = useState<'marking' | 'history' | 'qr'>('marking');

  // Search in history
  const [historySearch, setHistorySearch] = useState('');

  // Camera & QR Scanner states
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [scannedStudentForModal, setScannedStudentForModal] = useState<StudentProfile | null>(null);
  const [qrInputId, setQrInputId] = useState('');
  const [qrScanSuccess, setQrScanSuccess] = useState<string | null>(null);

  // Filter students for the selected batch
  const batchStudents = students.filter(
    (s) => s.isActive && (selectedBatch === 'ALL' || s.tuitionBatch === selectedBatch)
  );

  // Map students to today's record or default
  const getStudentStatus = (studentId: string): AttendanceRecord => {
    const existing = attendanceList.find(
      (a) => a.date === selectedDate && a.studentId === studentId
    );

    if (existing) return existing;

    const student = students.find((s) => s.studentId === studentId || s.id === studentId);
    if (!student) throw new Error(`Student "${studentId}" is not available in Firebase.`);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return {
      id: `att-${selectedDate}-${studentId}`,
      date: selectedDate,
      studentId,
      studentName: student.name,
      studyingClass: student.studyingClass,
      batch: student.tuitionBatch || '',
      status: 'present',
      arrivalTime: nowTime,
      departureTime: '',
      remarks: '',
      markedBy: user?.name || '',
      markedAt: new Date().toLocaleString(),
    };
  };

  // Local editing state for table
  const [localRecords, setLocalRecords] = useState<Record<string, AttendanceRecord>>(() => {
    const map: Record<string, AttendanceRecord> = {};
    batchStudents.forEach((s) => {
      map[s.studentId] = getStudentStatus(s.studentId);
    });
    return map;
  });

  // Re-sync local records when batch or date changes
  const handleBatchOrDateChange = (newDate: string, newBatch: string) => {
    setSelectedDate(newDate);
    setSelectedBatch(newBatch);
    const relevantStudents = students.filter(
      (s) => s.isActive && (newBatch === 'ALL' || s.tuitionBatch === newBatch)
    );
    const map: Record<string, AttendanceRecord> = {};
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    relevantStudents.forEach((s) => {
      const existing = attendanceList.find((a) => a.date === newDate && a.studentId === s.studentId);
      if (existing) {
        map[s.studentId] = existing;
      } else {
        map[s.studentId] = {
          id: `att-${newDate}-${s.studentId}`,
          date: newDate,
          studentId: s.studentId,
          studentName: s.name,
          studyingClass: s.studyingClass,
          batch: s.tuitionBatch || '',
          status: 'present',
          arrivalTime: nowTime,
          departureTime: '',
          remarks: '',
          markedBy: user?.name || '',
          markedAt: new Date().toLocaleString(),
        };
      }
    });
    setLocalRecords(map);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    const current = localRecords[studentId] || getStudentStatus(studentId);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLocalRecords({
      ...localRecords,
      [studentId]: {
        ...current,
        status,
        arrivalTime: status === 'absent' ? '-' : current.arrivalTime || nowTime,
      },
    });
  };

  const handleFieldChange = (studentId: string, field: keyof AttendanceRecord, val: string) => {
    const current = localRecords[studentId] || getStudentStatus(studentId);
    setLocalRecords({
      ...localRecords,
      [studentId]: {
        ...current,
        [field]: val,
      },
    });
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    const updated: Record<string, AttendanceRecord> = {};
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    batchStudents.forEach((s) => {
      const cur = localRecords[s.studentId] || getStudentStatus(s.studentId);
      updated[s.studentId] = {
        ...cur,
        status,
        arrivalTime: status === 'absent' ? '-' : cur.arrivalTime || nowTime,
      };
    });
    setLocalRecords(updated);
  };

  const handleSaveAll = async () => {
    const recordsToSave = Object.values(localRecords);
    try {
      await DataService.bulkMarkAttendance(recordsToSave);
      setAttendanceList(DataService.getAttendance());
      alert(language === 'ta' ? 'வருகைப் பதிவு வெற்றிகரமாக சேமிக்கப்பட்டது!' : 'Daily attendance saved successfully!');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Attendance could not be saved to Firebase.');
    }
  };

  // Metrics for current view
  const currentRecordsList = Object.values(localRecords);
  const totalCount = currentRecordsList.length;
  const presentCount = currentRecordsList.filter((r) => r.status === 'present').length;
  const lateCount = currentRecordsList.filter((r) => r.status === 'late').length;
  const absentCount = currentRecordsList.filter((r) => r.status === 'absent').length;
  const rate = totalCount > 0 ? Math.round(((presentCount + lateCount * 0.5) / totalCount) * 100) : 100;

  // QR Code check-in handler
  const handleQrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInputId) return;

    const student = students.find(
      (s) => s.studentId.toLowerCase() === qrInputId.trim().toLowerCase() || s.id === qrInputId.trim()
    );

    if (!student) {
      alert(`No student found with ID: ${qrInputId}`);
      return;
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const record: AttendanceRecord = {
      id: `att-${selectedDate}-${student.studentId}`,
      date: selectedDate,
      studentId: student.studentId,
      studentName: student.name,
      studyingClass: student.studyingClass,
      batch: student.tuitionBatch || '',
      status: 'present',
      arrivalTime: nowTime,
      departureTime: '',
      remarks: 'QR Contactless Check-in Verified',
      markedBy: user?.name || 'QR Kiosk',
      markedAt: new Date().toLocaleString(),
    };

    try {
      await DataService.markAttendance(record);
      setAttendanceList(DataService.getAttendance());
      setQrScanSuccess(`Checked In: ${student.name} (${student.studentId}) at ${nowTime}`);
      setQrInputId('');
      setTimeout(() => setQrScanSuccess(null), 3000);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Attendance could not be saved to Firebase.');
    }
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Student ID', 'Student Name', 'Class', 'Batch', 'Status', 'Arrival Time', 'Departure Time', 'Remarks', 'Marked By'];
    const rows = attendanceList.map((a) => [
      a.date,
      a.studentId,
      a.studentName,
      a.studyingClass,
      a.batch,
      a.status,
      a.arrivalTime,
      a.departureTime || '',
      a.remarks || '',
      a.markedBy,
    ]);
    PDFUtils.exportToCSV(`Devitution_Attendance_${selectedDate}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'தினசரி வருகைப் பதிவு மேலாண்மை' : 'Attendance Management & QR Hub'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'பிரிவு வாரியாக வருகை பதிவு, வந்த நேரம், QR குறியீடு ஸ்கேனர் மற்றும் மாதாந்திர அறிக்கை'
              : 'Batch-wise attendance marking, precise arrival time, QR code check-in, and monthly export'}
          </p>
        </div>

        {/* Header Actions & Tab Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsCameraScannerOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl transition-all shadow-sm"
          >
            <Camera className="w-4 h-4" />
            <span>Open Camera & Scan QR</span>
          </button>

          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <button
              onClick={() => setActiveTab('marking')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'marking'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Daily Marking
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'history'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Monthly History
            </button>
            <button
              onClick={() => setActiveTab('qr')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition-all ${
                activeTab === 'qr'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Scanner</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs text-center">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Enrolled</span>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{totalCount}</h3>
          <p className="text-[10px] text-slate-400">Selected batch</p>
        </div>
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 rounded-2xl text-center">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Present</span>
          <h3 className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-200 mt-1">{presentCount}</h3>
          <p className="text-[10px] text-emerald-600/80">On time</p>
        </div>
        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 rounded-2xl text-center">
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Late Arrivals</span>
          <h3 className="text-2xl font-extrabold text-amber-800 dark:text-amber-200 mt-1">{lateCount}</h3>
          <p className="text-[10px] text-amber-600/80">Recorded time</p>
        </div>
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-800/40 rounded-2xl text-center">
          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">Absent</span>
          <h3 className="text-2xl font-extrabold text-rose-800 dark:text-rose-200 mt-1">{absentCount}</h3>
          <p className="text-[10px] text-rose-600/80">Unexcused</p>
        </div>
        <div className="col-span-2 sm:col-span-1 p-4 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 rounded-2xl text-center">
          <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">Rate</span>
          <h3 className="text-2xl font-extrabold text-indigo-800 dark:text-indigo-200 mt-1">{rate}%</h3>
          <p className="text-[10px] text-indigo-600/80">Today's score</p>
        </div>
      </div>

      {/* Tab 1: Marking Interface */}
      {activeTab === 'marking' && (
        <div className="space-y-4">
          {/* Filter Bar & Controls */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Select Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleBatchOrDateChange(e.target.value, selectedBatch)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Tuition Batch</label>
                <select
                  value={selectedBatch}
                  onChange={(e) => handleBatchOrDateChange(selectedDate, e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  {availableBatches.map((batch) => <option key={batch} value={batch}>{batch}</option>)}
                  <option value="ALL">All Batches</option>
                </select>
              </div>
            </div>

            {/* Quick Bulk Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0">
              <button
                type="button"
                onClick={() => handleMarkAll('present')}
                className="px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 rounded-xl border border-emerald-200 dark:border-emerald-800 transition-colors"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Save Attendance</span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Status Toggle</th>
                    <th className="py-3 px-4">Arrival Time</th>
                    <th className="py-3 px-4">Departure Time</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {batchStudents.length > 0 ? (
                    batchStudents.map((s) => {
                      const record = localRecords[s.studentId] || getStudentStatus(s.studentId);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          {/* Student Details */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={s.photo}
                                alt={s.name}
                                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                              />
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                                <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
                                  {s.studentId} • {s.studyingClass}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Status Pill Toggle */}
                          <td className="py-3 px-4">
                            <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(s.studentId, 'present')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                                  record.status === 'present'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(s.studentId, 'late')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                                  record.status === 'late'
                                    ? 'bg-amber-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                }`}
                              >
                                Late
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(s.studentId, 'absent')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                                  record.status === 'absent'
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                }`}
                              >
                                Absent
                              </button>
                            </div>
                          </td>

                          {/* Arrival Time */}
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={record.arrivalTime}
                              disabled={record.status === 'absent'}
                              onChange={(e) => handleFieldChange(s.studentId, 'arrivalTime', e.target.value)}
                              placeholder="06:00 AM"
                              className="w-24 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono disabled:opacity-40"
                            />
                          </td>

                          {/* Departure Time */}
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={record.departureTime || ''}
                              disabled={record.status === 'absent'}
                              onChange={(e) => handleFieldChange(s.studentId, 'departureTime', e.target.value)}
                              placeholder="07:30 AM"
                              className="w-24 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono disabled:opacity-40"
                            />
                          </td>

                          {/* Remarks */}
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={record.remarks || ''}
                              onChange={(e) => handleFieldChange(s.studentId, 'remarks', e.target.value)}
                              placeholder="Optional note..."
                              className="w-full min-w-[140px] px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                            />
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No students enrolled in this batch.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Monthly Attendance History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="relative w-full max-w-sm">
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search history by student name or ID..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export History CSV</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Batch</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Arrival / Departure</th>
                    <th className="py-3 px-4">Remarks</th>
                    <th className="py-3 px-4">Marked By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {attendanceList
                    .filter(
                      (a) =>
                        a.studentName.toLowerCase().includes(historySearch.toLowerCase()) ||
                        a.studentId.toLowerCase().includes(historySearch.toLowerCase())
                    )
                    .map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-4 font-mono font-medium">{a.date}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {a.studentName}
                          <span className="block text-[10px] font-mono text-slate-400 font-normal">{a.studentId}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{a.batch}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              a.status === 'present'
                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                : a.status === 'late'
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {a.arrivalTime} {a.departureTime ? `→ ${a.departureTime}` : ''}
                        </td>
                        <td className="py-3 px-4 text-slate-500 italic">{a.remarks || '-'}</td>
                        <td className="py-3 px-4 text-slate-400 text-[11px]">{a.markedBy}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: QR Code Scanner Mode */}
      {activeTab === 'qr' && (
        <div className="max-w-xl mx-auto p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Scan className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Contactless Student QR Attendance Kiosk
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Scan student ID card QR barcode with webcam/handheld scanner, or enter Student ID manually below to mark arrival.
            </p>
          </div>

          {qrScanSuccess && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-2 animate-fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>{qrScanSuccess}</span>
            </div>
          )}

          {/* Live Camera Scanner Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setIsCameraScannerOpen(true)}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
            >
              <Camera className="w-4 h-4" />
              <span>Launch Live Camera Scanner</span>
            </button>
          </div>

          <form onSubmit={handleQrSubmit} className="space-y-4">
            <div className="relative">
              <input
                type="text"
                autoFocus
                value={qrInputId}
                onChange={(e) => setQrInputId(e.target.value)}
                placeholder="Scan or type ID (e.g. DT001 or dt001)..."
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-2 border-indigo-500/40 rounded-2xl text-center font-mono text-sm tracking-wider focus:outline-none focus:border-indigo-600 uppercase"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold rounded-2xl text-xs transition-colors shadow-sm"
            >
              Verify & Check In Student
            </button>
          </form>

          {/* Helper tags */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
            <span>Choose a registered student:</span>
            <div className="flex justify-center gap-2 mt-2">
              {students.slice(0, 3).map((s) => (
                <button
                  key={s.id}
                  onClick={() => setQrInputId(s.studentId)}
                  className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 font-mono text-[11px] text-slate-700 dark:text-slate-300 rounded-lg"
                >
                  {s.studentId}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Camera Scanner Modal */}
      {isCameraScannerOpen && (
        <QRCameraScannerModal
          onClose={() => setIsCameraScannerOpen(false)}
          onScanSuccess={(scannedId) => {
            const student = DataService.getStudentById(scannedId);
            if (student) {
              setScannedStudentForModal(student);
            } else {
              alert(`Student ID "${scannedId}" not found in database.`);
            }
          }}
        />
      )}

      {/* Scanned Student Attendance Action Terminal */}
      {scannedStudentForModal && (
        <StudentQRVerificationModal
          student={scannedStudentForModal}
          onClose={() => setScannedStudentForModal(null)}
          onAttendanceMarked={() => {
            const fresh = DataService.getAttendance();
            setAttendanceList(fresh);
            handleBatchOrDateChange(selectedDate, selectedBatch);
            setQrScanSuccess(`Attendance marked successfully for ${scannedStudentForModal.name} (${scannedStudentForModal.studentId})!`);
          }}
        />
      )}
    </div>
  );
};
