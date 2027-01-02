/** 12400 -> "12,400". Missing values show as 0. */
export function commaDelimited(value) {
    const parts = String(value || 0).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
}
