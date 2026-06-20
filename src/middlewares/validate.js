import ApiError from '../utils/ApiError.js';

/**
 * Validate req[part] against a Zod schema (spec §7.2 input validation).
 * Replaces the request part with the parsed/coerced value on success.
 */
export const validate = (schema, part = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[part]);
  if (!result.success) {
    const details = result.error.issues.map((i) => `${i.path.join('.') || part}: ${i.message}`);
    return next(ApiError.badRequest('Validation failed', details));
  }
  req[part] = result.data;
  next();
};
