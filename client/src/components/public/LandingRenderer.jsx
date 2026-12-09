import {
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { resolveAssetUrl } from '../../api/axios';

function renderSectionBody(section, primaryColor, forceMobile) {
  const data = section.data || {};

  switch (section.type) {
    case 'about':
      return (
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-600 sm:text-base">
          {data.content || 'Add your event story and details in the builder.'}
        </p>
      );

    case 'schedule': {
      const items = data.items || [];
      if (!items.length) {
        return <p className="text-sm text-slate-400">No schedule items added yet.</p>;
      }
      return (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 ${
                forceMobile ? '' : 'sm:flex-row sm:items-start sm:gap-4'
              }`}
            >
              <span
                className="inline-flex w-fit shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {item.time || 'TBA'}
              </span>
              <div className="min-w-0">
                <h4 className="break-words font-semibold text-slate-900">
                  {item.title || 'Session'}
                </h4>
                {item.speaker && (
                  <p className="text-xs font-medium text-slate-500">By {item.speaker}</p>
                )}
                {item.description && (
                  <p className="mt-1 break-words text-sm text-slate-600">{item.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'speakers': {
      const items = data.items || [];
      if (!items.length) {
        return <p className="text-sm text-slate-400">No speakers added yet.</p>;
      }
      return (
        <div
          className={`grid gap-4 ${
            forceMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {items.map((speaker, idx) => (
            <div
              key={idx}
              className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                {speaker.photoUrl ? (
                  <img
                    src={resolveAssetUrl(speaker.photoUrl)}
                    alt={speaker.name}
                    className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {(speaker.name || 'S').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="truncate font-semibold text-slate-900">
                    {speaker.name || 'Speaker'}
                  </h4>
                  {speaker.role && (
                    <p className="truncate text-xs text-slate-500">{speaker.role}</p>
                  )}
                </div>
              </div>
              {speaker.bio && (
                <p className="mt-3 break-words text-xs leading-relaxed text-slate-600">
                  {speaker.bio}
                </p>
              )}
            </div>
          ))}
        </div>
      );
    }

    case 'sponsors': {
      const items = data.items || [];
      if (!items.length) {
        return <p className="text-sm text-slate-400">No sponsors added yet.</p>;
      }
      return (
        <div
          className={`grid gap-4 ${
            forceMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
          }`}
        >
          {items.map((sponsor, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center"
            >
              {sponsor.logoUrl ? (
                <img
                  src={resolveAssetUrl(sponsor.logoUrl)}
                  alt={sponsor.name}
                  className="mb-2 h-12 max-w-[140px] object-contain"
                />
              ) : (
                <div className="mb-2 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700">
                  {sponsor.name || 'Sponsor'}
                </div>
              )}
              <p className="text-sm font-semibold text-slate-900">{sponsor.name}</p>
              {sponsor.tier && (
                <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  {sponsor.tier}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    }

    case 'venue':
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-start gap-3">
            {data.mode === 'online' ? (
              <Globe className="mt-0.5 h-5 w-5 shrink-0" style={{ color: primaryColor }} />
            ) : (
              <MapPin className="mt-0.5 h-5 w-5 shrink-0" style={{ color: primaryColor }} />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {data.mode === 'online' ? 'Online Event' : 'In-Person Venue'}
              </p>
              <p className="mt-0.5 break-words text-sm font-semibold text-slate-900">
                {data.venue || 'Venue details will be shared soon.'}
              </p>
              {data.instructions && (
                <p className="mt-2 whitespace-pre-line break-words text-xs text-slate-600">
                  {data.instructions}
                </p>
              )}
            </div>
          </div>
        </div>
      );

    case 'faq': {
      const items = data.items || [];
      if (!items.length) {
        return <p className="text-sm text-slate-400">No FAQs added yet.</p>;
      }
      return (
        <div className="space-y-3">
          {items.map((faq, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="flex items-start gap-2 text-sm font-semibold text-slate-900">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                <span className="break-words">{faq.question || 'Question'}</span>
              </h4>
              <p className="mt-1.5 break-words pl-6 text-sm text-slate-600">
                {faq.answer || 'Answer pending.'}
              </p>
            </div>
          ))}
        </div>
      );
    }

    case 'contact':
      return (
        <div
          className={`grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 ${
            forceMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5 text-sm text-slate-700">
            <User className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
            <span className="break-words">{data.organizerName || 'Organizer'}</span>
          </div>
          <div className="flex min-w-0 items-center gap-2.5 text-sm text-slate-700">
            <Mail className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
            <span className="break-all">{data.email || 'Not specified'}</span>
          </div>
          <div className="flex min-w-0 items-center gap-2.5 text-sm text-slate-700">
            <Phone className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
            <span className="break-all">{data.phone || 'Not specified'}</span>
          </div>
        </div>
      );

    default:
      return null;
  }
}

export default function LandingRenderer({
  event,
  landingConfig,
  ticketSlot = null,
  forceMobile = false,
}) {
  const config = landingConfig || event?.landingConfig || {};
  const templateId = config.templateId || 'modern';
  const theme = config.theme || {
    primaryColor: '#2563eb',
    accentColor: '#0f172a',
    fontFamily: 'Inter',
  };
  const hero = config.hero || {};
  const sections = (config.sections || []).filter((s) => s.enabled !== false);
  const bannerUrl = hero.bannerUrl || event?.bannerUrl;

  const formattedDate = event?.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Date TBA';

  const isEditorial = templateId === 'editorial';

  return (
    <div
      className="min-h-full overflow-x-hidden bg-slate-50 text-slate-900"
      style={{ fontFamily: `"${theme.fontFamily || 'Inter'}", sans-serif` }}
    >
      {/* Hero Header */}
      {isEditorial ? (
        <header className="border-b border-slate-200 bg-white">
          <div className={`mx-auto max-w-5xl ${forceMobile ? 'px-4 py-6' : 'px-4 py-8 sm:px-6 sm:py-10'}`}>
            <div className="flex flex-wrap items-center gap-2">
              {event?.category && (
                <span
                  className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {event.category}
                </span>
              )}
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                {event?.mode || 'offline'} Event
              </span>
            </div>

            <h1
              className={`mt-4 break-words font-extrabold tracking-tight ${
                forceMobile ? 'text-2xl' : 'text-2xl sm:text-4xl lg:text-5xl'
              }`}
              style={{ color: theme.accentColor }}
            >
              {hero.heading || event?.title || 'Event Title'}
            </h1>
            {hero.subheading && (
              <p
                className={`mt-3 max-w-3xl break-words text-slate-600 ${
                  forceMobile ? 'text-sm' : 'text-sm sm:text-base lg:text-lg'
                }`}
              >
                {hero.subheading}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-600 sm:gap-4 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" style={{ color: theme.primaryColor }} />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0" style={{ color: theme.primaryColor }} />
                {event?.startTime} – {event?.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0" style={{ color: theme.primaryColor }} />
                {event?.venue}
              </span>
            </div>

            {hero.highlights?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {hero.highlights.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: theme.primaryColor }}
                    />
                    {item}
                  </span>
                ))}
              </div>
            )}

            {bannerUrl && (
              <img
                src={resolveAssetUrl(bannerUrl)}
                alt={hero.heading || event?.title}
                className={`mt-6 w-full rounded-2xl border border-slate-200 object-cover ${
                  forceMobile ? 'h-44' : 'h-48 sm:h-72 lg:h-80'
                }`}
              />
            )}
          </div>
        </header>
      ) : (
        <header
          className="relative overflow-hidden text-white"
          style={{
            background: `linear-gradient(135deg, ${theme.accentColor} 0%, ${theme.primaryColor} 100%)`,
          }}
        >
          {bannerUrl && (
            <img
              src={resolveAssetUrl(bannerUrl)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-overlay"
            />
          )}
          <div
            className={`relative mx-auto max-w-5xl ${
              forceMobile ? 'px-4 py-8' : 'px-4 py-10 sm:px-6 sm:py-16'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              {event?.logoUrl && (
                <img
                  src={resolveAssetUrl(event.logoUrl)}
                  alt="Logo"
                  className="h-10 w-10 rounded-lg border border-white/30 bg-white object-cover"
                />
              )}
              {event?.category && (
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                  {event.category}
                </span>
              )}
              <span className="rounded-full bg-black/20 px-3 py-1 text-xs font-medium capitalize">
                {event?.mode || 'offline'}
              </span>
            </div>

            <h1
              className={`mt-4 break-words font-extrabold tracking-tight ${
                forceMobile ? 'text-2xl' : 'text-2xl sm:text-4xl lg:text-5xl'
              }`}
            >
              {hero.heading || event?.title || 'Event Title'}
            </h1>
            {hero.subheading && (
              <p
                className={`mt-3 max-w-3xl break-words text-white/90 ${
                  forceMobile ? 'text-sm' : 'text-sm sm:text-base lg:text-lg'
                }`}
              >
                {hero.subheading}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3 text-xs text-white/90 sm:gap-4 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0" />
                {event?.startTime} – {event?.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0" />
                {event?.venue}
              </span>
            </div>

            {hero.highlights?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {hero.highlights.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Content Sections */}
      <main
        className={`mx-auto grid max-w-5xl gap-6 ${
          forceMobile ? 'grid-cols-1 px-4 py-6' : 'grid-cols-1 px-4 py-8 sm:px-6 lg:grid-cols-3 lg:gap-8 lg:py-10'
        }`}
      >
        <div className={`min-w-0 space-y-5 ${forceMobile ? '' : 'lg:col-span-2 lg:space-y-6'}`}>
          {sections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No sections enabled yet. Turn sections on from the Landing Page Builder.
            </div>
          ) : (
            sections.map((section) => (
              <section
                key={section.id}
                className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${
                  isEditorial ? 'border-l-4' : ''
                }`}
                style={isEditorial ? { borderLeftColor: theme.primaryColor } : undefined}
              >
                <h2
                  className="mb-3 break-words text-base font-bold tracking-tight sm:mb-4 sm:text-lg"
                  style={{ color: theme.accentColor }}
                >
                  {section.title}
                </h2>
                {renderSectionBody(section, theme.primaryColor, forceMobile)}
              </section>
            ))
          )}
        </div>

        {/* Registration Sidebar */}
        <aside className={`min-w-0 ${forceMobile ? '' : 'lg:col-span-1'}`}>
          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            {ticketSlot || (
              <div className="text-center">
                <span
                  className="inline-block rounded-full px-3 py-1 text-xs font-semibold text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Free Registration
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  Registration Preview
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Ticket categories and registration form fields configured for this event will
                  appear here on the live public page.
                </p>
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
