import { z } from 'zod';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const signupSchema = z.object({
  name: z
    .string({ required_error: 'Organization name is required' })
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(120, 'Organization name cannot exceed 120 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  phone: z
    .string({ required_error: 'Phone number is required' })
    .trim()
    .regex(phoneRegex, 'Please provide a valid phone number'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password cannot exceed 100 characters'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters')
    .optional()
    .default(''),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

const baseEventFields = {
  title: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(3, 'Event name must be at least 3 characters')
    .max(160, 'Event name cannot exceed 160 characters'),
  description: z
    .string({ required_error: 'Event description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description cannot exceed 5000 characters'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category is required')
    .max(60, 'Category cannot exceed 60 characters'),
  eventDate: z.coerce.date({
    required_error: 'Event date is required',
    invalid_type_error: 'Please provide a valid event date',
  }),
  startTime: z
    .string({ required_error: 'Start time is required' })
    .regex(timeRegex, 'Start time must be in HH:MM (24-hour) format'),
  endTime: z
    .string({ required_error: 'End time is required' })
    .regex(timeRegex, 'End time must be in HH:MM (24-hour) format'),
  mode: z.enum(['online', 'offline']).default('offline'),
  venue: z
    .string({ required_error: 'Venue or meeting location is required' })
    .trim()
    .min(2, 'Venue or location is required')
    .max(300, 'Venue cannot exceed 300 characters'),
  organizerName: z
    .string({ required_error: 'Organizer name is required' })
    .trim()
    .min(2, 'Organizer name is required')
    .max(120, 'Organizer name cannot exceed 120 characters'),
  contactEmail: z
    .string({ required_error: 'Contact email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid contact email'),
  contactPhone: z
    .string()
    .trim()
    .refine((val) => val === '' || phoneRegex.test(val), 'Please provide a valid contact phone')
    .optional()
    .default(''),
};

export const createEventSchema = z
  .object(baseEventFields)
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export const updateEventSchema = z
  .object(baseEventFields)
  .partial()
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: 'End time must be after start time',
      path: ['endTime'],
    }
  );

export const ticketCategoryInputSchema = z.object({
  _id: z.string().optional(),
  name: z
    .string({ required_error: 'Ticket category name is required' })
    .trim()
    .min(1, 'Ticket category name is required')
    .max(80, 'Ticket category name cannot exceed 80 characters'),
  description: z.string().trim().max(300).optional().default(''),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a number' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1'),
});

export const ticketsConfigSchema = z
  .object({
    maxCapacity: z.coerce
      .number({ required_error: 'Maximum capacity is required' })
      .int('Maximum capacity must be a whole number')
      .min(1, 'Maximum capacity must be at least 1'),
    regStartDate: z.coerce.date({
      required_error: 'Registration start date is required',
      invalid_type_error: 'Invalid registration start date',
    }),
    regEndDate: z.coerce.date({
      required_error: 'Registration end date is required',
      invalid_type_error: 'Invalid registration end date',
    }),
    categories: z
      .array(ticketCategoryInputSchema)
      .min(1, 'Add at least one ticket category'),
  })
  .refine((data) => data.regEndDate > data.regStartDate, {
    message: 'Registration end date must be after registration start date',
    path: ['regEndDate'],
  });

const hexColorRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export const landingSectionSchema = z.object({
  id: z.string().trim().min(1),
  type: z.enum(['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faq', 'contact']),
  title: z.string().trim().min(1, 'Section title is required').max(120),
  enabled: z.boolean().default(true),
  data: z.record(z.any()).default({}),
});

export const landingConfigSchema = z.object({
  templateId: z.enum(['modern', 'editorial']).default('modern'),
  theme: z.object({
    primaryColor: z
      .string()
      .regex(hexColorRegex, 'Primary color must be a valid hex code (e.g. #2563eb)'),
    accentColor: z
      .string()
      .regex(hexColorRegex, 'Accent color must be a valid hex code (e.g. #0f172a)'),
    fontFamily: z
      .enum(['Inter', 'Poppins', 'Playfair Display', 'Roboto', 'Merriweather'])
      .default('Inter'),
  }),
  hero: z.object({
    heading: z
      .string({ required_error: 'Hero heading is required' })
      .trim()
      .min(2, 'Hero heading must be at least 2 characters')
      .max(160),
    subheading: z.string().trim().max(500).optional().default(''),
    bannerUrl: z.string().trim().optional().default(''),
    highlights: z.array(z.string().trim().min(1).max(160)).max(8).optional().default([]),
  }),
  sections: z.array(landingSectionSchema).max(15),
});

export const FORM_FIELD_TYPES = [
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
];

const OPTION_FIELD_TYPES = new Set(['dropdown', 'radio', 'checkbox']);

export const formFieldInputSchema = z
  .object({
    id: z.string().trim().min(1, 'Field ID is required'),
    label: z
      .string({ required_error: 'Field label is required' })
      .trim()
      .min(1, 'Field label is required')
      .max(120, 'Field label cannot exceed 120 characters'),
    type: z.enum([
      'short_text',
      'long_text',
      'email',
      'phone',
      'number',
      'dropdown',
      'radio',
      'checkbox',
      'date',
    ]),
    required: z.boolean().default(false),
    placeholder: z.string().trim().max(160).optional().default(''),
    options: z.array(z.string().trim().min(1)).optional().default([]),
  })
  .superRefine((field, ctx) => {
    if (OPTION_FIELD_TYPES.has(field.type) && field.options.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `"${field.label}" (${field.type}) requires at least one option`,
        path: ['options'],
      });
    }
  });

export const updateFormSchema = z.object({
  fields: z
    .array(formFieldInputSchema)
    .min(1, 'Registration form must contain at least one field')
    .max(40, 'Maximum 40 fields allowed per form'),
});

export const eventStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'closed', 'cancelled']),
});

/** Convert Zod validation issues into a { field: message } map and summary string. */
export function formatZodError(error) {
  const fieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const message = Object.values(fieldErrors)[0] || 'Validation failed';
  return { message, fieldErrors };
}
