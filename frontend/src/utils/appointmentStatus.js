const ALLOWED_NEXT_STATUSES = {
  Pending: ['Pending', 'Confirmed', 'Cancelled'],
  Confirmed: ['Confirmed', 'Completed', 'Cancelled'],
  Completed: ['Completed'],
  Cancelled: ['Cancelled'],
};

export const getAllowedNextStatuses = (currentStatus) =>
  ALLOWED_NEXT_STATUSES[currentStatus] || [];
