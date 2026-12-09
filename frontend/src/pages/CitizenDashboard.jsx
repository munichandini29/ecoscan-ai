import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchReports, deleteReport } from '../services/api';
import {
  PlusCircle,
  Search,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

export default function DashboardPage({ user }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deletingId, setDeletingId] = useState(null);

  // Read logged-in user ID across possible user prop or localStorage keys
  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('ecoscan_user') || localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const activeUser = user || storedUser;
  const currentUserId = (
    activeUser?.id ||
    activeUser?.user_id ||
    activeUser?.userId ||
    activeUser?.citizenId ||
    'CIT-101'
  ).trim();

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReports(currentUserId);
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Unable to reach EcoScan AI backend. Please verify the server is running.');
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleWithdrawReport = async (report) => {
    const confirmed = window.confirm(
      `Withdraw false report #ECO-${100 + report.id} (${report.category})? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(report.id);
    try {
      await deleteReport(report.id, currentUserId);
      setReports((prev) => prev.filter((item) => item.id !== report.id));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to withdraw ticket.');
    } finally {
      setDeletingId(null);
    }
  };

  // Strict per-user isolation: show ONLY reports submitted by the logged-in user ID
  const myReports = reports.filter(
    (r) => (r.user_id || '').trim().toUpperCase() === currentUserId.toUpperCase()
  );

  const activeTicketsCount = myReports.filter(
    (r) => r.status === 'Pending' || r.status === 'In Progress'
  ).length;
  const pendingCount = myReports.filter((r) => r.status === 'Pending').length;
  const inProgressCount = myReports.filter((r) => r.status === 'In Progress').length;
  const resolvedCount = myReports.filter((r) => r.status === 'Resolved').length;

  const filteredReports = myReports.filter((r) => {
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `#eco-${100 + r.id}`.includes(q) ||
      (r.category || '').toLowerCase().includes(q) ||
      (r.location || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Citizen Cleanliness & Hazard Dashboard</h1>
          <p className="text-sm text-slate-600">
            Citizen ID: <span className="font-semibold text-emerald-700">{currentUserId}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadReports}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <Link
            to="/upload"
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" /> New AI Scan
          </Link>
        </div>
      </div>

      {/* Offline Banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Active Tickets</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{error ? '--' : activeTicketsCount}</p>
          <p className="text-xs text-slate-400 mt-1">Pending + In Progress</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Pending Triage</p>
          <p className="text-3xl font-bold text-amber-600 mt-1">{error ? '--' : pendingCount}</p>
          <p className="text-xs text-slate-400 mt-1">Awaiting NGO pickup</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">In Progress</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{error ? '--' : inProgressCount}</p>
          <p className="text-xs text-slate-400 mt-1">Cleanup crew assigned</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">AI-Verified Resolved</p>
          <p className="text-3xl font-bold text-emerald-600 mt-1">{error ? '--' : resolvedCount}</p>
          <p className="text-xs text-slate-400 mt-1">Same-site proof verified</p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Ticket ID (#ECO-101), category, or GPS..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Pending', 'In Progress', 'Resolved'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                statusFilter === status
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">Loading your environmental tickets...</div>
      ) : filteredReports.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-800">No Hazard Tickets Found</h3>
          <p className="text-sm text-slate-500">
            No reports logged for {currentUserId}. Click "New AI Scan" to report a civic sanitation issue.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div>
                {report.image_data && (
                  <img
                    src={report.image_data}
                    alt={report.category}
                    className="w-full h-44 object-cover border-b border-slate-100"
                  />
                )}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                      #ECO-{100 + report.id}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        report.status === 'Pending'
                          ? 'bg-amber-100 text-amber-800'
                          : report.status === 'In Progress'
                          ? 'bg-blue-100 text-blue-800'
                          : report.status === 'Resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {report.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{report.category}</h3>

                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{report.location}</span>
                  </p>

                  <p className="text-xs text-slate-600 line-clamp-2">{report.impact}</p>

                  {report.assigned_ngo && (
                    <p className="text-xs text-blue-700 font-medium">
                      Assigned Squad: {report.assigned_ngo}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  {report.status === 'Resolved' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Cleanup Verified
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5 text-amber-600" /> 24h SLA Active
                    </>
                  )}
                </span>

                {report.status === 'Pending' && (
                  <button
                    onClick={() => handleWithdrawReport(report)}
                    disabled={deletingId === report.id}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 px-2.5 py-1 rounded hover:bg-red-50 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {deletingId === report.id ? 'Removing...' : 'Delete False Report'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}