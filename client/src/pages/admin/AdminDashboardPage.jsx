import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Calendar, LogOut, ShieldCheck, Users } from 'lucide-react';
import api from '../../api/axios';
import Toast from '../../components/common/Toast';

export default function AdminDashboardPage() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadOverview = useCallback(async () => {
    try {
      const meRes = await api.get('/admin/me');
      setAdmin(meRes.data.admin);
      const ovRes = await api.get('/admin/overview');
      setData(ovRes.data);
    } catch {
      navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleToggleOrg(orgId) {
    try {
      const res = await api.patch(`/admin/orgs/${orgId}/toggle`);
      setToast({ type: 'success', message: res.data.message });
      loadOverview();
    } catch (err) {
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update organization.',
      });
    }
  }

  async function handleTakedownEvent(eventId, currentStatus) {
    const nextStatus = currentStatus === 'cancelled' ? 'draft' : 'cancelled';
    try {
      const res = await api.patch(`/admin/events/${eventId}/takedown`, { status: nextStatus });
      setToast({ type: 'success', message: res.data.message });
      loadOverview();
    } catch (err) {
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update event status.',
      });
    }
  }

  async function handleLogout() {
    await api.post('/admin/logout');
    navigate('/admin/login');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-900 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <div>
              <span className="text-base font-bold">EventCraft Admin Panel</span>
              <p className="text-[11px] text-slate-400">{admin?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {data && (
          <>
            {/* Platform Stats */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500">
                  <Building2 className="h-4 w-4 text-blue-600" /> Organizations
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {data.stats.totalOrganizations}
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  {data.stats.activeOrganizations} active
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500">
                  <Calendar className="h-4 w-4 text-violet-600" /> Platform Events
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {data.stats.totalEvents}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.stats.publishedEvents} published
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500">
                  <Users className="h-4 w-4 text-emerald-600" /> Total Registrations
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {data.stats.totalRegistrations}
                </p>
              </div>
            </div>

            {/* Organizations Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                Organizations ({data.organizations.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Organization</th>
                      <th className="py-2.5 pr-4">Email</th>
                      <th className="py-2.5 pr-4">Events</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.organizations.map((org) => (
                      <tr key={org._id}>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{org.name}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">{org.email}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">{org.eventCount}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              org.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {org.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleOrg(org._id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              org.isActive
                                ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {org.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* All Events Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                All Events ({data.events.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Event</th>
                      <th className="py-2.5 pr-4">Organization</th>
                      <th className="py-2.5 pr-4">Registrations</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.events.map((ev) => (
                      <tr key={ev._id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900">{ev.title}</p>
                          <p className="text-xs text-slate-500">/event/{ev.slug}</p>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {ev.organizationId?.name || 'Org'}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {ev.registrationCount}
                        </td>
                        <td className="py-3 pr-4 capitalize">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {ev.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleTakedownEvent(ev._id, ev.status)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              ev.status === 'cancelled'
                                ? 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            }`}
                          >
                            {ev.status === 'cancelled' ? 'Restore Draft' : 'Take Down'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
