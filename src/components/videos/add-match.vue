<!-- @format -->
<template>
    <div class="add-match">
        <!--- players --->
        <div class="players-container">
            <div class="team1">
                <div v-for="(player, index) in draft.team1Players" :key="index" class="player1">
                    <div class="player-header">
                        <h3>Team 1 Player {{ index + 1 }}</h3>
                        <v-btn
                            v-if="draft.team1Players.length > 1"
                            icon density="compact" variant="text"
                            size="small"
                            class="remove-player-btn"
                            @click="removePlayer(draft.team1Players, index)"
                        >
                            <i class="fas fa-times"></i>
                        </v-btn>
                    </div>
                    <div class="player-container">
                        <player-search
                            :value="player.id"
                            @update:player="setPlayer(player, $event)"
                        />
                    </div>
                    <div class="character-container">
                        <h3>Characters</h3>
                        <character-search
                            :value="player.characterIds"
                            :gameId="gameId"
                            multiple
                            @update:character="setCharacters(player, $event)"
                        />
                    </div>
                </div>
                <v-btn v-if="draft.team1Players.length < 2" @click="addPlayer(draft.team1Players)"
                    >Add player to team 1</v-btn
                >
            </div>
            <div class="versus">Vs.</div>
            <div class="team2">
                <div v-for="(player, index) in draft.team2Players" :key="index" class="player2">
                    <div class="player-header">
                        <h3>Team 2 Player {{ index + 1 }}</h3>
                        <v-btn
                            v-if="draft.team2Players.length > 1"
                            icon density="compact" variant="text"
                            size="small"
                            class="remove-player-btn"
                            @click="removePlayer(draft.team2Players, index)"
                        >
                            <i class="fas fa-times"></i>
                        </v-btn>
                    </div>
                    <div class="player-container">
                        <player-search
                            :value="player.id"
                            multiple
                            @update:player="setPlayer(player, $event)"
                        />
                    </div>
                    <div class="character-container">
                        <h3>Characters</h3>
                        <character-search
                            :value="player.characterIds"
                            :gameId="gameId"
                            multiple
                            @update:character="setCharacters(player, $event)"
                        />
                    </div>
                </div>
                <v-btn v-if="draft.team2Players.length < 2" @click="addPlayer(draft.team2Players)"
                    >Add player to team 2</v-btn
                >
            </div>
        </div>
    </div>
</template>

<script>
import PlayerSearch from '@/components/players/player-search';
import CharacterSearch from '@/components/character/character-search';

const blankPlayer = () => ({
    id: null,
    name: null,
    characterIds: [],
    slot: null,
    characterCount: 1,
});

const copy = (match) =>
    match
        ? JSON.parse(JSON.stringify(match))
        : { team1Players: [blankPlayer()], team2Players: [blankPlayer()], winningPlayers: null };

export default {
    name: 'AddMatch',

    components: {
        'player-search': PlayerSearch,
        'character-search': CharacterSearch,
    },

    props: {
        gameId: {
            type: String,
            default: null,
        },
        match: {
            type: Object,
            default: null,
        },
    },

    emits: ['update:match'],

    data() {
        return {
            // Edited here and sent up whole, so several changes before the
            // parent re-renders can't overwrite each other.
            draft: copy(this.match),
        };
    },

    watch: {
        match(match) {
            // Our own change coming back down needs no work.
            if (JSON.stringify(match) !== JSON.stringify(this.draft)) {
                this.draft = copy(match);
            }
        },
    },

    methods: {
        update() {
            this.$emit('update:match', copy(this.draft));
        },

        setPlayer(player, choice) {
            player.id = choice ? choice.id : null;
            player.name = choice ? choice.playerName : null;
            this.update();
        },

        setCharacters(player, characters) {
            player.characterIds = characters.map((character) => character.id);
            this.update();
        },

        addPlayer(team) {
            team.push(blankPlayer());
            this.update();
        },

        removePlayer(team, index) {
            team.splice(index, 1);
            this.update();
        },
    },
};
</script>

<style type="text/css">
.add-match .versus {
    margin: 40px 0;
    padding: 8px;
    border-top: 1px dashed #ccc;
    border-bottom: 1px dashed #ccc;
}

.add-match .player-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}

.add-match .player-header h3 {
    margin: 0;
}

.add-match .remove-player-btn {
    color: #ff6b6b !important;
    opacity: 0.7;
    transition: opacity 0.2s ease;
}

.add-match .remove-player-btn:hover {
    opacity: 1;
}
</style>
