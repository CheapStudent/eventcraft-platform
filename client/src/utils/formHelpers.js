export const FIELD_TYPE_OPTIONS = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes (Multi-select)' },
  { value: 'date', label: 'Date' },
];

export const OPTION_FIELD_TYPES = new Set(['dropdown', 'radio', 'checkbox']);

export const QUICK_FIELD_PRESETS = [
  { label: 'College / University', type: 'short_text', required: true, placeholder: 'Enter your college name' },
  { label: 'Course / Branch', type: 'short_text', required: false, placeholder: 'e.g. B.Tech CSE' },
  {
    label: 'Year of Study',
    type: 'dropdown',
    required: false,
    options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'],
  },
  { label: 'Company', type: 'short_text', required: false, placeholder: 'Company or organization' },
  { label: 'Designation', type: 'short_text', required: false, placeholder: 'Your role / title' },
  { label: 'Age', type: 'number', required: false, placeholder: 'Enter age' },
  {
    label: 'Gender',
    type: 'radio',
    required: false,
    options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
  },
  { label: 'Address', type: 'long_text', required: false, placeholder: 'Full street address' },
];

export function createFieldFromPreset(preset = {}) {
  return {
    id: `field-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label: preset.label || 'New Field',
    type: preset.type || 'short_text',
    required: Boolean(preset.required),
    placeholder: preset.placeholder || '',
    options: preset.options ? [...preset.options] : [],
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

/**
 * Client-side validator matching server rules for dynamic forms.
 */
export function validateDynamicFormClient(formSchema = [], values = {}) {
  const errors = {};

  for (const field of formSchema) {
    const raw = values[field.id];
    const empty = Array.isArray(raw) ? raw.length === 0 : !String(raw ?? '').trim();

    if (field.required && empty) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (empty) continue;

    if (field.type === 'email' && !EMAIL_REGEX.test(String(raw).trim())) {
      errors[field.id] = `Please enter a valid email for ${field.label}.`;
    } else if (field.type === 'phone' && !PHONE_REGEX.test(String(raw).trim())) {
      errors[field.id] = `Please enter a valid phone number for ${field.label}.`;
    } else if (field.type === 'number' && Number.isNaN(Number(raw))) {
      errors[field.id] = `${field.label} must be a valid number.`;
    }
  }

  return errors;
}
