import { ArrowLeft, Calendar, CheckCircle2, FileText, Layout, Settings, Ticket } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const STATUS_BADGES = {
  draft: 'bg-amber-50 text-amber-700 border-amber-200',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-300',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function EventWorkspaceHeader({ event }) {
  const location = useLocation();
  const id = event?._id;

  const tabs = [
    { label: 'Details & Tickets', to: `/dashboard/events/${id}/edit`, icon: Ticket, ready: true },
    {
      label: 'Landing Builder',
      to: `/dashboard/events/${id}/landing-builder`,
      icon: Layout,
      ready: false,
      phase: 'Phase 3',
    },
    {
      label: 'Form Builder',
      to: `/dashboard/events/${id}/form-builder`,
      icon: FileText,
      ready: false,
      phase: 'Phase 4',
    },
    {
      label: 'Manage',
      to: `/dashboard/events/${id}/manage`,
      icon: Settings,
      ready: false,
      phase: 'Phase 6',
    },
  ];

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900">{event?.title}</h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                STATUS_BADGES[event?.status] || STATUS_BADGES.draft
              }`}
            >
              {event?.status || 'draft'}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {event?.eventDate
                ? new Date(event.eventDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : ''}{' '}
              • {event?.startTime} – {event?.endTime} • Public slug:{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                /event/{event?.slug}
              </code>
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>Saved in Atlas</span>
        </div>
      </div>

      <nav className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;

          if (!tab.ready) {
            return (
              <span
                key={tab.label}
                title={`Available in ${tab.phase}`}
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400"
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px]">
                  {tab.phase}
                </span>
              </span>
            );
          }

          return (
            <Link
              key={tab.label}
              to={tab.to}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
