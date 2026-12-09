import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck2,
  Clock,
  Globe,
  MapPin,
  PlusCircle,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import { useAuth } from '../../context/AuthContext';
import api, { resolveAssetUrl } from '../../api/axios';

const STATUS_STYLES = {
  draft: 'bg-amber-50 text-amber-700 border-amber-200',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-300',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function StatCard({ title, value, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function EventCard({ event }) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 sm:p-5 xl:flex-row xl:items-center">
      <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
        {event.bannerUrl || event.logoUrl ? (
          <img
            src={resolveAssetUrl(event.logoUrl || event.bannerUrl)}
            alt={event.title}
            className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Calendar className="h-7 w-7" />
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">{event.title}</h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                STATUS_STYLES[event.status] || STATUS_STYLES.draft
              }`}
            >
              {event.status}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {event.category}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {new Date(event.eventDate).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              • {event.startTime}–{event.endTime}
            </span>
            <span className="inline-flex items-center gap-1">
              {event.mode === 'online' ? (
                <Globe className="h-3.5 w-3.5" />
              ) : (
                <MapPin className="h-3.5 w-3.5" />
              )}
              {event.venue}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {event.registrationCount || 0} / {event.maxCapacity} registered
            </span>
            <span className="inline-flex items-center gap-1">
              <Ticket className="h-3.5 w-3.5" />
              {event.ticketCategoryCount || 0} ticket tiers
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={`/dashboard/events/${event._id}/edit`}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Edit &amp; Tickets
        </Link>
        <Link
          to={`/dashboard/events/${event._id}/landing-builder`}
          className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
        >
          Landing Builder
        </Link>
        <Link
          to={`/dashboard/events/${event._id}/form-builder`}
          className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
        >
          Form Builder
        </Link>
        <Link
          to={`/dashboard/events/${event._id}/manage`}
          className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
        >
          Manage
        </Link>
        {(event.status === 'published' || event.status === 'closed') && (
          <a
            href={`/event/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            Public Link
          </a>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { organization } = useAuth();
  const [data, setData] = useState({
    stats: { totalEvents: 0, activeEvents: 0, totalRegistrations: 0 },
    upcomingEvents: [],
    pastEvents: [],
    recentRegistrations: [],
  });
  const [activeTab, setActiveTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchDashboard() {
      try {
        const res = await api.get('/dashboard');
        if (active) {
          setData(res.data);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load dashboard data.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchDashboard();
    return () => {
      active = false;
    };
  }, []);

  const displayedEvents = activeTab === 'upcoming' ? data.upcomingEvents : data.pastEvents;

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {organization?.logoUrl ? (
              <img
                src={resolveAssetUrl(organization.logoUrl)}
                alt={organization.name}
                className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
                {organization?.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Welcome, {organization?.name}
              </h1>
              <p className="mt-0.5 text-sm text-slate-600">
                {organization?.description || 'Create events, build pages, and track attendees.'}
              </p>
            </div>
          </div>

          <Link
            to="/dashboard/events/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Create Event</span>
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Events Created"
            value={loading ? '—' : data.stats.totalEvents}
            icon={Calendar}
            accent="bg-blue-50 text-blue-600"
          />
          <StatCard
            title="Active (Published) Events"
            value={loading ? '—' : data.stats.activeEvents}
            icon={CalendarCheck2}
            accent="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            title="Total Registrations"
            value={loading ? '—' : data.stats.totalRegistrations}
            icon={Users}
            accent="bg-violet-50 text-violet-600"
          />
        </div>

        {/* Events + Recent Registrations Grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('upcoming')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'upcoming'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Upcoming Events ({data.upcomingEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('past')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'past'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Past Events ({data.pastEvents.length})
                </button>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : displayedEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-blue-600" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  {activeTab === 'upcoming' ? 'No upcoming events yet' : 'No past events'}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                  {activeTab === 'upcoming'
                    ? 'Create your first event to build a custom landing page and registration form.'
                    : 'Completed events will show up here after their scheduled date.'}
                </p>
                {activeTab === 'upcoming' && (
                  <Link
                    to="/dashboard/events/new"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Create New Event</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {displayedEvents.map((ev) => (
                  <EventCard key={ev._id} event={ev} />
                ))}
              </div>
            )}
          </section>

          {/* Recent Registrations */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Recent Registrations</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest participants across your events
            </p>

            {loading ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                ))}
              </div>
            ) : data.recentRegistrations.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No registrations yet. Publish an event to start collecting sign-ups.
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {data.recentRegistrations.map((reg) => (
                  <li key={reg._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {reg.participantName}
                        </p>
                        <p className="truncate text-xs text-slate-500">{reg.participantEmail}</p>
                        <p className="mt-0.5 truncate text-xs font-medium text-blue-600">
                          {reg.eventTitle} • {reg.ticketCategoryName}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {new Date(reg.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
