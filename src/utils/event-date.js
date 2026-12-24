/** @format */

import moment from 'moment';

// Event, patch and release dates are calendar days, stored as midnight UTC.
// Reading one in the visitor's own time zone gives the day before anywhere in
// the Americas, so always go through these helpers.

/** The stored day as 'YYYY-MM-DD', or '' when there is no valid date. */
export function eventDay(value) {
    const day = moment.utc(value || null);
    return day.isValid() ? day.format('YYYY-MM-DD') : '';
}

/** The stored day in a moment format, or null when there is no valid date. */
export function formatEventDay(value, format) {
    const day = moment.utc(value || null);
    return day.isValid() ? day.format(format) : null;
}

/** The stored day in the visitor's own language, e.g. 'May 24, 2024'. */
export function eventDayLabel(value) {
    if (!eventDay(value)) return null;
    return new Date(value).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });
}

/** The stored day as a local moment, for comparing with local calendar days. */
export function eventMoment(value) {
    return moment(eventDay(value), 'YYYY-MM-DD', true);
}

/** Today on the visitor's calendar as 'YYYY-MM-DD', plus or minus some days. */
export function today(offset = 0) {
    return moment().add(offset, 'days').format('YYYY-MM-DD');
}

/** Whether the stored day is before today on the visitor's calendar. */
export function isPastEventDay(value) {
    const day = eventDay(value);
    return Boolean(day) && day < today();
}

/** A date input's 'YYYY-MM-DD' in the form the server stores. */
export function toStoredDay(day) {
    return `${day}T00:00:00.000Z`;
}
