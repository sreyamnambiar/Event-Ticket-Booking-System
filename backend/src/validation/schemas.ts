import { z } from 'zod';
import { EVENT_CATEGORIES } from '../domain/event';
import { hasValidPrecision } from '../domain/money';
import { ValidationError } from '../errors';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Enter a valid email address').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

/** Parses `input` with `schema` and turns zod failures into our own ValidationError. */
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details = result.error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
  const first = details[0];
  const message = first.field ? `${first.field}: ${first.message}` : first.message;
  throw new ValidationError(message, details);
}

const isoDate = z
  .string()
  .refine((value) => !Number.isNaN(new Date(value).getTime()), 'Must be a valid date and time')
  .transform((value) => new Date(value).toISOString());

const category = z.enum(EVENT_CATEGORIES, {
  message: `Must be one of: ${EVENT_CATEGORIES.join(', ')}`,
});

const price = z
  .number()
  .min(0, 'Price cannot be negative')
  .refine(hasValidPrecision, 'Price can have at most 2 decimal places');

export const createEventSchema = z.object({
  code: z.string().trim().min(1, 'Event code is required').max(30),
  name: z.string().trim().min(1, 'Name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category,
  dateTime: isoDate,
  price,
  seatsAvailable: z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative'),
});

/** Seats are deliberately not editable here; admins use the add-seats endpoint. */
export const updateEventSchema = createEventSchema.omit({ seatsAvailable: true }).partial();

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Add at least 1 seat'),
});

export const bookTicketsSchema = z.object({
  tickets: z.number('tickets must be a number').int('tickets must be a whole number').min(1, 'Book at least 1 ticket'),
});

export const searchSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: category.optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, { message: 'from must be before to', path: ['from'] })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice cannot be higher than maxPrice',
    path: ['minPrice'],
  });

/** Route params must be a single string containing a positive whole number. */
export function parseId(raw: string | string[]): number {
  if (typeof raw !== 'string') throw new ValidationError('id: must be a positive whole number');
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new ValidationError('id: must be a positive whole number');
  return id;
}
