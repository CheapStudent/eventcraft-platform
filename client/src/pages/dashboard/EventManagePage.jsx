import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Download,
  Eye,
  FilterX,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import Toast from '../../components/common/Toast';
import EventWorkspaceHeader from '../../components/dashboard/EventWorkspaceHeader';
import api from '../../api/axios';

export default function EventManagePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const outlet = useOutletContext();
  const isNested = Boolean(outlet);

  const [standaloneEvent, setStandaloneEvent] = useState(null);
  const event = isNested ? outlet.event : standaloneEvent;
  const setEvent = isNested ? outlet.setEvent : setStandaloneEvent;
  const [stats, setStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);

  const [search, setSearch] = useState('');
  const [ticketCategoryId, setTicketCategoryId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // 'cancel' | 'delete'
  const [actionLoading, setActionLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await api.get(`/events/${id}/manage`);
      setEvent(res.data.event);
      setStats(res.data.stats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load event management data.');
    } finally {
      setLoadingStats(false);
    }
  }, [id]);

  const loadRegistrations = useCallback(async () => {
    setLoadingRegs(true);
    try {
      const res = await api.get(`/events/${id}/registrations`, {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(ticketCategoryId ? { ticketCategoryId } : {}),
          ...(fromDate ? { fromDate } : {}),
          ...(toDate ? { toDate } : {}),
        },
      });
      setRegistrations(res.data.registrations || []);
    } catch (err) {
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load participants.',
      });
    } finally {
      setLoadingRegs(false);
    }
  }, [id, search, ticketCategoryId, fromDate, toDate]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRegistrations();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  async function handleExportCSV() {
    setExporting(true);
    try {
      const res = await api.get(`/events/${id}/registrations/export`, {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(ticketCategoryId ? { ticketCategoryId } : {}),
          ...(fromDate ? { fromDate } : {}),
          ...(toDate ? { toDate } : {}),
        },
        responseType: 'blob',
      });

      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${event?.slug || 'event'}-participants.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setToast({ type: 'success', message: 'Participants CSV exported!' });
    } catch {
      setToast({ type: 'error', message: 'Failed to export CSV.' });
    } finally {
      setExporting(false);
    }
  }

  async function handleConfirmedAction() {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction === 'cancel') {
        const res = await api.patch(`/events/${id}/status`, { status: 'cancelled' });
        setEvent(res.data.event);
        setToast({ type: 'success', message: 'Event has been cancelled.' });
      } else if (confirmAction === 'delete') {
        await api.delete(`/events/${id}`);
        navigate('/dashboard');
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Action failed.',
      });
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  }

  function resetFilters() {
    setSearch('');
    setTicketCategoryId('');
    setFromDate('');
    setToDate('');
  }

  const hasActiveFilters = Boolean(search || ticketCategoryId || fromDate || toDate);

  const innerContent = loadingStats ? (
    <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
  ) : !event || !stats ? (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
      {error || 'Event not found.'}
    </div>
  ) : (
    <>
      {!isNested && <EventWorkspaceHeader event={event} onEventUpdated={setEvent} />}

            {/* Top Stats */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Total Registrations
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {stats.totalRegistrations}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Remaining Seats
                </p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">
                  {stats.remainingSeats}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Event Max Capacity
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats.maxCapacity}</p>
              </div>
            </div>

            {/* Category Breakdown + Danger Actions */}
            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                  <Ticket className="h-4 w-4 text-blue-600" />
                  <span>Registrations by Ticket Category</span>
                </h2>
                <div className="space-y-3">
                  {stats.categories.map((cat) => {
                    const pct = cat.quantity
                      ? Math.min(100, Math.round((cat.bookedCount / cat.quantity) * 100))
                      : 0;
                    return (
                      <div key={cat._id}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{cat.name}</span>
                          <span className="text-slate-600">
                            <strong>{cat.bookedCount}</strong> / {cat.quantity} booked (
                            {cat.remainingSeats} left)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Event Lifecycle Actions</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Cancel stops public sign-ups while keeping records; Delete removes all event data.
                </p>
                <div className="mt-4 space-y-2.5">
                  {event.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => setConfirmAction('cancel')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Cancel Event</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmAction('delete')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Event Permanently</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Registrations Over Time Chart (Bonus) */}
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                  <span>Registrations Over Time</span>
                </h2>
                <span className="text-xs text-slate-500">Daily sign-ups</span>
              </div>

              {!stats.registrationsOverTime || stats.registrationsOverTime.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                  Daily registration trend will appear once participants register.
                </p>
              ) : (
                <div className="flex items-end gap-3 overflow-x-auto pb-2 pt-4">
                  {(() => {
                    const maxCount = Math.max(
                      1,
                      ...stats.registrationsOverTime.map((d) => d.count)
                    );
                    return stats.registrationsOverTime.map((point) => {
                      const heightPct = Math.max(12, Math.round((point.count / maxCount) * 100));
                      return (
                        <div
                          key={point.date}
                          className="flex min-w-[64px] flex-col items-center gap-1.5"
                        >
                          <span className="text-xs font-bold text-slate-700">{point.count}</span>
                          <div className="flex h-28 w-10 items-end rounded-lg bg-slate-100 p-1">
                            <div
                              className="w-full rounded-md bg-blue-600 transition-all"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-500">{point.date.slice(5)}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </section>

            {/* Participants Management */}
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <Users className="h-5 w-5 text-blue-600" />
                    <span>Participants ({registrations.length})</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Search, filter by ticket or date, inspect responses, or export CSV.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportCSV}
                  disabled={exporting}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
                </button>
              </div>

              {/* Search & Filter Controls */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative lg:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, email, phone, or Reg ID..."
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <select
                  aria-label="Filter by ticket category"
                  value={ticketCategoryId}
                  onChange={(e) => setTicketCategoryId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                >
                  <option value="">All Ticket Categories</option>
                  {stats.categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  aria-label="Filter from date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                />

                <div className="flex gap-2">
                  <input
                    type="date"
                    aria-label="Filter to date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                  />
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      title="Clear filters"
                      className="rounded-lg border border-slate-300 px-2.5 text-slate-600 hover:bg-slate-50"
                    >
                      <FilterX className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Participants List */}
              {loadingRegs ? (
                <div className="mt-5 space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              ) : registrations.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-10 text-center">
                  <Users className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    {hasActiveFilters
                      ? 'No participants match your search or filters'
                      : 'No participants registered yet'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="mt-4 space-y-3 md:hidden">
                    {registrations.map((reg) => (
                      <div
                        key={reg._id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-[11px] font-semibold text-blue-700">
                              {reg.registrationCode}
                            </span>
                            <p className="truncate text-sm font-bold text-slate-900">
                              {reg.participantName}
                            </p>
                            <p className="break-all text-xs text-slate-500">
                              {reg.participantEmail}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                            {reg.ticketCategoryName}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs text-slate-500">
                          <span>{reg.participantPhone || 'No phone'}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedParticipant(reg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tablet & Desktop Table View */}
                  <div className="mt-5 hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3 pr-4">Reg ID</th>
                          <th className="py-3 pr-4">Participant</th>
                          <th className="py-3 pr-4">Phone</th>
                          <th className="py-3 pr-4">Ticket</th>
                          <th className="py-3 pr-4">Registered On</th>
                          <th className="py-3 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {registrations.map((reg) => (
                          <tr key={reg._id} className="hover:bg-slate-50/80">
                            <td className="py-3 pr-4 font-mono text-xs font-semibold text-blue-700">
                              {reg.registrationCode}
                            </td>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-slate-900">{reg.participantName}</p>
                              <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-600">
                              {reg.participantPhone || '—'}
                            </td>
                            <td className="py-3 pr-4">
                              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                {reg.ticketCategoryName}
                              </span>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-500">
                              {new Date(reg.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedParticipant(reg)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </>
        );

  const modalsAndToast = (
    <>
      {/* Participant Full Detail Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600">
                  {selectedParticipant.registrationCode}
                </span>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  {selectedParticipant.participantName}
                </h3>
                <p className="text-xs text-slate-500">{selectedParticipant.participantEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-500">Ticket Category</span>
                <span className="font-semibold text-slate-900">
                  {selectedParticipant.ticketCategoryName}
                </span>
              </div>

              <h4 className="pt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Submitted Form Responses
              </h4>

              {(event?.formSchema || []).map((field) => {
                const rawVal = selectedParticipant.responses?.[field.id];
                const display = Array.isArray(rawVal)
                  ? rawVal.join(', ')
                  : rawVal || '—';
                return (
                  <div key={field.id} className="rounded-lg border border-slate-100 p-3">
                    <p className="text-xs font-medium text-slate-500">{field.label}</p>
                    <p className="mt-0.5 break-words font-medium text-slate-900">{display}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Cancel / Delete */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900">
                {confirmAction === 'delete' ? 'Delete Event?' : 'Cancel Event?'}
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {confirmAction === 'delete'
                ? 'This will permanently delete the event, ticket categories, and all participant registrations.'
                : 'This will mark the event as cancelled and close public registrations.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Event
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmedAction}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {actionLoading
                  ? 'Processing...'
                  : confirmAction === 'delete'
                  ? 'Yes, Delete'
                  : 'Yes, Cancel Event'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );

  if (isNested) {
    return (
      <>
        {innerContent}
        {modalsAndToast}
      </>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{innerContent}</main>
      {modalsAndToast}
    </div>
  );
}
