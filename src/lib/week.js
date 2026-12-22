/* A design for every day of the week. Saved in site_settings.design_options.week:
   { on, tz, days: { mon: "classic", tue: ... } }. A day without a choice uses the site's normal design. */
export const DAYS = [["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"]];
export const HOME_TZ = "Asia/Kolkata";

/** Today's key ("mon"...) on the owner's clock, so every visitor in the world sees the same design. */
export function dayKey(tz = HOME_TZ, now = Date.now()) {
  const name = (zone) => new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: zone }).format(now).toLowerCase();
  try { return name(tz); } catch { return name(HOME_TZ); }
}

/** The design chosen for right now, before checking that it still exists. */
export function designNow(settings, now) {
  const week = settings?.design_options?.week;
  return (week?.on && week.days?.[dayKey(week.tz, now)]) || settings?.design;
}
