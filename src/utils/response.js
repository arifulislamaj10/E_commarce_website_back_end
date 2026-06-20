/** Uniform success envelope used by every controller. */
export const ok = (res, data, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

export const created = (res, data, message = 'Created') => ok(res, data, message, 201);
