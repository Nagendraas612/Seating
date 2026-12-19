function requireFields(body, fields) {
  for (const field of fields) {
    if (!body || body[field] === undefined || body[field] === "") {
      const err = new Error(`Missing ${field}.`);
      err.status = 400;
      throw err;
    }
  }
}

function validateMinutes(minutes) {
  if (![30, 60].includes(Number(minutes))) {
    const err = new Error("Booking window must be 30 or 60 minutes.");
    err.status = 400;
    throw err;
  }
  return Number(minutes);
}

module.exports = { requireFields, validateMinutes };
