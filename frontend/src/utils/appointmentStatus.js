const ALLOWED_NEXT_STATUSES = {
  Pending: ['Pending'],
  Confirmed: ['Pending', 'Confirmed'],
  Completed: ['Confirmed', 'Completed'],
  Cancelled: ['Pending', 'Confirmed', 'Cancelled'],
};

export const getAllowedNextStatuses = (currentStatus) =>
  ALLOWED_NEXT_STATUSES[currentStatus] || [];
