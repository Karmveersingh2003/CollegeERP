/**
 * Returns the college to use for filtering/creating.
 * - superadmin / admin : can use query/body college (no restriction)
 * - collegeadmin / clerk : ALWAYS forced to their own college
 */
const scopeCollege = (req, provided) => {
  if (['collegeadmin', 'clerk'].includes(req.user.role))
    return req.user.college;          // force — cannot be overridden
  return provided || req.user.college || null;  // admin/superadmin: use provided or own
};

module.exports = { scopeCollege };
