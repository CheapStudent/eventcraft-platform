import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Layout,
  Lock,
  Settings,
  Ticket,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../api/axios';

const STATUS_BADGES = {
  draft: 'bg-amber-100 text-amber-800 border-amber-300',
  published: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  closed: 'bg-slate-200 text-slate-800 border-slate-300',
  cancelled: 'bg-red-100 text-red-800 border-red-300',
};

export default function EventWorkspaceHeader({ event, onEventUpdated }) {
  const location = useLocation();
  const id = event?._id;
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [copied, setCopied] = useState(false);

  const publicPath = `/event/${event?.slug}`;
  const fullPublicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${publicPath}` : publicPath;

  async function handleStatusChange(nextStatus) {
    setStatusError('');
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/events/${id}/status`, { status: nextStatus });
      if (onEventUpdated) {
        onEventUpdated(res.data.event);
      }
    } catch (err) {
      setStatusError(err.response?.data?.message || 'Failed to update event status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(fullPublicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  const tabs = [
    { step: 1, label: 'Details & Tickets', to: `/dashboard/events/${id}/edit`, icon: Ticket },
    {
      step: 2,
      label: 'Landing Builder',
      to: `/dashboard/events/${id}/landing-builder`,
      icon: Layout,
    },
    {
      step: 3,
      label: 'Form Builder',
      to: `/dashboard/events/${id}/form-builder`,
      icon: FileText,
    },
    {
      step: 4,
      label: 'Manage & Export',
      to: `/dashboard/events/${id}/manage`,
      icon: Settings,
    },
  ];

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <h1 className="break-words text-xl font-extrabold text-slate-900 sm:text-2xl">
              {event?.title}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${
                STATUS_BADGES[event?.status] || STATUS_BADGES.draft
              }`}
            >
              {event?.status || 'draft'}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>
              {event?.eventDate
                ? new Date(event.eventDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : ''}{' '}
              • {event?.startTime} – {event?.endTime} •{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
                {publicPath}
              </code>
            </span>
          </p>
        </div>

        {/* Publish & Public Link Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {(event?.status === 'published' || event?.status === 'closed') && (
            <>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
              <a
                href={publicPath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Public Page</span>
              </a>
            </>
          )}

          {event?.status !== 'published' ? (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatusChange('published')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{updatingStatus ? 'Updating...' : 'Publish Event'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange('closed')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Close Registrations</span>
              </button>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange('draft')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                <span>Unpublish</span>
              </button>
            </>
          )}
        </div>
      </div>

      {statusError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          {statusError}
        </div>
      )}

      <nav
        aria-label="Event workspace sections"
        className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 sm:flex sm:flex-wrap"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;

          return (
            <Link
              key={tab.label}
              to={tab.to}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:justify-start sm:text-sm ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.step}
              </span>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
