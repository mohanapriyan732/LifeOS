import { AppError } from '../utils/AppError.js';

function fieldErrors(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'form';
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'Please check the highlighted fields.',
        fieldErrors(result.error),
      );
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'Please check the filters and try again.',
        fieldErrors(result.error),
      );
    }
    req.validatedQuery = result.data;
    next();
  };
}
