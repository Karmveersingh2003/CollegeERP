/**
 * Calculate late fee based on due date and lateFeePerDay rate
 * @param {Date} dueDate
 * @param {Number} lateFeePerDay
 * @returns {Object} { daysOverdue, lateFee }
 */
const calcLateFee = (dueDate, lateFeePerDay = 0) => {
  if (!dueDate || !lateFeePerDay) return { daysOverdue: 0, lateFee: 0 };
  const today    = new Date();
  const due      = new Date(dueDate);
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const diffMs   = today - due;
  if (diffMs <= 0) return { daysOverdue: 0, lateFee: 0 }; // not overdue yet
  const daysOverdue = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const lateFee     = daysOverdue * lateFeePerDay;
  return { daysOverdue, lateFee };
};

module.exports = { calcLateFee };
