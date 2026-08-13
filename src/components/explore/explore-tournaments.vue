<!-- @format -->
<template>
    <div class="explore-tournaments">
        <h3>Upcoming Majors</h3>
        <div class="tournaments tournaments--grid">
            <div v-for="tournament in tournaments" :key="tournament.id" class="tournament">
                <tournament-card :tournament="tournament" />
            </div>
        </div>
    </div>
</template>

<script>
import TournamentsService from '@/services/tournaments-service';
import TournamentCard from '@/components/tournament/tournament-card';
import moment from 'moment';

// Cards shown in the row. The fetch pulls more than this so that collapsing
// per-game duplicates still leaves a full row.
const DISPLAY_LIMIT = 12;

export default {
    name: 'ExploreTournament',
    components: {
        'tournament-card': TournamentCard,
    },

    props: {},

    data() {
        return {
            tournaments: [],
        };
    },
    mounted() {
        this.getTournaments();
    },

    methods: {
        async getTournaments() {
            // Previously queried IsFinished:false, which returned 3,942
            // tournaments — 3,764 of them already past, because IsFinished is
            // not reliably set by the ingestion pipeline. EventDate is the
            // dependable signal, and tournamentSearch filters and sorts on it
            // server-side instead of shipping the whole collection.
            const response = await TournamentsService.searchTournaments({
                dateFrom: moment().startOf('day').toISOString(),
                sort: 'EventDate asc',
                limit: 100,
            });

            const rows = (response.data && response.data.tournaments) || [];
            this.tournaments = this.dedupeByEvent(rows).slice(0, DISPLAY_LIMIT);
        },

        // A multi-game major is stored as one record per game (CEO/2026/SF6,
        // CEO/2026/T8, …), so the raw list repeats the same event — CEO 2026
        // appears 12 times, Ultimate Fighting Arena 8. Collapse them to one
        // card per event, keeping the record with the most games so the card
        // links somewhere representative.
        dedupeByEvent(rows) {
            const groups = new Map();

            rows.forEach((t) => {
                const day = t.EventDate ? moment(t.EventDate).format('YYYY-MM-DD') : 'undated';
                const key = `${(t.Name || '').trim().toLowerCase()}|${day}`;
                if (!groups.has(key)) groups.set(key, []);
                groups.get(key).push(t);
            });

            return Array.from(groups.values()).map((group) => {
                const best = group.reduce((a, b) =>
                    ((b.Games || []).length > (a.Games || []).length ? b : a)
                );

                // Union of every game across the grouped records.
                const gamesById = new Map();
                group.forEach((t) => {
                    (t.Games || []).forEach((g) => {
                        if (g) gamesById.set(String(g._id || g), g);
                    });
                    if (t.GameId) gamesById.set(String(t.GameId._id || t.GameId), t.GameId);
                });

                return {
                    id: best._id,
                    name: best.Name,
                    logoUrl: best.Image || best.LogoUrl,
                    games: Array.from(gamesById.values()),
                    location: best.Location,
                    eventDate: best.EventDate ? moment(best.EventDate).format('MM.DD.YY') : null,
                    bracketUrl: best.BracketUrl,
                    isFinished: false,
                };
            });
        },

        navigate(id) {
            this.$router.push(`/game/${id}`);
        },
    },
};
</script>

<style>
.explore-tournaments .tournaments--grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
    gap: clamp(12px, 2.5vw, 18px);
    width: 100%;
    min-width: 0;
    margin: 0 0 20px 0;
    align-items: stretch;
}

.explore-tournaments .tournament {
    display: flex;
    min-width: 0;
    max-width: 100%;
    width: 100%;
}

.explore-tournaments h3 {
    margin-bottom: 24px;
    color: #fff;
}

@media (max-width: 600px) {
    .explore-tournaments .tournaments--grid {
        grid-template-columns: 1fr;
    }
}
</style>
