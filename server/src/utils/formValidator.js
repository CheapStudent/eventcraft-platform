const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

function isEmptyValue(val) {
  if (val === undefined || val === null) return true;
  if (Array.isArray(val)) return val.length === 0;
  return String(val).trim() === '';
}

/**
 * Validate participant answers against an event's dynamic formSchema.
 * Returns { valid: boolean, fieldErrors: Record<string, string>, sanitized: Record<string, any> }.
 */
export function validateDynamicResponses(formSchema = [], rawResponses = {}) {
  const fieldErrors = {};
  const sanitized = {};
  const responses = rawResponses && typeof rawResponses === 'object' ? rawResponses : {};

  for (const field of formSchema) {
    const rawVal = responses[field.id];
    const empty = isEmptyValue(rawVal);

    if (field.required && empty) {
      fieldErrors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (empty) {
      sanitized[field.id] = field.type === 'checkbox' ? [] : '';
      continue;
    }

    switch (field.type) {
      case 'email': {
        const val = String(rawVal).trim().toLowerCase();
        if (!EMAIL_REGEX.test(val)) {
          fieldErrors[field.id] = `Please enter a valid email for ${field.label}.`;
        } else {
          sanitized[field.id] = val;
        }
        break;
      }

      case 'phone': {
        const val = String(rawVal).trim();
        if (!PHONE_REGEX.test(val)) {
          fieldErrors[field.id] = `Please enter a valid phone number for ${field.label}.`;
        } else {
          sanitized[field.id] = val;
        }
        break;
      }

      case 'number': {
        const num = Number(rawVal);
        if (Number.isNaN(num)) {
          fieldErrors[field.id] = `${field.label} must be a valid number.`;
        } else {
          sanitized[field.id] = num;
        }
        break;
      }

      case 'dropdown':
      case 'radio': {
        const val = String(rawVal).trim();
        const allowed = new Set(field.options || []);
        if (!allowed.has(val)) {
          fieldErrors[field.id] = `Please select a valid option for ${field.label}.`;
        } else {
          sanitized[field.id] = val;
        }
        break;
      }

      case 'checkbox': {
        const arr = Array.isArray(rawVal) ? rawVal.map((v) => String(v).trim()) : [String(rawVal).trim()];
        const allowed = new Set(field.options || []);
        if (arr.some((item) => !allowed.has(item))) {
          fieldErrors[field.id] = `Invalid option selected for ${field.label}.`;
        } else {
          sanitized[field.id] = arr;
        }
        break;
      }

      case 'date': {
        const val = String(rawVal).trim();
        if (Number.isNaN(Date.parse(val))) {
          fieldErrors[field.id] = `Please select a valid date for ${field.label}.`;
        } else {
          sanitized[field.id] = val;
        }
        break;
      }

      default:
        sanitized[field.id] = String(rawVal).trim();
    }
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    sanitized,
  };
}

/**
 * Extract participantName, participantEmail, and participantPhone from dynamic responses
 * so event search and email confirmation work reliably regardless of field labels.
 */
export function extractParticipantSummary(formSchema = [], sanitizedResponses = {}, fallback = {}) {
  let participantName = fallback.participantName || '';
  let participantEmail = fallback.participantEmail || '';
  let participantPhone = fallback.participantPhone || '';

  for (const field of formSchema) {
    const val = sanitizedResponses[field.id];
    if (!val || Array.isArray(val)) continue;
    const labelLower = (field.label || '').toLowerCase();

    if (!participantEmail && (field.type === 'email' || labelLower.includes('email'))) {
      participantEmail = String(val).trim().toLowerCase();
    } else if (
      !participantPhone &&
      (field.type === 'phone' || labelLower.includes('phone') || labelLower.includes('mobile'))
    ) {
      participantPhone = String(val).trim();
    } else if (
      !participantName &&
      (field.id === 'field-full-name' || labelLower.includes('name'))
    ) {
      participantName = String(val).trim();
    }
  }

  if (!participantName) {
    participantName = participantEmail ? participantEmail.split('@')[0] : 'Participant';
  }

  return { participantName, participantEmail, participantPhone };
}
