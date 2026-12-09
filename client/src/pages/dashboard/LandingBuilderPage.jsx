import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Monitor,
  Palette,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import Toast from '../../components/common/Toast';
import EventWorkspaceHeader from '../../components/dashboard/EventWorkspaceHeader';
import SectionDataEditor from '../../components/builders/SectionDataEditor';
import DynamicFormFields from '../../components/public/DynamicFormFields';
import LandingRenderer from '../../components/public/LandingRenderer';
import {
  COLOR_PRESETS,
  FONT_OPTIONS,
  SECTION_CATALOG,
  createDefaultSection,
  moveArrayItem,
} from '../../utils/landingHelpers';
import api, { resolveAssetUrl } from '../../api/axios';

export default function LandingBuilderPage() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [ticketCategories, setTicketCategories] = useState([]);
  const [config, setConfig] = useState(null);
  const [builderTab, setBuilderTab] = useState('appearance');
  const [expandedSectionId, setExpandedSectionId] = useState('sec-about');
  const [newSectionType, setNewSectionType] = useState('about');
  const [newHighlight, setNewHighlight] = useState('');

  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const isInitialLoadRef = useRef(true);
  const autoSaveTimerRef = useRef(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await api.get(`/events/${id}`);
        if (!active) return;
        const ev = res.data.event;
        setEvent(ev);
        setTicketCategories(res.data.ticketCategories || []);
        const loadedConfig = ev.landingConfig || {
          templateId: 'modern',
          theme: { primaryColor: '#2563eb', accentColor: '#0f172a', fontFamily: 'Inter' },
          hero: {
            heading: ev.title,
            subheading: ev.description,
            bannerUrl: ev.bannerUrl,
            highlights: [],
          },
          sections: [],
        };
        setConfig(loadedConfig);
        if (loadedConfig.sections?.[0]?.id) {
          setExpandedSectionId(loadedConfig.sections[0].id);
        }
        isInitialLoadRef.current = true;
        setHasUnsavedChanges(false);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load landing builder.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id]);

  const persistLandingConfig = useCallback(
    async (configToSave, { showToast = false } = {}) => {
      if (!configToSave || (configToSave.hero?.heading || '').trim().length < 2) {
        return;
      }
      setError('');
      setSaving(true);
      try {
        const res = await api.patch(`/events/${id}/landing`, configToSave);
        setEvent(res.data.event);
        setHasUnsavedChanges(false);
        if (showToast) {
          setToast({ type: 'success', message: 'Landing page saved successfully!' });
        }
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to save landing page.';
        setError(msg);
        if (showToast) {
          setToast({ type: 'error', message: msg });
        }
      } finally {
        setSaving(false);
      }
    },
    [id]
  );

  // Debounced auto-save so theme, font, color, and section edits persist across page refresh
  useEffect(() => {
    if (!config || loading) return;
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }

    setHasUnsavedChanges(true);
    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      persistLandingConfig(config, { showToast: false });
    }, 900);

    return () => clearTimeout(autoSaveTimerRef.current);
  }, [config, loading, persistLandingConfig]);

  async function handleBannerUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setConfig((prev) => ({
        ...prev,
        hero: { ...prev.hero, bannerUrl: res.data.url },
      }));
      setToast({ type: 'success', message: 'Banner uploaded!' });
    } catch (err) {
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Banner upload failed.',
      });
    } finally {
      setUploadingBanner(false);
    }
  }

  function addHighlight() {
    const text = newHighlight.trim();
    if (!text) return;
    setConfig((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        highlights: [...(prev.hero.highlights || []), text],
      },
    }));
    setNewHighlight('');
  }

  function removeHighlight(index) {
    setConfig((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        highlights: (prev.hero.highlights || []).filter((_, i) => i !== index),
      },
    }));
  }

  function handleMoveSection(index, direction) {
    setConfig((prev) => ({
      ...prev,
      sections: moveArrayItem(prev.sections, index, direction),
    }));
  }

  function handleSectionChange(index, updated) {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === index ? updated : s)),
    }));
  }

  function handleAddSection() {
    const created = createDefaultSection(newSectionType, event || {});
    setConfig((prev) => ({
      ...prev,
      sections: [...prev.sections, created],
    }));
    setExpandedSectionId(created.id);
  }

  function handleRemoveSection(index) {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== index),
    }));
  }

  async function handleManualSave() {
    clearTimeout(autoSaveTimerRef.current);
    await persistLandingConfig(config, { showToast: true });
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : !event || !config ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error || 'Event not found.'}
          </div>
        ) : (
          <>
            <EventWorkspaceHeader event={event} onEventUpdated={setEvent} />

            {/* Action Toolbar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBuilderTab('appearance')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-3.5 ${
                    builderTab === 'appearance'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>Template, Hero &amp; Theme</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderTab('sections')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-3.5 ${
                    builderTab === 'sections'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>Sections ({config.sections.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  {saving ? (
                    'Saving changes...'
                  ) : hasUnsavedChanges ? (
                    'Pending save...'
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Saved</span>
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:px-3.5"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview Page</span>
                </button>
                <button
                  type="button"
                  onClick={handleManualSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 sm:px-4"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Landing Page'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Split Editor + Live Preview */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Editor Panel */}
              <div className="min-w-0 space-y-4 lg:col-span-5">
                {builderTab === 'appearance' ? (
                  <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    {/* Template Picker */}
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Layout Template
                      </label>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[
                          { id: 'modern', name: 'Modern Gradient', desc: 'Bold banner hero + cards' },
                          { id: 'editorial', name: 'Editorial Clean', desc: 'Crisp light magazine look' },
                        ].map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setConfig({ ...config, templateId: tpl.id })}
                            className={`rounded-xl border p-3 text-left transition ${
                              config.templateId === tpl.id
                                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <p className="text-sm font-bold text-slate-900">{tpl.name}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{tpl.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Theme Colors & Font */}
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Colors &amp; Typography
                      </label>
                      <div className="mb-3 flex flex-wrap gap-2">
                        {COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() =>
                              setConfig({
                                ...config,
                                theme: {
                                  ...config.theme,
                                  primaryColor: preset.primary,
                                  accentColor: preset.accent,
                                },
                              })
                            }
                            title={preset.name}
                            className="flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <span>{preset.name}</span>
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs text-slate-600">Primary</label>
                          <input
                            type="color"
                            value={config.theme.primaryColor}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                theme: { ...config.theme, primaryColor: e.target.value },
                              })
                            }
                            className="h-9 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-slate-600">Accent</label>
                          <input
                            type="color"
                            value={config.theme.accentColor}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                theme: { ...config.theme, accentColor: e.target.value },
                              })
                            }
                            className="h-9 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-slate-600">Font</label>
                          <select
                            value={config.theme.fontFamily}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                theme: { ...config.theme, fontFamily: e.target.value },
                              })
                            }
                            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs"
                          >
                            {FONT_OPTIONS.map((font) => (
                              <option key={font} value={font}>
                                {font}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Hero Heading, Subheading, Banner & Highlights */}
                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Hero Content &amp; Banner
                      </label>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Page Heading *
                        </label>
                        <input
                          type="text"
                          value={config.hero.heading}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              hero: { ...config.hero, heading: e.target.value },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Subtitle / Tagline
                        </label>
                        <textarea
                          rows={2}
                          value={config.hero.subheading || ''}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              hero: { ...config.hero, subheading: e.target.value },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Custom Banner Image
                        </label>
                        {config.hero.bannerUrl && (
                          <img
                            src={resolveAssetUrl(config.hero.bannerUrl)}
                            alt="Hero banner"
                            className="mb-2 h-24 w-full rounded-lg border border-slate-200 object-cover"
                          />
                        )}
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploadingBanner ? 'Uploading...' : 'Upload Custom Banner'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleBannerUpload}
                          />
                        </label>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Event Highlights
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newHighlight}
                            onChange={(e) => setNewHighlight(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addHighlight();
                              }
                            }}
                            placeholder="e.g. Free Certificates, Swags & Lunch"
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={addHighlight}
                            className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Add
                          </button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(config.hero.highlights || []).map((h, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                            >
                              <span>{h}</span>
                              <button
                                type="button"
                                onClick={() => removeHighlight(idx)}
                                className="hover:text-red-600"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    {/* Add Section Control */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
                      <select
                        value={newSectionType}
                        onChange={(e) => setNewSectionType(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                      >
                        {SECTION_CATALOG.map((item) => (
                          <option key={item.type} value={item.type}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddSection}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Section</span>
                      </button>
                    </div>

                    {/* Sections List with Up/Down Reorder + Toggle + Delete */}
                    <div className="space-y-2.5">
                      {config.sections.map((section, idx) => {
                        const isOpen = expandedSectionId === section.id;
                        return (
                          <div
                            key={section.id}
                            className="rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSectionId(isOpen ? null : section.id)
                                }
                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                              >
                                {isOpen ? (
                                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                                )}
                                <span className="truncate text-sm font-semibold text-slate-900">
                                  {section.title}
                                </span>
                                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">
                                  {section.type}
                                </span>
                              </button>

                              <div className="flex shrink-0 items-center gap-1">
                                <label className="mr-1 inline-flex cursor-pointer items-center gap-1 text-[11px] text-slate-600">
                                  <input
                                    type="checkbox"
                                    checked={section.enabled !== false}
                                    onChange={(e) =>
                                      handleSectionChange(idx, {
                                        ...section,
                                        enabled: e.target.checked,
                                      })
                                    }
                                    className="rounded border-slate-300 text-blue-600"
                                  />
                                  <span>Show</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleMoveSection(idx, -1)}
                                  disabled={idx === 0}
                                  title="Move up"
                                  className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveSection(idx, 1)}
                                  disabled={idx === config.sections.length - 1}
                                  title="Move down"
                                  className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSection(idx)}
                                  title="Remove section"
                                  className="rounded border border-slate-200 p-1 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <SectionDataEditor
                                section={section}
                                onChange={(updated) => handleSectionChange(idx, updated)}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Live Preview Panel */}
              <div className="min-w-0 lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5">
                    <span className="truncate text-xs font-semibold text-slate-600">
                      Live Page Preview (/event/{event.slug})
                    </span>
                    <div className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 sm:flex">
                      <button
                        type="button"
                        onClick={() => setPreviewDevice('desktop')}
                        title="Desktop view"
                        className={`rounded-md p-1.5 ${
                          previewDevice === 'desktop'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <Monitor className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice('mobile')}
                        title="Mobile view"
                        className={`rounded-md p-1.5 ${
                          previewDevice === 'mobile'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center bg-slate-200/60 p-2 sm:p-3">
                    <div
                      className={`max-h-[75vh] overflow-y-auto overflow-x-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all ${
                        previewDevice === 'mobile' ? 'w-full max-w-[375px]' : 'w-full'
                      }`}
                    >
                      <LandingRenderer
                        event={event}
                        landingConfig={config}
                        forceMobile={previewDevice === 'mobile'}
                        ticketSlot={
                          <div>
                            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                              <div>
                                <h3 className="text-base font-bold text-slate-900">
                                  Register for Free
                                </h3>
                                <p className="text-xs text-slate-500">Live form preview</p>
                              </div>
                              <span
                                className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                                style={{ backgroundColor: config.theme?.primaryColor || '#2563eb' }}
                              >
                                Preview
                              </span>
                            </div>

                            {ticketCategories.length > 0 && (
                              <div className="mb-4 space-y-2">
                                {ticketCategories.map((cat) => (
                                  <div
                                    key={cat._id || cat.name}
                                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                                  >
                                    <span className="font-semibold text-slate-800">{cat.name}</span>
                                    <span className="text-emerald-700 font-semibold">
                                      Free ({Math.max(0, (cat.quantity || 0) - (cat.bookedCount || 0))} left)
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <DynamicFormFields
                              fields={event.formSchema || []}
                              values={{}}
                              errors={{}}
                              onChange={() => {}}
                              disabled
                            />

                            <button
                              type="button"
                              disabled
                              className="mt-4 w-full rounded-xl py-2.5 text-xs font-bold text-white opacity-90"
                              style={{ backgroundColor: config.theme?.primaryColor || '#2563eb' }}
                            >
                              Complete Free Registration
                            </button>
                          </div>
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Fullscreen Preview Modal */}
      {fullPreviewOpen && event && config && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/80 backdrop-blur-sm">
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white sm:px-6">
            <span className="truncate text-sm font-semibold">
              Pre-Publish Preview — {event.title}
            </span>
            <button
              type="button"
              onClick={() => setFullPreviewOpen(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              <span>Close Preview</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <LandingRenderer
              event={event}
              landingConfig={config}
              ticketSlot={
                <div>
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Register for Free</h3>
                      <p className="text-xs text-slate-500">Live form preview</p>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                      style={{ backgroundColor: config.theme?.primaryColor || '#2563eb' }}
                    >
                      Preview
                    </span>
                  </div>
                  <DynamicFormFields
                    fields={event.formSchema || []}
                    values={{}}
                    errors={{}}
                    onChange={() => {}}
                    disabled
                  />
                </div>
              }
            />
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
