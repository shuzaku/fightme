<!-- @format -->
<template>
    <div class="montage-step">
        <div class="players-container">
            <h3>Players</h3>
            <player-search @update:player="addPlayerToMontage($event)" />
            <div v-if="draft.players.length" class="montage-tags">
                <span
                    v-for="playerId in draft.players"
                    :key="playerId"
                    class="montage-tag"
                >
                    {{ playerLabel(playerId) }}
                    <button type="button" class="montage-tag-remove" @click="removePlayer(playerId)">
                        ×
                    </button>
                </span>
            </div>
        </div>
        <div class="character-container">
            <h3>Characters</h3>
            <character-search
                :gameId="gameId"
                :multiple="true"
                :value="montageCharacterIds"
                placeHolder="Search characters in this montage"
                @update:character="setMontageCharacters($event)"
            />
        </div>
    </div>
</template>

<script>
import CharacterSearch from '@/components/character/character-search';
import PlayerSearch from '@/components/players/player-search';

const copy = ({ type, players, characters }) => ({
    type,
    players: [...(players || [])],
    characters: [...(characters || [])],
});

export default {
    name: 'MontageVideoSettings',

    components: {
        'character-search': CharacterSearch,
        'player-search': PlayerSearch,
    },

    props: {
        gameId: {
            type: String,
            default: null,
        },
        montage: {
            type: Object,
            default: () => ({
                type: null,
                players: [],
                characters: [],
            }),
        },
    },

    emits: ['update:montage'],

    data() {
        return {
            playerNames: {},
            // Edited here and sent up whole, so several changes before the
            // parent re-renders can't overwrite each other.
            draft: copy(this.montage),
        };
    },

    computed: {
        montageCharacterIds() {
            return this.draft.characters.map((c) => c.id).filter(Boolean);
        },
    },

    watch: {
        montage(montage) {
            this.draft = copy(montage);
        },
    },

    methods: {
        emitUpdate(changes) {
            Object.assign(this.draft, changes);
            this.$emit('update:montage', copy(this.draft));
        },

        addPlayerToMontage(player) {
            if (!player || !player.id) return;
            this.playerNames[player.id] = player.playerName || player.name || 'Player';
            if (!this.draft.players.includes(player.id)) {
                this.emitUpdate({ players: [...this.draft.players, player.id] });
            }
        },

        removePlayer(playerId) {
            this.emitUpdate({ players: this.draft.players.filter((id) => id !== playerId) });
        },

        setMontageCharacters(characters) {
            const list = Array.isArray(characters) ? characters : characters ? [characters] : [];
            this.emitUpdate({
                characters: list
                    .filter((c) => c && c.id)
                    .map((c) => ({ id: c.id, name: c.name })),
            });
        },

        playerLabel(playerId) {
            return this.playerNames[playerId] || 'Player';
        },
    },
};
</script>

<style type="text/css">
.montage-step h3 {
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    margin: 0 0 10px;
}

.montage-step .montage-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
}

.montage-step .montage-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 12px;
    background: rgba(62, 180, 137, 0.2);
    color: #fff;
    font-size: 12px;
}

.montage-step .montage-tag-remove {
    background: none;
    border: none;
    color: #fff;
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
    padding: 0;
}
</style>
