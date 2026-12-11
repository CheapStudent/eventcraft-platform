import { useEffect, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import { Lock, Save } from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import Toast from '../../components/common/Toast';
import EventWorkspaceHeader from '../../components/dashboard/EventWorkspaceHeader';
import TicketCategoriesEditor from '../../components/dashboard/TicketCategoriesEditor';
import api, { resolveAssetUrl } from '../../api/axios';

function toDateTimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function EventEditPage() {
  const { id } = useParams();
  const outlet = useOutletContext();
  const isNested = Boolean(outlet);

  const [standaloneEvent, setStandaloneEvent] = useState(null);
  const event = isNested ? outlet.event : standaloneEvent;
  const setEvent = isNested ? outlet.setEvent : setStandaloneEvent;

  const [form, setForm] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  const [maxCapacity, setMaxCapacity] = useState(100);
  const [regStartDate, setRegStartDate] = useState('');
  const [regEndDate, setRegEndDate] = useState('');
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(!isNested);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toast, setToast] = useState(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [savingTickets, setSavingTickets] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  function hydrateFromEvent(ev, ticketList = []) {
    if (!ev) return;
    setForm({
      title: ev.title,
      description: ev.description,
      category: ev.category,
      eventDate: new Date(ev.eventDate).toISOString().slice(0, 10),
      startTime: ev.startTime,
      endTime: ev.endTime,
      mode: ev.mode,
      venue: ev.venue,
      organizerName: ev.organizerName,
      contactEmail: ev.contactEmail,
      contactPhone: ev.contactPhone || '',
    });
    setMaxCapacity(ev.maxCapacity || 100);
    setRegStartDate(toDateTimeLocal(ev.regStartDate || new Date()));
    setRegEndDate(
      toDateTimeLocal(ev.regEndDate || new Date(Date.now() + 5 * 24 * 60 * 60 * 1000))
    );
    setCategories(
      ticketList?.length
        ? ticketList
        : [{ name: 'General Pass', description: '', quantity: 100, bookedCount: 0 }]
    );
  }

  useEffect(() => {
    if (isNested) {
      hydrateFromEvent(outlet.event, outlet.ticketCategories);
      setLoading(false);
      return;
    }

    let active = true;

    async function loadEvent() {
      try {
        const res = await api.get(`/events/${id}`);
        if (!active) return;

        const ev = res.data.event;
        setStandaloneEvent(ev);
        hydrateFromEvent(ev, res.data.ticketCategories);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load event.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvent();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNested]);

  const isCoreLocked = Boolean(event && event.status !== 'draft');

  async function handleSaveDetails(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingDetails(true);

    try {
      const payload = new FormData();
      if (isCoreLocked) {
        payload.append('title', form.title);
        payload.append('category', form.category);
        payload.append('description', form.description);
      } else {
        Object.entries(form).forEach(([k, v]) => payload.append(k, v));
        if (bannerFile) payload.append('banner', bannerFile);
        if (logoFile) payload.append('logo', logoFile);
      }

      const res = await api.patch(`/events/${id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setEvent(res.data.event);
      setBannerFile(null);
      setLogoFile(null);
      setSuccess('Event details updated successfully.');
      setToast({ type: 'success', message: 'Event details saved successfully!' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update event details.';
      setError(msg);
      setToast({ type: 'error', message: msg });
    } finally {
      setSavingDetails(false);
    }
  }

  async function handleSaveTickets(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingTickets(true);

    try {
      const res = await api.put(`/events/${id}/tickets`, {
        maxCapacity: Number(maxCapacity),
        regStartDate: new Date(regStartDate).toISOString(),
        regEndDate: new Date(regEndDate).toISOString(),
        categories: categories.map((cat) => ({
          ...(cat._id ? { _id: cat._id } : {}),
          name: cat.name.trim(),
          description: cat.description?.trim() || '',
          quantity: Number(cat.quantity),
        })),
      });
      setEvent(res.data.event);
      setCategories(res.data.ticketCategories);
      if (isNested && outlet.setTicketCategories) {
        outlet.setTicketCategories(res.data.ticketCategories);
      }
      setSuccess('Ticket categories & capacity saved.');
      setToast({ type: 'success', message: 'Ticket categories & capacity saved!' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save ticket categories.';
      setError(msg);
      setToast({ type: 'error', message: msg });
    } finally {
      setSavingTickets(false);
    }
  }

  const innerContent = loading || !form ? (
    <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
  ) : !event ? (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
      {error || 'Event not found.'}
    </div>
  ) : (
    <>
      {!isNested && <EventWorkspaceHeader event={event} onEventUpdated={setEvent} />}

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
              >
                {success}
              </div>
            )}

            <div className="space-y-6">
              {/* Event Details Form */}
              <form
                onSubmit={handleSaveDetails}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Event Details &amp; Media</h2>
                  <button
                    type="submit"
                    disabled={savingDetails}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingDetails ? 'Saving...' : 'Save Details'}</span>
                  </button>
                </div>

                {isCoreLocked && (
                  <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span>
                      Schedule, venue, organizer details, and media are locked while this event is{' '}
                      <strong className="capitalize">{event.status}</strong>. Unpublish to Draft to
                      edit them.
                    </span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Event Name
                    </label>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Category
                    </label>
                    <input
                      type="text"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-4">
                  <div>
                    <label
                      htmlFor="edit-event-date"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Date
                    </label>
                    <input
                      id="edit-event-date"
                      type="date"
                      disabled={isCoreLocked}
                      value={form.eventDate}
                      onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-start-time"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Start Time
                    </label>
                    <input
                      id="edit-start-time"
                      type="time"
                      disabled={isCoreLocked}
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-end-time"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      End Time
                    </label>
                    <input
                      id="edit-end-time"
                      type="time"
                      disabled={isCoreLocked}
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-mode"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Mode
                    </label>
                    <select
                      id="edit-mode"
                      disabled={isCoreLocked}
                      value={form.mode}
                      onChange={(e) => setForm({ ...form, mode: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option value="offline">Offline</option>
                      <option value="online">Online</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="edit-venue"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Venue / Link
                    </label>
                    <input
                      id="edit-venue"
                      type="text"
                      disabled={isCoreLocked}
                      value={form.venue}
                      onChange={(e) => setForm({ ...form, venue: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-organizer-name"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Organizer Name
                    </label>
                    <input
                      id="edit-organizer-name"
                      type="text"
                      disabled={isCoreLocked}
                      value={form.organizerName}
                      onChange={(e) => setForm({ ...form, organizerName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-contact-email"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Contact Email
                    </label>
                    <input
                      id="edit-contact-email"
                      type="email"
                      disabled={isCoreLocked}
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      required
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edit-banner"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Update Banner Image
                    </label>
                    {event.bannerUrl && (
                      <img
                        src={resolveAssetUrl(event.bannerUrl)}
                        alt="Current banner"
                        className="mb-2 h-24 w-full rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    <input
                      id="edit-banner"
                      type="file"
                      disabled={isCoreLocked}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-logo"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Update Event Logo
                    </label>
                    {event.logoUrl && (
                      <img
                        src={resolveAssetUrl(event.logoUrl)}
                        alt="Current logo"
                        className="mb-2 h-24 w-24 rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    <input
                      id="edit-logo"
                      type="file"
                      disabled={isCoreLocked}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>
              </form>

              {/* Ticket Categories Form */}
              <form
                onSubmit={handleSaveTickets}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Ticket Categories &amp; Capacity
                  </h2>
                  <button
                    type="submit"
                    disabled={savingTickets}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingTickets ? 'Saving...' : 'Save Tickets'}</span>
                  </button>
                </div>

                <TicketCategoriesEditor
                  maxCapacity={maxCapacity}
                  onMaxCapacityChange={setMaxCapacity}
                  regStartDate={regStartDate}
                  onRegStartDateChange={setRegStartDate}
                  regEndDate={regEndDate}
                  onRegEndDateChange={setRegEndDate}
                  categories={categories}
                  onCategoriesChange={setCategories}
                />
              </form>
            </div>
          </>
        );

  if (isNested) {
    return (
      <>
        {innerContent}
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{innerContent}</main>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
