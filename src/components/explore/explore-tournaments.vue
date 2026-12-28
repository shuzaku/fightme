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
import { dedupeByEvent } from '@/utils/dedupe-tournaments';
import { today } from '@/utils/event-date';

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
                dateFrom: today(),
                sort: 'EventDate asc',
                limit: 100,
            });

            const rows = (response.data && response.data.tournaments) || [];
            this.tournaments = dedupeByEvent(rows, { isFinished: false }).slice(0, DISPLAY_LIMIT);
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
