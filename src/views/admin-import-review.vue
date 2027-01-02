<!-- @format -->
<template>
    <div class="admin-imports">
        <div class="admin-header">
            <h1>Import review</h1>
            <p>
                Clips the daily import wasn't sure about, and good videos its YouTube search found.
                They go on the site when you approve them.
                <router-link to="/admin/import-channels">Import channels</router-link>
            </p>
        </div>

        <p v-if="message" class="message" :class="{ error: failed }" role="status">{{ message }}</p>

        <loading v-if="loading" />
        <p v-else-if="!videos.length && !failed" class="empty">Nothing to review.</p>
        <p v-else-if="videos.length" class="hint">
            {{ total }} video{{ total === 1 ? '' : 's' }} to review
        </p>

        <div v-for="video in videos" :key="video._id" class="panel">
            <h3>
                <a :href="watchUrl(video)" target="_blank" rel="noopener">{{ video.Title }}</a>
            </h3>
            <p class="hint">
                {{ video.ChannelName }}, {{ video.GameId ? video.GameId.Title : 'unknown game' }},
                {{ formatDate(video.PublishedAt) }}.
                <span v-if="video.Published">{{ video.Published }} already published.</span>
            </p>

            <div v-if="video.Kind === 'tournaments'">
                <p v-if="video.TournamentId">Tournament: {{ video.TournamentId.Name }}</p>
                <div v-else>
                    <v-text-field
                        v-if="!video.picking"
                        v-model="video.tournamentName"
                        theme="dark"
                        label="New tournament name"
                    />
                    <tournament-search v-else @update:tournament="video.chosen = $event" />
                    <v-btn size="small" variant="text" @click="switchTournament(video)">
                        {{
                            video.picking
                                ? 'Add a new tournament instead'
                                : 'Choose an existing tournament'
                        }}
                    </v-btn>
                </div>
            </div>

            <div v-for="clip in video.clips" :key="clip.id" class="clip">
                <div class="clip-row">
                    <div class="clip-details">
                        <a :href="watchUrl(video, clip)" target="_blank" rel="noopener">{{
                            clip.start || 'Watch'
                        }}</a>{{ ' ' }}
                        <template v-if="hasPlayers(clip)">
                            <span v-for="(team, side) in teams(clip)" :key="side">
                                <strong v-if="side"> vs </strong>
                                <span v-for="(player, i) in team" :key="i">
                                    {{ i ? '+ ' : '' }}{{ player.name || 'No known player' }}
                                    <span v-if="!player.id && player.name" class="new-player"
                                        >new player</span
                                    >
                                    ({{ characterNames(video, player) }})
                                </span>
                            </span>
                        </template>
                        <span v-else> {{ clip.text }}</span>
                        <span v-if="clip.round" class="hint"> {{ clip.round }}</span>
                        <ul class="reasons">
                            <li v-for="reason in clip.reasons" :key="reason">{{ reason }}</li>
                        </ul>
                    </div>
                    <div class="buttons">
                        <v-btn
                            size="small"
                            color="primary"
                            :disabled="video.busy || !isComplete(clip) || !hasTournament(video)"
                            @click="approve(video, [clip])"
                            >Approve</v-btn
                        >
                        <v-btn size="small" :disabled="video.busy" @click="toggleEdit(clip)">
                            {{ editing === clip.id ? 'Close' : 'Edit' }}
                        </v-btn>
                        <v-btn size="small" :disabled="video.busy" @click="dismiss(video, [clip])"
                            >Dismiss</v-btn
                        >
                    </div>
                </div>
                <div v-if="editing === clip.id && video.Kind === 'montages'">
                    <div v-for="(player, i) in clip.match.team1Players" :key="i">
                        <h3>Player</h3>
                        <player-search
                            :value="player.id"
                            @update:player="setPlayer(player, $event)"
                        />
                        <h3>Characters</h3>
                        <character-search
                            :value="player.characterIds"
                            :game-id="video.GameId && video.GameId._id"
                            multiple
                            @update:character="player.characterIds = $event.map((c) => c.id)"
                        />
                    </div>
                </div>
                <add-match
                    v-else-if="editing === clip.id"
                    :game-id="video.GameId && video.GameId._id"
                    :match="clip.match"
                    @update:match="clip.match = $event"
                />
            </div>

            <div class="buttons">
                <v-btn
                    v-if="complete(video).length > 1"
                    color="primary"
                    :disabled="video.busy || !hasTournament(video)"
                    @click="approve(video, complete(video))"
                >
                    Approve {{ complete(video).length }} complete clips
                </v-btn>
                <v-btn :disabled="video.busy" @click="dismissAll(video)">Dismiss the rest</v-btn>
            </div>
        </div>

        <v-btn v-if="videos.length < total" :loading="loadingMore" @click="loadMore"
            >Show more</v-btn
        >
    </div>
</template>

<script>
import moment from 'moment';
import ImportsService from '@/services/imports-service';
import { loadCharacters } from '@/services/characters-cache';
import { buildYoutubeWatchUrl } from '@/utils/tournament-bulk-match-parse';
import AddMatch from '@/components/videos/add-match';
import TournamentSearch from '@/components/tournament/tournament-search';
import PlayerSearch from '@/components/players/player-search';
import CharacterSearch from '@/components/character/character-search';
import Loading from '@/components/common/loading';

const emptyPlayer = (slot) => ({ id: null, name: null, characterIds: [], slot, characterCount: 1 });

const toTeam = (players, slot) =>
    players.length
        ? players.map((p) => ({
              ...emptyPlayer(slot),
              id: p.PlayerId || null,
              name: p.Name,
              characterIds: p.CharacterIds || [],
          }))
        : [emptyPlayer(slot)];

const fromTeam = (players) =>
    players.map((p) => ({ PlayerId: p.id, Name: p.name, CharacterIds: p.characterIds }));

const toClip = (entry, kind) => ({
    isMontage: kind === 'montages',
    id: entry._id,
    text: entry.Text,
    start: entry.ClipStart,
    round: entry.SecondaryNotes,
    reasons: entry.Reasons || [],
    match: {
        team1Players: toTeam(entry.Team1, 1),
        team2Players: kind === 'montages' ? [] : toTeam(entry.Team2, 2),
    },
});

export default {
    name: 'AdminImportReview',

    components: {
        'add-match': AddMatch,
        'tournament-search': TournamentSearch,
        'player-search': PlayerSearch,
        'character-search': CharacterSearch,
        loading: Loading,
    },

    data() {
        return {
            videos: [],
            total: 0,
            characters: {}, // game id -> { character id -> name }
            editing: null,
            loading: true,
            loadingMore: false,
            message: '',
            failed: false,
        };
    },

    async mounted() {
        await this.load();
        this.loading = false;
    },

    methods: {
        show(message, failed = false) {
            this.message = message;
            this.failed = failed;
        },

        showError(error) {
            const data = (error.response && error.response.data) || {};
            this.show(data.message || error.message, true);
        },

        async load() {
            try {
                const { data } = await ImportsService.getReview(this.videos.length);
                const known = new Set(this.videos.map((v) => v._id));
                const added = data.videos
                    .filter((v) => !known.has(v._id))
                    .map(({ Entries, ...video }) => ({
                        ...video,
                        clips: Entries.map((entry) => toClip(entry, video.Kind)),
                        tournamentName: video.SuggestedTournament || '',
                        chosen: null, // an existing tournament, { id, name }
                        picking: false,
                        busy: false,
                    }));
                this.videos.push(...added);
                this.total = data.total;
                await this.loadCharacterNames(added);
            } catch (error) {
                this.showError(error);
            }
        },

        async loadMore() {
            this.loadingMore = true;
            await this.load();
            this.loadingMore = false;
        },

        async loadCharacterNames(videos) {
            const ids = new Set(videos.map((v) => v.GameId && v.GameId._id).filter(Boolean));
            await Promise.all(
                [...ids]
                    .filter((id) => !this.characters[id])
                    .map(async (id) => {
                        const names = {};
                        (await loadCharacters(id)).forEach((c) => (names[c.id] = c.name));
                        this.characters[id] = names;
                    })
            );
        },

        teams: (clip) =>
            [clip.match.team1Players, clip.match.team2Players].filter((team) => team.length),

        setPlayer(player, choice) {
            player.id = choice ? choice.id : null;
            player.name = choice ? choice.playerName : null;
        },

        players(clip) {
            return [...clip.match.team1Players, ...clip.match.team2Players];
        },

        hasPlayers(clip) {
            return clip.isMontage || this.players(clip).some((p) => p.id || p.name);
        },

        isComplete(clip) {
            // A montage doesn't have to name its player.
            return this.players(clip).every(
                (p) => (p.id || p.name || clip.isMontage) && p.characterIds.length
            );
        },

        complete(video) {
            return video.clips.filter(this.isComplete);
        },

        hasTournament(video) {
            if (video.Kind !== 'tournaments' || video.TournamentId) return true;
            return !!(video.picking ? video.chosen : video.tournamentName.trim());
        },

        characterNames(video, player) {
            const names = this.characters[video.GameId && video.GameId._id] || {};
            return player.characterIds.map((id) => names[id] || '?').join(', ') || 'no character';
        },

        watchUrl: (video, clip) => buildYoutubeWatchUrl(video.VideoId, clip && clip.start),

        formatDate: (date) => moment(date).format('MMM D, YYYY'),

        toggleEdit(clip) {
            this.editing = this.editing === clip.id ? null : clip.id;
        },

        switchTournament(video) {
            video.picking = !video.picking;
            video.chosen = null;
        },

        async approve(video, clips) {
            const body = {
                Entries: clips.map((clip) => ({
                    Id: clip.id,
                    Team1: fromTeam(clip.match.team1Players),
                    Team2: fromTeam(clip.match.team2Players),
                })),
            };
            if (!video.TournamentId && video.picking) body.TournamentId = video.chosen.id;
            else if (!video.TournamentId) body.TournamentName = video.tournamentName;

            await this.change(video, clips, async () => {
                const { data } = await ImportsService.approveClips(video._id, body);
                video.Published += data.published;
                // The server has one now, so the next clip doesn't need to ask.
                if (video.Kind === 'tournaments' && !video.TournamentId) {
                    video.TournamentId = {
                        Name: video.picking ? video.chosen.name : video.tournamentName,
                    };
                }
                return `${data.published} clip${data.published === 1 ? '' : 's'} published.`;
            });
        },

        dismiss(video, clips) {
            return this.change(video, clips, async () => {
                await ImportsService.dismissClips(
                    video._id,
                    clips.map((c) => c.id)
                );
                return `${clips.length} clip${clips.length === 1 ? '' : 's'} dismissed.`;
            });
        },

        dismissAll(video) {
            const n = video.clips.length;
            if (!window.confirm(`Dismiss ${n} clip${n === 1 ? '' : 's'} from this video?`)) return;
            this.dismiss(video, video.clips);
        },

        async change(video, clips, action) {
            video.busy = true;
            try {
                this.show(await action());
                const gone = new Set(clips.map((c) => c.id));
                video.clips = video.clips.filter((c) => !gone.has(c.id));
                if (!video.clips.length) {
                    this.videos = this.videos.filter((v) => v !== video);
                    this.total--;
                }
            } catch (error) {
                this.showError(error);
            }
            video.busy = false;
        },
    },
};
</script>

<style src="../styles/admin-imports.css"></style>
