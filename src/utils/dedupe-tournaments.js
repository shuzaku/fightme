/** @format */

import { eventDay, formatEventDay } from '@/utils/event-date';

// Since the start.gg / Liquipedia ingestion pipelines took over, a tournament
// record holds exactly ONE game — a multi-game major is stored as a record per
// game (CEO/2026/SF6, CEO/2026/T8, …). Listing those raw repeats the same event
// over and over: CEO 2026 appears 12 times, Ultimate Fighting Arena 8, which
// swallows an entire homepage row with one event.
//
// Collapse them to one entry per event: same name, at most a few days apart,
// because a major can finish its games on different days. The `games` array is the union
// across the group, so the card can still show every game played.
const SYNCED_STATUSES = ['synced', 'liquipedia-synced'];

/** Whether the tournament's results have been imported, so its page isn't empty. */
export function hasResults(t) {
    return SYNCED_STATUSES.includes(t.SyncStatus);
}

// Which record of a group the card should link to. Going purely on game count
// (the old rule) is a coin flip once every record holds exactly one game, and
// it landed CEO 2026 on the Avatar Legends record — the smallest side event —
// while the SF6 and Tekken records held the bracket people came for. Rank by:
// most games (a legacy curated parent still wins), then whether the ingestion
// pipeline actually filled it in, then entrant count as the proxy for which
// game headlined the event.
function rank(t) {
    return [
        (t.Games || []).length,
        hasResults(t) ? 1 : 0,
        t.EntrantCount || 0,
    ];
}

function isBetter(candidate, current) {
    const a = rank(candidate);
    const b = rank(current);
    for (let i = 0; i < a.length; i += 1) {
        if (a[i] !== b[i]) return a[i] > b[i];
    }
    return false;
}

const MAX_DAYS_APART = 3;

function isSameEvent(a, b) {
    const dayA = eventDay(a.EventDate);
    const dayB = eventDay(b.EventDate);
    if (!dayA || !dayB) return dayA === dayB;
    return Math.abs(new Date(dayA) - new Date(dayB)) <= MAX_DAYS_APART * 86400000;
}

export function dedupeByEvent(rows, overrides) {
    const groups = [];
    const groupsByName = new Map();

    (rows || []).forEach((t) => {
        const name = (t.Name || '').trim().toLowerCase();
        if (!groupsByName.has(name)) groupsByName.set(name, []);
        const sameName = groupsByName.get(name);
        let group = sameName.find((g) => isSameEvent(g[0], t));
        if (!group) {
            group = [];
            sameName.push(group);
            groups.push(group);
        }
        group.push(t);
    });

    return groups.map((group) => {
        const best = group.reduce((a, b) => (isBetter(b, a) ? b : a));

        // Ingested records often carry only the singular GameId, so fold that
        // in too or single-game events would come back with no game at all.
        const gamesById = new Map();
        group.forEach((t) => {
            (t.Games || []).forEach((g) => {
                if (g) gamesById.set(String(g._id || g), g);
            });
            if (t.GameId) gamesById.set(String(t.GameId._id || t.GameId), t.GameId);
        });
        const games = Array.from(gamesById.values());

        return {
            id: best._id,
            name: best.Name,
            // Ingested records store the art on LogoUrl rather than Image; fall
            // back to the game's own logo so a card is never blank.
            logoUrl:
                best.Image ||
                best.LogoUrl ||
                (games.length && typeof games[0] === 'object' ? games[0].LogoUrl : null),
            games,
            location: best.Location,
            eventDate: formatEventDay(best.EventDate, 'MM.DD.YY'),
            bracketUrl: best.BracketUrl,
            ...(overrides || {}),
        };
    });
}

export default dedupeByEvent;
