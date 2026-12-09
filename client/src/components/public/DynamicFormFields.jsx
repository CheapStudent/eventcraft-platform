export default function DynamicFormFields({
  fields = [],
  values = {},
  errors = {},
  onChange,
  disabled = false,
}) {
  function setFieldValue(fieldId, val) {
    if (disabled) return;
    onChange(fieldId, val);
  }

  function toggleCheckboxOption(fieldId, option) {
    if (disabled) return;
    const current = Array.isArray(values[fieldId]) ? values[fieldId] : [];
    const exists = current.includes(option);
    const next = exists ? current.filter((v) => v !== option) : [...current, option];
    onChange(fieldId, next);
  }

  function inputBorder(hasError) {
    return `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 ${
      hasError
        ? 'border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-red-500/20'
        : 'border-slate-300 bg-white focus:border-blue-500 focus:ring-blue-500/20'
    }`;
  }

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const val = values[field.id];
        const err = errors[field.id];
        const inputId = `dyn-${field.id}`;

        return (
          <div key={field.id}>
            <label
              htmlFor={inputId}
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              {field.label}{' '}
              {field.required && <span className="text-red-500">*</span>}
            </label>

            {field.type === 'long_text' && (
              <textarea
                id={inputId}
                rows={3}
                disabled={disabled}
                value={val ?? ''}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                className={inputBorder(err)}
              />
            )}

            {(field.type === 'short_text' ||
              field.type === 'email' ||
              field.type === 'phone' ||
              field.type === 'number' ||
              field.type === 'date') && (
              <input
                id={inputId}
                type={
                  field.type === 'short_text'
                    ? 'text'
                    : field.type === 'phone'
                    ? 'tel'
                    : field.type
                }
                disabled={disabled}
                value={val ?? ''}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                className={inputBorder(err)}
              />
            )}

            {field.type === 'dropdown' && (
              <select
                id={inputId}
                disabled={disabled}
                value={val ?? ''}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                className={inputBorder(err)}
              >
                <option value="">Select {field.label}</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'radio' && (
              <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                {(field.options || []).map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="radio"
                      name={inputId}
                      disabled={disabled}
                      checked={val === opt}
                      onChange={() => setFieldValue(field.id, opt)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {field.type === 'checkbox' && (
              <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                {(field.options || []).map((opt) => {
                  const checked = Array.isArray(val) && val.includes(opt);
                  return (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={checked}
                        onChange={() => toggleCheckboxOption(field.id, opt)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {err && (
              <p className="mt-1 text-xs font-medium text-red-600">{err}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
