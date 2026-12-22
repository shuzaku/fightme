/** @format */

// Turns a raw /tournament-matches row into the display shape the tournament
// match card renders from.
//
// game-tournament-matches, character-tournament-matches and tournament-clips
// each grew their own copy of this while building their feeds. The card itself
// now needs it too — it re-fetches after an edit so the visible card doesn't
// keep showing the pre-edit players — and a fourth copy wasn't worth it.

// Clip timestamps are stored as "h:mm:ss", "m:ss" or a bare seconds count.
export function clipTimeToSeconds(time) {
    if (!time) return null;
    const parts = String(time).split(':');
    if (parts.length === 3) {
        return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);
    }
    if (parts.length === 2) {
        return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    }
    return parseInt(parts[0], 10);
}

function hydrateCharacters(characterIds, characters) {
    if (!Array.isArray(characterIds) || !Array.isArray(characters)) return [];
    return characterIds
        .map((id) => characters.find((c) => String(c._id) === String(id)))
        .filter(Boolean)
        .map((c) => ({
            id: c._id,
            name: c.Name || null,
            slug: c.Slug || null,
            imageUrl: c.AvatarUrl || c.ImageUrl || null,
        }));
}

function hydrateTeam(slots, players, characters) {
    return (slots || []).map((slot) => {
        const matched = (players || []).find((p) => String(p._id) === String(slot.Id));
        return {
            id: slot.Id,
            slot: slot.Slot,
            // Clips can outlive the players they reference, so never assume a
            // match — a missing player renders as Unknown rather than throwing.
            name: matched ? matched.Name : 'Unknown',
            slug: matched ? matched.Slug || null : null,
            characters: hydrateCharacters(slot.CharacterIds, characters),
        };
    });
}

export function hydrateTournamentMatch(raw) {
    const game = (raw.Game && raw.Game[0]) || null;
    const tournament = (raw.Tournament && raw.Tournament[0]) || null;

    return {
        matchId: raw._id,
        contentType: 'Tournament Match',
        videoUrl: raw.VideoUrl,
        videoType: raw.VideoPlatform,
        game: {
            id: game ? game._id : '',
            title: game ? game.Title : '',
            logoUrl: game ? game.LogoUrl : '',
            abbreviation: game && game.Abbreviation ? game.Abbreviation : null,
        },
        match: {
            team1Players: hydrateTeam(raw.Team1Players, raw.Team1Player, raw.Team1PlayerCharacters),
            team2Players: hydrateTeam(raw.Team2Players, raw.Team2Player, raw.Team2PlayerCharacters),
            startTime: clipTimeToSeconds(raw.ClipStart),
            endTime: clipTimeToSeconds(raw.ClipEnd),
            notes: raw.Notes || null,
            secondaryNotes: raw.SecondaryNotes || null,
        },
        tournament: {
            name: tournament ? tournament.Name : '',
            logoUrl: tournament ? tournament.Image : '',
        },
    };
}

export default hydrateTournamentMatch;
