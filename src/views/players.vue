<!-- @format -->
<template>
    <div class="players-page">
        <h1>Players</h1>
        <player-search :allowAdd="false" @update:player="openPlayer($event)" />

        <template v-if="topPlayers.length">
            <h2>Most matches</h2>
            <div class="top-players">
                <router-link v-for="player in topPlayers" :key="player.id" :to="pathTo(player)">
                    <span>{{ player.playerName }}</span>
                    <small>{{ player.matchupAppearance }}</small>
                </router-link>
            </div>
        </template>
    </div>
</template>

<script>
import PlayerSearch from '@/components/players/player-search';
import { loadPlayers } from '@/services/players-cache';
import { playerPagePath } from '@/utils/game-character-routes';

const TOP_COUNT = 24;

export default {
    name: 'Players',

    components: {
        'player-search': PlayerSearch,
    },

    data() {
        return {
            topPlayers: [],
        };
    },

    async mounted() {
        try {
            const players = await loadPlayers();
            this.topPlayers = players
                .filter((player) => player.matchupAppearance && player.playerName)
                .sort((a, b) => b.matchupAppearance - a.matchupAppearance)
                .slice(0, TOP_COUNT);
        } catch {
            // The search still shows, and says so if it finds nobody.
        }
    },

    methods: {
        pathTo(player) {
            return playerPagePath({ id: player.id, slug: player.slug, name: player.playerName });
        },

        openPlayer(player) {
            if (player) this.$router.push(this.pathTo(player));
        },
    },
};
</script>

<style>
.players-page {
    max-width: 960px;
    margin: 0 auto;
    padding: calc(var(--app-top-bar-height, 84px) + var(--app-follows-height, 78px) + 30px) 20px 60px;
    color: #fff;
}

.players-page h1 {
    margin-bottom: 16px;
}

.players-page h2 {
    margin: 32px 0 12px;
    font-size: 18px;
}

.players-page .top-players {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 10px;
}

.players-page .top-players a {
    display: flex;
    gap: 10px;
    justify-content: space-between;
    padding: 12px 16px;
    color: #fff;
    text-decoration: none;
    background: #1c1f2a;
    border: 1px solid #2a2f3e;
    border-radius: 8px;
}

.players-page .top-players a:hover {
    border-color: #3eb489;
}

.players-page .top-players small {
    color: #3eb489;
}
</style>
