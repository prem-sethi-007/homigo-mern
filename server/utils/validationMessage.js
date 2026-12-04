// Turns a Mongoose ValidationError into a short, user-friendly message.
//
// Mongoose's own err.message looks like:
//   "RoommateProfile validation failed: budgetMin: Minimum budget cannot be ..."
// which leaks model/field names to the UI. We keep only each field's message.
// Type errors (e.g. "abc" sent for a number) get a simple "<field> is invalid".
function validationMessage(err) {
  const errors = Object.values(err.errors || {});
  if (errors.length === 0) return 'Invalid data';
  return errors
    .map((e) => (e.name === 'CastError' ? `${e.path} is invalid` : e.message))
    .join('. ');
}

module.exports = { validationMessage };
