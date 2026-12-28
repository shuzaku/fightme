<!-- @format -->
<template>
    <div class="merge-players-view">
        <div class="merge-container">
            <div class="player1 player-card">
                <player-search
                    v-model="player1.id"
                    :allowAdd="false"
                    @update:player="setPlayer1($event)"
                />
                <div v-if="player1" class="player-info">
                    <h3>{{ player1.playerName }}</h3>
                    <p>Id: {{ player1.id }}</p>
                    <p></p>
                    <p>Matchup Appearance: {{ player1.matchupAppearance }}</p>
                    <p>Slug: {{ player1.slug }}</p>
                </div>
            </div>
            <v-btn @click="swapPlayers()"><- Swap Position -></v-btn>
            <div class="player2 player-card">
                <player-search
                    v-model="player2.id"
                    :allowAdd="false"
                    @update:player="setPlayer2($event)"
                />
                <div v-if="player2" class="player-info">
                    <h3>{{ player2.playerName }}</h3>
                    <p>Id: {{ player2.id }}</p>
                    <p></p>

                    <p>Matchup Appearance: {{ player2.matchupAppearance }}</p>
                    <p>Slug: {{ player2.slug }}</p>
                </div>
            </div>
        </div>
        <div class="merge-btn-container">
            <v-btn class="merge-btn" :disabled="loading" @click="mergePlayer()">
                {{ loading ? 'loading...' : 'Merge ->' }}
            </v-btn>
        </div>
    </div>
</template>

<script>
import PlayerSearch from '@/components/players/player-search';
import PlayersService from '@/services/players-service';
import { loadPlayers } from '@/services/players-cache';
import { eventbus } from '@/main';

export default {
    name: 'MergePlayers',

    components: {
        'player-search': PlayerSearch,
    },

    props: {},

    data() {
        return {
            player1: {
                id: null,
                playerName: '',
                matchupAppearance: 0,
                slug: '',
            },
            player2: {
                id: null,
                playerName: '',
                matchupAppearance: 0,
                slug: '',
            },
            loading: false,
        };
    },

    computed: {},

    watch: {},

    mounted() {},

    beforeDestroy() {},

    methods: {
        setPlayer1(player) {
            this.player1 = player;
        },
        setPlayer2(player) {
            this.player2 = player;
        },

        swapPlayers() {
            var player1 = this.player1;
            var player2 = this.player2;

            this.player1 = player2;
            this.player2 = player1;
        },

        async mergePlayer() {
            this.loading = true;
            try {
                await PlayersService.mergePlayers({
                    player1Id: this.player1.id,
                    player2Id: this.player2.id,
                });

                // player1 is deleted server-side (the merge repoints everything
                // onto player2). Force a refetch: the 'add:new-player' listener
                // reads getPlayersCache(), which returns the STALE list, so
                // without this the merged-away player keeps showing up in every
                // player dropdown for the rest of the session.
                // The merge is already done, so a failed refresh must not be
                // reported as a failed merge; the next search loads the list.
                try {
                    await loadPlayers(true);
                } catch (e) {
                    console.error('Could not refresh the player list:', e);
                }
                eventbus.$emit('add:new-player');

                this.player1 = {
                    id: null,
                    playerName: '',
                    matchupAppearance: 0,
                    slug: '',
                };
            } catch (e) {
                console.error('mergePlayer failed:', e);
                // eslint-disable-next-line no-alert
                alert(
                    (e.response && e.response.data && e.response.data.message) ||
                        'Could not merge these players. Please try again.'
                );
            } finally {
                // Previously only reset inside .then(), so a failed merge left
                // the button disabled for good.
                this.loading = false;
            }
        },
    },
};
</script>

<style>
.merge-players-view {
    width: 100%;
    padding: 200px 0 0 0;
}

.merge-players-view .merge-container {
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
}

.merge-players-view {
    color: #fff;
}

.merge-players-view .players-search {
    margin-bottom: 20px;
}

.merge-players-view .player-card {
    border: 2px solid #3eb489;
    border-radius: 15px;
    padding: 20px;
    width: 35%;
    min-height: 400px;
    background: #1c1c24;
}

.merge-players-view .merge-btn-container {
    text-align: center;
}
</style>
