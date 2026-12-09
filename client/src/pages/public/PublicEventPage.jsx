import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Mail,
  MapPin,
  Ticket,
} from 'lucide-react';
import api from '../../api/axios';
import DynamicFormFields from '../../components/public/DynamicFormFields';
import LandingRenderer from '../../components/public/LandingRenderer';
import { validateDynamicFormClient } from '../../utils/formHelpers';
import { getContrastTextColor } from '../../utils/landingHelpers';

export default function PublicEventPage() {
  const { slug } = useParams();

  const [event, setEvent] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [responses, setResponses] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [confirmation, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  async function fetchPublicEvent() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.get(`/public/events/${slug}`);
      setEvent(res.data.event);
      setAvailability(res.data.availability);
      const firstOpen = res.data.availability?.categories?.find((c) => c.remainingSeats > 0);
      if (firstOpen) {
        setSelectedCategoryId(firstOpen._id);
      } else if (res.data.availability?.categories?.[0]) {
        setSelectedCategoryId(res.data.availability.categories[0]._id);
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Event not found or not published yet.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPublicEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  function handleFieldChange(fieldId, val) {
    setResponses((prev) => ({ ...prev, [fieldId]: val }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');

    if (!selectedCategoryId) {
      setSubmitError('Please select a ticket category.');
      return;
    }

    const clientErrors = validateDynamicFormClient(event?.formSchema || [], responses);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setSubmitError('Please fix the highlighted form errors below.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await api.post(`/public/events/${slug}/register`, {
        ticketCategoryId: selectedCategoryId,
        responses,
      });
      setConfirmation(res.data);
      setResponses({});
    } catch (err) {
      if (err.response?.data?.fieldErrors) {
        setFieldErrors(err.response.data.fieldErrors);
      }
      setSubmitError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Loading event...</p>
        </div>
      </div>
    );
  }

  if (loadError || !event || !availability) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Event Unavailable</h1>
          <p className="mt-1 text-sm text-slate-500">
            {loadError || 'This event link may be unpublished or invalid.'}
          </p>
        </div>
      </div>
    );
  }

  if (confirmation) {
    const { registration, eventSummary, emailStatus } = confirmation;
    const primaryColor = event?.landingConfig?.theme?.primaryColor || '#2563eb';
  const primaryBtnTextColor = getContrastTextColor(primaryColor);

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
              Registration Confirmed!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Your free spot for <strong>{eventSummary.title}</strong> is reserved.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Registration ID
              </span>
              <span
                className="rounded-lg px-3 py-1 font-mono text-sm font-bold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {registration.registrationCode}
              </span>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Participant</dt>
                <dd className="font-semibold text-slate-900">{registration.participantName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="break-all font-medium text-slate-800">
                  {registration.participantEmail}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Ticket Category</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <Ticket className="h-4 w-4 text-blue-600" />
                  {registration.ticketCategoryName}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="flex items-center gap-1 text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Date
                </dt>
                <dd className="text-slate-800">
                  {new Date(eventSummary.eventDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="flex items-center gap-1 text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> Time
                </dt>
                <dd className="text-slate-800">
                  {eventSummary.startTime} – {eventSummary.endTime}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="flex items-center gap-1 text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />{' '}
                  {eventSummary.mode === 'online' ? 'Platform' : 'Venue'}
                </dt>
                <dd className="text-right text-slate-800">{eventSummary.venue}</dd>
              </div>
            </dl>

            {registration.qrCodeDataUrl && (
              <div className="mt-5 flex flex-col items-center border-t border-slate-200 pt-4 text-center">
                <img
                  src={registration.qrCodeDataUrl}
                  alt={`QR Ticket ${registration.registrationCode}`}
                  className="h-36 w-36 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"
                />
                <a
                  href={registration.qrCodeDataUrl}
                  download={`${registration.registrationCode}-ticket.png`}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download QR Ticket</span>
                </a>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-800">
            <Mail className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {emailStatus?.sent
                ? `Confirmation email sent to ${registration.participantEmail}.`
                : `Confirmation email generated for ${registration.participantEmail} (configure SMTP in server/.env for live inbox delivery).`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              fetchPublicEvent();
            }}
            className="mt-6 w-full rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Event Page
          </button>
        </div>
      </div>
    );
  }

  const primaryColor = event?.landingConfig?.theme?.primaryColor || '#2563eb';
  const primaryBtnTextColor = getContrastTextColor(primaryColor);

  const ticketAndFormSlot = (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Register for Free</h3>
          <p className="text-xs text-slate-500">
            {availability.isOpen
              ? `${availability.overallRemainingSeats} seats remaining`
              : 'Registration closed'}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{
            backgroundColor: availability.isOpen ? primaryColor : '#64748b',
            color: availability.isOpen ? primaryBtnTextColor : '#ffffff',
          }}
        >
          {availability.isOpen ? 'Open' : 'Closed'}
        </span>
      </div>

      {!availability.isOpen ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-amber-600" />
          <p className="mt-2 text-sm font-semibold text-amber-900">
            {availability.closedMessage}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Ticket Category Selector */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Select Ticket Category *
            </label>
            <div className="space-y-2">
              {availability.categories.map((cat) => {
                const soldOut = cat.remainingSeats <= 0;
                const selected = selectedCategoryId === cat._id;
                return (
                  <label
                    key={cat._id}
                    className={`flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition ${
                      soldOut
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                        : selected
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="ticketCategory"
                        disabled={soldOut}
                        checked={selected}
                        onChange={() => setSelectedCategoryId(cat._id)}
                        className="mt-0.5 text-blue-600"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-slate-500">{cat.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs font-bold text-emerald-700">Free</span>
                      <span className="text-[11px] text-slate-500">
                        {soldOut ? 'Sold out' : `${cat.remainingSeats} left`}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Dynamic Registration Form */}
          <DynamicFormFields
            fields={event.formSchema || []}
            values={responses}
            errors={fieldErrors}
            onChange={handleFieldChange}
          />

          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl border border-black/10 py-3 text-sm font-bold shadow-sm transition hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: primaryColor, color: primaryBtnTextColor }}
          >
            {submitting ? 'Submitting Registration...' : 'Complete Free Registration'}
          </button>
        </form>
      )}
    </div>
  );

  return (
    <LandingRenderer
      event={event}
      landingConfig={event.landingConfig}
      ticketSlot={ticketAndFormSlot}
    />
  );
}
