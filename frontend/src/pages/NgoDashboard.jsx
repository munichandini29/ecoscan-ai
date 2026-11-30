import React, { useState, useEffect } from 'react';
import { fetchReports, updateReportStatus, verifyCleanupProof } from '../services/api';
import { CheckCircle2, Clock, Camera, MapPin, ShieldCheck, AlertTriangle, RefreshCw, X } from 'lucide-react';

export default function NgoDashboard({ user }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('Active');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');
  const [ngoCoords, setNgoCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('Fetching hardware GPS...');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const ngoName = user?.name || 'GreenEarth Response Squad';

  const loadTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReports();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Backend server unreachable. Please verify FastAPI is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  // Strict Hardware GPS Lock when Cleanup Modal opens (Fix #1: No GPS bypass)
  useEffect(() => {
    if (!selectedTicket) return;
    setNgoCoords(null);
    setGpsStatus('Locking field GPS coordinates...');
    if (!navigator.geolocation) {
      setGpsStatus('ERROR: Browser does not support Geolocation.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setNgoCoords(coords);
        setGpsStatus(`Locked: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
      },
      () => {
        setNgoCoords(null);
        setGpsStatus('DENIED: Hardware GPS permission is mandatory for 100m geofence audit.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [selectedTicket]);

  // Fix #7: Confirmation step before moving Pending -> In Progress
  const handleAcceptTicket = async (ticket) => {
    const confirmed = window.confirm(
      `Accept Ticket #ECO-${100 + ticket.id} (${ticket.category}) and commit your squad to 24h SLA cleanup?`
    );
    if (!confirmed) return;
    try {
      await updateReportStatus(ticket.id, 'In Progress', ngoName);
      await loadTickets();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to accept ticket.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
    setVerifyError('');
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    // Fix #5: Explicit validation message if photo is missing
    if (!proofFile) {
      setVerifyError('Live post-cleanup photo is required before verification.');
      return;
    }
    // Fix #1: Block submission if GPS is denied/unavailable
    if (!ngoCoords) {
      setVerifyError('Hardware GPS lock is required to verify <= 100m site proximity. Enable location permission and retry.');
      return;
    }

    setVerifying(true);
    setVerifyError('');
    try {
      await verifyCleanupProof(selectedTicket.id, proofFile, ngoName, ngoCoords);
      setSelectedTicket(null);
      setProofFile(null);
      setProofPreview('');
      await loadTickets();
    } catch (err) {
      setVerifyError(err.response?.data?.detail || 'Cleanup verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const filtered = reports.filter((r) => {
    if (filter === 'Active') return r.status === 'Pending' || r.status === 'In Progress';
    if (filter === 'All') return true;
    return r.status === filter;
  });

  const pendingCount = reports.filter((r) => r.status === 'Pending').length;
  const inProgressCount = reports.filter((r) => r.status === 'In Progress').length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">NGO Field Triage & Remediation Queue</h1>
          <p className="text-sm text-slate-600">Squad: <span className="font-semibold text-emerald-700">{ngoName}</span></p>
        </div>
        <button onClick={loadTickets} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50">
          <RefreshCw className="w-4 h-4" /> Refresh Queue
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" /> {error}
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Pending Dispatch</p>
          <p className="text-3xl font-bold text-amber-600 mt-1">{error ? '--' : pendingCount}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Active In Progress</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{error ? '--' : inProgressCount}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Verified Resolved</p>
          <p className="text-3xl font-bold text-emerald-600 mt-1">{error ? '--' : resolvedCount}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['Active', 'Pending', 'In Progress', 'Resolved', 'All'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              filter === tab ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      {loading ? (
        <p className="text-slate-500 text-sm">Loading field dispatch tickets...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
          No hazard tickets found in "{filter}" view.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
              <div>
                {t.image_data && (
                  <img src={t.image_data} alt={t.category} className="w-full h-48 object-cover border-b border-slate-100" />
                )}
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">#ECO-{100 + t.id}</span>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      t.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                      t.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{t.category}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" /> {t.location}
                  </p>
                  <p className="text-sm text-slate-600">{t.impact}</p>
                </div>
              </div>

              {/* Fix #6: Strict State Transition (Pending -> Accept ONLY; In Progress -> Verify Cleanup ONLY) */}
              <div className="p-4 bg-slate-50 border-t border-slate-100">
                {t.status === 'Pending' && (
                  <button
                    onClick={() => handleAcceptTicket(t)}
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Clock className="w-4 h-4" /> Accept & Mark In Progress
                  </button>
                )}

                {t.status === 'In Progress' && (
                  <button
                    onClick={() => {
                      setSelectedTicket(t);
                      setProofFile(null);
                      setProofPreview('');
                      setVerifyError('');
                    }}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Camera className="w-4 h-4" /> Capture Live Cleanup Proof
                  </button>
                )}

                {t.status === 'Resolved' && (
                  <div className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> {t.verification_note || 'AI-Verified Cleanup Completed'}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Proof-of-Work Verification Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Same-Site Cleanup Proof — #ECO-{100 + selectedTicket.id}
              </h2>
              <button onClick={() => setSelectedTicket(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Fix #2: Updated threshold text to 62% to match backend & spec */}
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700" /> Anti-Spoofing Proof-of-Work Guardrails Active:
              </p>
              <p>• Must be within <strong>100 meters</strong> of reported GPS coordinates.</p>
              <p>• Must match at least <strong>62%</strong> of the original background scene via CLIP AI.</p>
            </div>

            {/* GPS Lock Status Banner */}
            <div className={`p-3 rounded-lg text-xs font-medium border ${
              ngoCoords ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'
            }`}>
              <span className="font-bold">Field GPS Status:</span> {gpsStatus}
            </div>

            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Capture Live After-Cleanup Photo (Required)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                />
              </div>

              {proofPreview && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">Before (Citizen)</p>
                    <img src={selectedTicket.image_data} alt="Before" className="w-full h-28 object-cover rounded-lg border" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 mb-1">After (NGO Proof)</p>
                    <img src={proofPreview} alt="After" className="w-full h-28 object-cover rounded-lg border border-emerald-300" />
                  </div>
                </div>
              )}

              {verifyError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
                  {verifyError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying || !proofFile || !ngoCoords}
                  title={!ngoCoords ? 'Hardware GPS required' : !proofFile ? 'Cleanup photo required' : 'Submit proof'}
                  className={`px-5 py-2 text-sm font-semibold rounded-lg text-white transition ${
                    verifying || !proofFile || !ngoCoords
                      ? 'bg-slate-400 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {verifying ? 'Auditing Scene...' : !proofFile ? 'Photo Required' : !ngoCoords ? 'GPS Lock Required' : 'Verify & Resolve Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}