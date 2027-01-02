<!-- @format -->
<template>
    <div class="players-search">
        <multiselect
            v-if="!isLoading"
            v-model="selectedPlayer"
            :options="players"
            :multiple="false"
            :close-on-select="true"
            :clear-on-select="false"
            :preserve-search="true"
            :taggable="allowAdd"
            :tag-position="tagPosition"
            :placeholder="allowAdd ? 'Search or add a Player' : 'Search for a player'"
            label="playerName"
            track-by="id"
            @tag="addPlayer($event)"
            @update:model-value="setPlayer"
            @search-change="isMatch($event)"
        >
            <template #selection="{ values, isOpen }">
                <span v-if="values.length &amp;&amp; !isOpen" class="multiselect__single">
                    Select player
                </span>
            </template>
        </multiselect>
    </div>
</template>

<script>
import PlayersService from '@/services/players-service';
import {
    loadPlayers,
    getPlayersCache,
    subscribePlayersCache,
} from '@/services/players-cache';
import { eventbus } from '@/main';

export default {
    name: 'PlayersSearch',

    props: {
        player: {
            type: Number,
            default: null,
        },
        value: {
            type: String,
            default: null,
        },
        tagPosition: {
            type: String,
            default: 'bottom',
        },
        // When false the multiselect stops offering the typed text as a new
        // player, so `@tag` never fires and no Player can be created from this
        // search. Defaults true to preserve behaviour for the add-match and
        // note widgets that rely on creating players inline.
        allowAdd: {
            type: Boolean,
            default: true,
        },
    },

    emits: ['update:player'],

    data() {
        return {
            players: [],
            selectedPlayer: null,
            isLoading: true,
        };
    },

    watch: {
        value() {
            this.syncSelectedPlayer();
        },
    },

    mounted() {
        // Copy on receive: players-cache hands every subscriber the same array
        // instance, so holding it directly means any local reordering would
        // corrupt the cache for every other consumer.
        this.unsubscribeCache = subscribePlayersCache((players) => {
            this.players = (players || []).slice();
            this.syncSelectedPlayer();
        });
        this.getPlayers();
    },

    created() {
        eventbus.$on('add:new-player', this.onPlayersChanged);
    },

    beforeUnmount() {
        eventbus.$off('add:new-player', this.onPlayersChanged);
        if (this.unsubscribeCache) {
            this.unsubscribeCache();
        }
    },

    methods: {
        async addPlayer(newPlayer) {
            var response = await PlayersService.addPlayer({
                Name: newPlayer.trim(),
            });
            var playerId = response.data.playerId;
            await loadPlayers(true);
            this.syncSelectedPlayer(playerId);
            eventbus.$emit('add:new-player');
        },

        onPlayersChanged() {
            const list = getPlayersCache();
            if (list) {
                this.players = list.slice();
                this.syncSelectedPlayer();
            }
        },

        async getPlayers(newPlayerId) {
            try {
                this.players = (await loadPlayers()).slice();
            } catch (e) {
                this.players = (getPlayersCache() || []).slice();
            }

            if (newPlayerId) {
                this.syncSelectedPlayer(newPlayerId);
                this.setPlayer();
            } else {
                this.syncSelectedPlayer();
            }

            this.isLoading = false;
        },

        syncSelectedPlayer(playerId) {
            const id = playerId != null ? playerId : this.value;
            if (!id) {
                this.selectedPlayer = null;
                return;
            }
            this.selectedPlayer =
                this.players.find((player) => String(player.id) === String(id)) || null;
        },

        setPlayer() {
            this.$emit('update:player', this.selectedPlayer);
        },

        // Surfaces an exact name match at the top of the option list.
        //
        // The previous version called `splice(index, -1)`, and a negative
        // deleteCount is clamped to 0 — so it removed nothing and the following
        // `unshift` left a DUPLICATE behind. Worse, `this.players` was the very
        // array handed out by players-cache, so each duplicate was written into
        // the shared cache and showed up in every other player search and in
        // every later search for the rest of the session.
        //
        // Rebuild a new array from the cache instead: never mutate shared state,
        // and re-deriving from the cache each keystroke keeps ordering stable.
        isMatch(searchValue) {
            const term = String(searchValue || '').trim().toLowerCase();
            const source = getPlayersCache() || [];
            if (!term) {
                this.players = source.slice();
                return;
            }
            const index = source.findIndex(
                (player) => String(player.playerName || '').toLowerCase() === term
            );
            this.players = index === -1
                ? source.slice()
                : [source[index], ...source.slice(0, index), ...source.slice(index + 1)];
        },
    },
};
</script>
<style type="text/css"></style>
