import createError from 'http-errors';

export const notFound = (entity = 'Resource') => createError(404, `${entity} not found`);
export const badRequest = (message = 'Bad request') => createError(400, message);
export const unauthorized = (message = 'Unauthorized') => createError(401, message);
export const forbidden = (message = 'Forbidden') => createError(403, message);
