<!-- @format -->
<template>
    <div class="character-videos">
        <div v-if="selectedVideoType === 'Combos'">
            <character-combos
                :account="account"
                :characterId="characterId"
                :gameId="gameId"
            />
        </div>
        <div v-else-if="selectedVideoType === 'Online Matches'">
            <character-online-matches
                :account="account"
                :characterId="characterId"
                :gameId="gameId"
                :pointOnly="pointOnly"
                @update:pointOnly="$emit('update:pointOnly', $event)"
            />
        </div>
        <div v-else-if="selectedVideoType === 'Tournament Matches'">
            <character-tournament-matches
                :account="account"
                :characterId="characterId"
                :gameId="gameId"
                :pointOnly="pointOnly"
                @update:pointOnly="$emit('update:pointOnly', $event)"
            />
        </div>
        <div v-else-if="selectedVideoType === 'Montages'">
            <character-montages
                :account="account"
                :characterId="characterId"
                :gameId="gameId"
            />
        </div>
        <div v-else-if="selectedVideoType === 'Matchups'">
            <character-matchups
                :account="account"
                :character2Id="character2Id"
                :characterId="characterId"
            />
        </div>
    </div>
</template>

<script>
import CharacterOnlineMatches from '@/components/character/character-online-matches';
import CharacterTournamentMatches from '@/components/character/character-tournament-matches';
import CharacterCombos from '@/components/character/character-combos';
import CharacterMontages from '@/components/character/character-montages';
import CharacterMatchups from '@/components/character/character-matchups';
export default {
    name: 'CharacterVideos',

    components: {
        'character-online-matches': CharacterOnlineMatches,
        'character-tournament-matches': CharacterTournamentMatches,
        'character-combos': CharacterCombos,
        'character-montages': CharacterMontages,
        'character-matchups': CharacterMatchups,
    },

    props: {
        account: {
            type: Object,
            default: null,
        },

        selectedVideoType: {
            type: String,
            default: 'Online Matches',
        },

        character2Id: {
            type: Array,
            default: null,
        },

        characterId: {
            type: String,
            default: null,
        },

        gameId: {
            type: String,
            default: null,
        },

        pointOnly: {
            type: Boolean,
            default: false,
        },
    },

    emits: ['update:pointOnly'],

    data() {
        return {};
    },

    computed: {},

    watch: {},

    mounted() {},

    beforeUnmount() {},

    methods: {},
};
</script>

<style>
.character-videos {
    position: relative;
    width: 100%;
}

.character-videos video {
    max-width: 900px;
    margin: 0 auto;
    display: block;
}
</style>
