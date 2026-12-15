/**
 * Validates `req.body` against a Zod schema and replaces it with parsed data.
 * @param {import('zod').ZodTypeAny} schema
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      next(err);
    }
  };
}
