<!-- @format -->
<template>
    <div class="completed-tournaments">
        <div class="section-head">
            <h2>🏆 Recent Tournaments</h2>
            <a href="/tournaments?status=completed" class="home-view-all">View all &rarr;</a>
        </div>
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
import { dedupeByEvent, hasResults } from '@/utils/dedupe-tournaments';
import { today } from '@/utils/event-date';

// Cards shown in the row. The fetch pulls far more so that dropping events
// without results and collapsing a major's per-game records leaves a full row.
const DISPLAY_LIMIT = 7;

export default {
    name: 'CompletedCharacter',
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
            const response = await TournamentsService.searchTournaments({
                dateTo: today(-1),
                sort: 'EventDate desc',
                limit: 100,
            });

            // The newest events are listed before their results are imported, and
            // a card that says "View Results" shouldn't open an empty page.
            const rows = ((response.data && response.data.tournaments) || []).filter(hasResults);
            this.tournaments = dedupeByEvent(rows, { isFinished: true }).slice(0, DISPLAY_LIMIT);
        },
    },
};
</script>

<style>
.completed-tournaments h3 {
    color: #fff;
    margin-bottom: 24px;
}

/* Matches the home page's other section headers (Browse by game, Trending
   this week), which pair a heading with a .home-view-all link. */
.completed-tournaments .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 24px;
}

.completed-tournaments .section-head h2 {
    margin-bottom: 0;
}

.completed-tournaments .tournaments--grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
    gap: clamp(12px, 2.5vw, 18px);
    width: 100%;
    min-width: 0;
    margin: 0;
    align-items: stretch;
}

.completed-tournaments .tournament {
    display: flex;
    min-width: 0;
    max-width: 100%;
    width: 100%;
}

@media (max-width: 600px) {
    .completed-tournaments .tournaments--grid {
        grid-template-columns: 1fr;
    }
}
</style>
