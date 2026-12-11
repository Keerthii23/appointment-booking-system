export const isSelectableAppointmentDate = (date, today = new Date()) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime()) ||
      !(today instanceof Date) || Number.isNaN(today.getTime())) {
    return false;
  }

  const candidate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return candidate >= startOfToday && candidate.getDay() !== 0;
};
