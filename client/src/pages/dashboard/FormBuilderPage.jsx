import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import Toast from '../../components/common/Toast';
import EventWorkspaceHeader from '../../components/dashboard/EventWorkspaceHeader';
import DynamicFormFields from '../../components/public/DynamicFormFields';
import {
  FIELD_TYPE_OPTIONS,
  OPTION_FIELD_TYPES,
  QUICK_FIELD_PRESETS,
  createFieldFromPreset,
  validateDynamicFormClient,
} from '../../utils/formHelpers';
import { moveArrayItem } from '../../utils/landingHelpers';
import api from '../../api/axios';

export default function FormBuilderPage() {
  const { id } = useParams();
  const outlet = useOutletContext();
  const isNested = Boolean(outlet);

  const [standaloneEvent, setStandaloneEvent] = useState(null);
  const event = isNested ? outlet.event : standaloneEvent;
  const setEvent = isNested ? outlet.setEvent : setStandaloneEvent;

  const [fields, setFields] = useState([]);
  const [newOptionByField, setNewOptionByField] = useState({});

  const [previewValues, setPreviewValues] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});
  const [previewPassed, setPreviewPassed] = useState(false);

  const [loading, setLoading] = useState(!isNested);
  const [saving, setSaving] = useState(false);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const isInitialLoadRef = useRef(true);
  const autoSaveTimerRef = useRef(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  function hydrateFields(ev) {
    setFields(
      ev.formSchema?.length
        ? ev.formSchema
        : [
            createFieldFromPreset({
              label: 'Full Name',
              type: 'short_text',
              required: true,
              placeholder: 'Enter your full name',
            }),
            createFieldFromPreset({
              label: 'Email Address',
              type: 'email',
              required: true,
              placeholder: 'you@example.com',
            }),
          ]
    );
    isInitialLoadRef.current = true;
    setHasUnsaved(false);
  }

  useEffect(() => {
    if (isNested && outlet.event) {
      hydrateFields(outlet.event);
      setLoading(false);
      return;
    }

    let active = true;

    async function load() {
      try {
        const res = await api.get(`/events/${id}`);
        if (!active) return;
        const ev = res.data.event;
        setStandaloneEvent(ev);
        hydrateFields(ev);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load form builder.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNested]);

  const persistFormSchema = useCallback(
    async (fieldsToSave, { showToast = false } = {}) => {
      if (!fieldsToSave || fieldsToSave.length === 0) return;
      const hasInvalid = fieldsToSave.some(
        (f) =>
          !f.label.trim() ||
          (OPTION_FIELD_TYPES.has(f.type) && (f.options || []).filter((o) => o.trim()).length < 1)
      );
      if (hasInvalid) {
        if (showToast) {
          setToast({
            type: 'error',
            message: 'Every field needs a label, and choice fields need at least 1 option.',
          });
        }
        return;
      }

      setError('');
      setSaving(true);
      try {
        const sanitizedFields = fieldsToSave.map((f) => ({
          ...f,
          label: f.label.trim(),
          placeholder: f.placeholder?.trim() || '',
          options: (f.options || []).map((o) => o.trim()).filter(Boolean),
        }));
        const res = await api.patch(`/events/${id}/form`, { fields: sanitizedFields });
        setEvent(res.data.event);
        setHasUnsaved(false);
        if (showToast) {
          setToast({ type: 'success', message: 'Registration form saved successfully!' });
        }
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to save registration form.';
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

  useEffect(() => {
    if (loading || fields.length === 0) return;
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }

    setHasUnsaved(true);
    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      persistFormSchema(fields, { showToast: false });
    }, 900);

    return () => clearTimeout(autoSaveTimerRef.current);
  }, [fields, loading, persistFormSchema]);

  function addPresetField(preset) {
    setFields((prev) => [...prev, createFieldFromPreset(preset)]);
  }

  function updateField(index, patch) {
    setFields((prev) =>
      prev.map((f, idx) => {
        if (idx !== index) return f;
        const next = { ...f, ...patch };
        if (
          patch.type &&
          OPTION_FIELD_TYPES.has(patch.type) &&
          (!next.options || next.options.length === 0)
        ) {
          next.options = ['Option 1', 'Option 2'];
        }
        return next;
      })
    );
  }

  function removeField(index) {
    if (fields.length <= 1) {
      setToast({ type: 'error', message: 'At least one field is required in the form.' });
      return;
    }
    setFields((prev) => prev.filter((_, idx) => idx !== index));
  }

  function addOptionToField(index, fieldId) {
    const raw = (newOptionByField[fieldId] || '').trim();
    if (!raw) return;
    const target = fields[index];
    if ((target.options || []).includes(raw)) return;
    updateField(index, { options: [...(target.options || []), raw] });
    setNewOptionByField((prev) => ({ ...prev, [fieldId]: '' }));
  }

  function removeOptionFromField(index, optIdx) {
    const target = fields[index];
    updateField(index, {
      options: (target.options || []).filter((_, i) => i !== optIdx),
    });
  }

  function handlePreviewTestSubmit(e) {
    e.preventDefault();
    const errs = validateDynamicFormClient(fields, previewValues);
    setPreviewErrors(errs);
    setPreviewPassed(Object.keys(errs).length === 0);
  }

  async function handleManualSave() {
    clearTimeout(autoSaveTimerRef.current);
    await persistFormSchema(fields, { showToast: true });
  }

  const innerContent = loading ? (
    <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
  ) : !event ? (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
      {error || 'Event not found.'}
    </div>
  ) : (
    <>
      {!isNested && <EventWorkspaceHeader event={event} onEventUpdated={setEvent} />}

            {/* Toolbar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm sm:px-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Dynamic Registration Form Builder
                </h2>
                <p className="text-xs text-slate-500">
                  Choose what participant details to collect. Changes appear automatically on your
                  public event page.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  {saving ? (
                    'Saving...'
                  ) : hasUnsaved ? (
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
                  onClick={handleManualSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Form'}</span>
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

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left: Field Editor */}
              <div className="min-w-0 space-y-4 lg:col-span-7">
                {/* Quick Presets */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Quick-Add Common Fields
                    </span>
                    <button
                      type="button"
                      onClick={() => addPresetField({ label: 'Custom Question', type: 'short_text' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Custom Field</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_FIELD_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => addPresetField(preset)}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fields Stack */}
                <div className="space-y-3">
                  {fields.map((field, idx) => {
                    const hasOptions = OPTION_FIELD_TYPES.has(field.type);

                    return (
                      <div
                        key={field.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <span className="text-xs font-bold text-slate-500">
                            Field #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <label className="mr-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(field.required)}
                                onChange={(e) =>
                                  updateField(idx, { required: e.target.checked })
                                }
                                className="rounded border-slate-300 text-blue-600"
                              />
                              <span>Mandatory</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setFields((prev) => moveArrayItem(prev, idx, -1))
                              }
                              disabled={idx === 0}
                              title="Move up"
                              className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFields((prev) => moveArrayItem(prev, idx, 1))
                              }
                              disabled={idx === fields.length - 1}
                              title="Move down"
                              className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeField(idx)}
                              title="Delete field"
                              className="rounded border border-slate-200 p-1 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600">
                              Field Label *
                            </label>
                            <input
                              type="text"
                              value={field.label}
                              onChange={(e) => updateField(idx, { label: e.target.value })}
                              placeholder="e.g. College Name"
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600">
                              Field Type
                            </label>
                            <select
                              value={field.type}
                              onChange={(e) => updateField(idx, { type: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                            >
                              {FIELD_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600">
                              Placeholder
                            </label>
                            <input
                              type="text"
                              value={field.placeholder || ''}
                              onChange={(e) =>
                                updateField(idx, { placeholder: e.target.value })
                              }
                              placeholder="Helper hint"
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                          </div>
                        </div>

                        {hasOptions && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                              Custom Options ({field.type})
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {(field.options || []).map((opt, optIdx) => (
                                <span
                                  key={optIdx}
                                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                                >
                                  <span>{opt}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeOptionFromField(idx, optIdx)}
                                    className="text-slate-400 hover:text-red-600"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                            <div className="mt-2.5 flex gap-2">
                              <input
                                type="text"
                                value={newOptionByField[field.id] || ''}
                                onChange={(e) =>
                                  setNewOptionByField((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addOptionToField(idx, field.id);
                                  }
                                }}
                                placeholder="Add option and press Enter"
                                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => addOptionToField(idx, field.id)}
                                className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                              >
                                Add Option
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Live Interactive Form Preview */}
              <div className="min-w-0 lg:col-span-5">
                <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 border-b border-slate-100 pb-3">
                    <h3 className="text-base font-bold text-slate-900">
                      Live Public Form Preview
                    </h3>
                    <p className="text-xs text-slate-500">
                      Test your fields and required/format validation before publishing.
                    </p>
                  </div>

                  <form onSubmit={handlePreviewTestSubmit} noValidate className="space-y-4">
                    <DynamicFormFields
                      fields={fields}
                      values={previewValues}
                      errors={previewErrors}
                      onChange={(fieldId, val) => {
                        setPreviewPassed(false);
                        setPreviewValues((prev) => ({ ...prev, [fieldId]: val }));
                        if (previewErrors[fieldId]) {
                          setPreviewErrors((prev) => {
                            const next = { ...prev };
                            delete next[fieldId];
                            return next;
                          });
                        }
                      }}
                    />

                    {previewPassed && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                        All fields passed validation!
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Test Form Validation
                    </button>
                  </form>
                </div>
              </div>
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
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{innerContent}</main>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
