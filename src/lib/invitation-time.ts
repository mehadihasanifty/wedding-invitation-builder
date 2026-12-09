const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidIanaTimeZone(value: string) {
  if (!value) return true;
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; }
  catch { return false; }
}

export function invitationLocalDateTimeToInstant(date: string, time: string, timeZone: string): number | null {
  const dateParts = datePattern.exec(date);
  const timeParts = timePattern.exec(time);
  if (!dateParts || !timeParts || !timeZone || !isValidIanaTimeZone(timeZone)) return null;
  const [, yearText, monthText, dayText] = dateParts;
  const [, hourText, minuteText] = timeParts;
  const [year, month, day, hour, minute] = [yearText, monthText, dayText, hourText, minuteText].map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const checkDate = new Date(localAsUtc);
  if (checkDate.getUTCFullYear() !== year || checkDate.getUTCMonth() !== month - 1 || checkDate.getUTCDate() !== day) return null;

  try {
    const formatter = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    let instant = localAsUtc;
    for (let pass = 0; pass < 3; pass += 1) {
      const parts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]));
      const renderedAsUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
      instant += localAsUtc - renderedAsUtc;
    }
    const verified = formatter.formatToParts(new Date(instant));
    const values = Object.fromEntries(verified.map(({ type, value }) => [type, value]));
    if (Number(values.year) !== year || Number(values.month) !== month || Number(values.day) !== day || Number(values.hour) !== hour || Number(values.minute) !== minute) return null;
    return instant;
  } catch { return null; }
}

export function formatInvitationDate(date: string) {
  const match = datePattern.exec(date);
  if (!match) return "";
  const [, year, month, day] = match;
  const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day), 12);
  const checkDate = new Date(timestamp);
  if (checkDate.getUTCFullYear() !== Number(year) || checkDate.getUTCMonth() !== Number(month) - 1 || checkDate.getUTCDate() !== Number(day)) return "";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" }).format(checkDate);
}

export function formatInvitationLocalTime(time: string) {
  const match = timePattern.exec(time);
  if (!match) return "";
  const [, hour, minute] = match;
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", hourCycle: "h12", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, Number(hour), Number(minute))));
}

export function getInvitationTimeZoneLabel(date: string, time: string, timeZone: string) {
  const timestamp = invitationLocalDateTimeToInstant(date, time, timeZone);
  if (timestamp === null) return timeZone ? "" : "Time zone not set";
  return new Intl.DateTimeFormat(undefined, { timeZone, timeZoneName: "short" }).formatToParts(new Date(timestamp)).find(({ type }) => type === "timeZoneName")?.value ?? timeZone;
}
