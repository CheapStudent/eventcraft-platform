import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ImagePlus } from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import TicketCategoriesEditor from '../../components/dashboard/TicketCategoriesEditor';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

const CATEGORIES = [
  'Technology',
  'Hackathon',
  'Workshop',
  'Conference',
  'Cultural',
  'Business',
  'Webinar',
  'Other',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function defaultDateTimeLocal(daysOffset = 0, hour = '09:00') {
  const d = new Date(Date.now() + daysOffset * 24 * 60 * 60 * 1000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hour}`;
}

function inputClass(hasError) {
  return `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 ${
    hasError
      ? 'border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-red-500/20'
      : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500/20'
  }`;
}

export default function CreateEventPage() {
  const { organization } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technology',
    eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '17:00',
    mode: 'offline',
    venue: '',
    organizerName: organization?.name || '',
    contactEmail: organization?.email || '',
    contactPhone: organization?.phone || '',
  });

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');

  const [maxCapacity, setMaxCapacity] = useState(200);
  const [regStartDate, setRegStartDate] = useState(defaultDateTimeLocal(0, '09:00'));
  const [regEndDate, setRegEndDate] = useState(defaultDateTimeLocal(6, '23:59'));
  const [ticketCategories, setTicketCategories] = useState([
    { name: 'General Pass', description: 'Standard free entry', quantity: 150, bookedCount: 0 },
    { name: 'VIP Pass', description: 'Priority seating', quantity: 50, bookedCount: 0 },
  ]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleFileChange(e, type) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (type === 'banner') {
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    } else {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  }

  function validateStep(currentStep) {
    const errors = {};

    if (currentStep === 1) {
      const title = form.title.trim();
      const description = form.description.trim();
      const venue = form.venue.trim();

      if (!title) {
        errors.title = 'Event name is required.';
      } else if (title.length < 3) {
        errors.title = 'Event name must be at least 3 characters.';
      }

      if (!form.category) {
        errors.category = 'Category is required.';
      }

      if (!description) {
        errors.description = 'Event description is required.';
      } else if (description.length < 10) {
        errors.description = 'Description must be at least 10 characters.';
      }

      if (!form.eventDate) {
        errors.eventDate = 'Event date is required.';
      }

      if (!form.startTime) {
        errors.startTime = 'Start time is required.';
      }

      if (!form.endTime) {
        errors.endTime = 'End time is required.';
      } else if (form.startTime && form.endTime <= form.startTime) {
        errors.endTime = 'End time must be after start time.';
      }

      if (!venue) {
        errors.venue =
          form.mode === 'online'
            ? 'Meeting link or platform is required.'
            : 'Venue or location is required.';
      } else if (venue.length < 2) {
        errors.venue = 'Venue must be at least 2 characters.';
      }
    }

    if (currentStep === 2) {
      if (!form.organizerName.trim()) {
        errors.organizerName = 'Organizer name is required.';
      } else if (form.organizerName.trim().length < 2) {
        errors.organizerName = 'Organizer name must be at least 2 characters.';
      }

      if (!form.contactEmail.trim()) {
        errors.contactEmail = 'Contact email is required.';
      } else if (!EMAIL_REGEX.test(form.contactEmail.trim())) {
        errors.contactEmail = 'Please provide a valid contact email.';
      }
    }

    if (currentStep === 3) {
      if (!maxCapacity || Number(maxCapacity) < 1) {
        errors.maxCapacity = 'Maximum capacity must be at least 1.';
      }
      if (!regStartDate) {
        errors.regStartDate = 'Registration start date is required.';
      }
      if (!regEndDate) {
        errors.regEndDate = 'Registration close date is required.';
      } else if (regStartDate && new Date(regEndDate) <= new Date(regStartDate)) {
        errors.regEndDate = 'Registration close date must be after open date.';
      }
      if (ticketCategories.some((c) => !c.name.trim() || Number(c.quantity) < 1)) {
        errors.categories = 'Every ticket category needs a name and quantity of at least 1.';
      }
    }

    return errors;
  }

  function handleNext() {
    const errors = validateStep(step);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please fill in all required fields highlighted below.');
      return;
    }
    setFieldErrors({});
    setError('');
    setStep((s) => s + 1);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errors = validateStep(3);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0] || 'Please fill in all required fields.');
      return;
    }

    setFieldErrors({});
    setError('');
    setSubmitting(true);

    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, val]) => payload.append(key, val));
      if (bannerFile) payload.append('banner', bannerFile);
      if (logoFile) payload.append('logo', logoFile);

      const eventRes = await api.post('/events', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const createdEvent = eventRes.data.event;

      await api.put(`/events/${createdEvent._id}/tickets`, {
        maxCapacity: Number(maxCapacity),
        regStartDate: new Date(regStartDate).toISOString(),
        regEndDate: new Date(regEndDate).toISOString(),
        categories: ticketCategories.map((cat) => ({
          name: cat.name.trim(),
          description: cat.description?.trim() || '',
          quantity: Number(cat.quantity),
        })),
      });

      navigate(`/dashboard/events/${createdEvent._id}/edit`);
    } catch (err) {
      if (err.response?.data?.fieldErrors) {
        setFieldErrors(err.response.data.fieldErrors);
      }
      setError(err.response?.data?.message || 'Could not create event. Please review inputs.');
    } finally {
      setSubmitting(false);
    }
  }

  const stepLabels = [
    'Basic Details & Schedule',
    'Organizer, Contact & Media',
    'Tickets & Capacity',
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="mt-1 text-sm text-slate-500">
            Follow the 3 quick steps to set up your event and ticket limits. Fields marked{' '}
            <span className="text-red-500">*</span> are required.
          </p>

          {/* Step Progress Bar */}
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {stepLabels.map((label, idx) => {
              const num = idx + 1;
              const active = step === num;
              const done = step > num;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                      active
                        ? 'bg-blue-600 text-white'
                        : done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : num}
                  </span>
                  <span className="truncate">{label}</span>
                </div>
              );
            })}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {step === 1 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ev-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Event Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-title"
                      name="title"
                      type="text"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="TechFest 2027"
                      className={inputClass(fieldErrors.title)}
                      required
                    />
                    {fieldErrors.title && (
                      <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.title}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="ev-category"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="ev-category"
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      className={inputClass(fieldErrors.category)}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.category && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {fieldErrors.category}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ev-description"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="ev-description"
                    name="description"
                    rows={4}
                    value={form.description}
                    onChange={handleChange}
                    placeholder="What is this event about?"
                    className={inputClass(fieldErrors.description)}
                    required
                  />
                  {fieldErrors.description && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="ev-date" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Event Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-date"
                      name="eventDate"
                      type="date"
                      value={form.eventDate}
                      onChange={handleChange}
                      className={inputClass(fieldErrors.eventDate)}
                      required
                    />
                    {fieldErrors.eventDate && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {fieldErrors.eventDate}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="ev-start" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-start"
                      name="startTime"
                      type="time"
                      value={form.startTime}
                      onChange={handleChange}
                      className={inputClass(fieldErrors.startTime)}
                      required
                    />
                    {fieldErrors.startTime && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {fieldErrors.startTime}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="ev-end" className="mb-1.5 block text-sm font-medium text-slate-700">
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-end"
                      name="endTime"
                      type="time"
                      value={form.endTime}
                      onChange={handleChange}
                      className={inputClass(fieldErrors.endTime)}
                      required
                    />
                    {fieldErrors.endTime && (
                      <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.endTime}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="ev-mode" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Event Mode <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="ev-mode"
                      name="mode"
                      value={form.mode}
                      onChange={handleChange}
                      className={inputClass(false)}
                    >
                      <option value="offline">Offline (In-Person)</option>
                      <option value="online">Online (Virtual)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ev-venue" className="mb-1.5 block text-sm font-medium text-slate-700">
                      {form.mode === 'online' ? 'Meeting Link / Platform' : 'Venue / Location'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-venue"
                      name="venue"
                      type="text"
                      value={form.venue}
                      onChange={handleChange}
                      placeholder={
                        form.mode === 'online'
                          ? 'Zoom / Google Meet link (shared on confirmation)'
                          : 'Main Auditorium, Delhi'
                      }
                      className={inputClass(fieldErrors.venue)}
                      required
                    />
                    {fieldErrors.venue && (
                      <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.venue}</p>
                    )}
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="ev-org-name"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Organizer Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-org-name"
                      name="organizerName"
                      type="text"
                      value={form.organizerName}
                      onChange={handleChange}
                      className={inputClass(fieldErrors.organizerName)}
                      required
                    />
                    {fieldErrors.organizerName && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {fieldErrors.organizerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="ev-contact-email"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Contact Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ev-contact-email"
                      name="contactEmail"
                      type="email"
                      value={form.contactEmail}
                      onChange={handleChange}
                      className={inputClass(fieldErrors.contactEmail)}
                      required
                    />
                    {fieldErrors.contactEmail && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {fieldErrors.contactEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="ev-contact-phone"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Contact Phone
                    </label>
                    <input
                      id="ev-contact-phone"
                      name="contactPhone"
                      type="tel"
                      value={form.contactPhone}
                      onChange={handleChange}
                      className={inputClass(false)}
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Event Banner Image
                    </label>
                    {bannerPreview ? (
                      <img
                        src={bannerPreview}
                        alt="Banner preview"
                        className="mb-3 h-36 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="mb-3 flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                        <ImagePlus className="mb-1 h-6 w-6" />
                        <span>Recommended 16:9 banner</span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => handleFileChange(e, 'banner')}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:font-semibold file:text-blue-700"
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Event Logo
                    </label>
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="mb-3 h-36 w-36 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="mb-3 flex h-36 w-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                        <ImagePlus className="mb-1 h-6 w-6" />
                        <span>Square icon/logo</span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => handleFileChange(e, 'logo')}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:font-semibold file:text-blue-700"
                    />
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <TicketCategoriesEditor
                maxCapacity={maxCapacity}
                onMaxCapacityChange={setMaxCapacity}
                regStartDate={regStartDate}
                onRegStartDateChange={setRegStartDate}
                regEndDate={regEndDate}
                onRegEndDateChange={setRegEndDate}
                categories={ticketCategories}
                onCategoriesChange={setTicketCategories}
              />
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-5">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setFieldErrors({});
                    setStep((s) => s - 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <span>Next Step</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? 'Creating Event...' : 'Create Event & Save Tickets'}
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
