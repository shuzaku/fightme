import MatchesService from '@/services/matches-service';

function shortCount(n) {
    if (n < 1000) return String(n);
    return n < 999500 ? `${Math.round(n / 1000)}K` : `${(n / 1000000).toFixed(1)}M`;
}

// This week's most viewed matches, ready for the cards on the home and landing pages.
export function loadTrendingMatches() {
    return MatchesService.fetchTrendingMatches(6).then((response) =>
        (response.data.matches || []).map((match) => {
            const known = match.Team1.length && match.Team2.length;
            const views = match.Views ? `${shortCount(match.Views)} views` : null;
            return {
                id: match._id,
                url: match.VideoUrl,
                title: known ? `${match.Team1.join(' & ')} vs ${match.Team2.join(' & ')}` : 'Match',
                subtitle: [match.Game, views].filter(Boolean).join(' · '),
            };
        })
    );
}
