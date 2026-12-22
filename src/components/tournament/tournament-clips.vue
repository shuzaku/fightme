<!-- @format -->
<template>
    <div class="tournament-clips">
        <div class="clip-list">
            <div v-for="video in videos" :key="video.matchId">
                <tournament-match-video-card
                    v-model="video.isPlaying"
                    :video="video"
                    :favoriteVideos="account ? account.favoriteVideos : null"
                    :account="account"
                    :matchId="video.matchId"
                />
            </div>
        </div>

        <div v-if="isLoading" class="clips-loading">Loading matches…</div>

        <div v-else-if="loadFailed" class="clips-empty">
            <p>Matches could not be loaded.</p>
            <button class="clips-more-btn" @click="fetchPage()">Try again</button>
        </div>

        <div v-else-if="isLast && !videos.length" class="clips-empty">
            No match videos for this tournament yet.
        </div>

        <div v-else-if="!isLast" class="clips-more">
            <button class="clips-more-btn" @click="fetchPage()">Load more matches</button>
        </div>
    </div>
</template>

<script>
import TournamentMatchService from '@/services/tournament-match-service';
import TournamentMatchVideoCard from '@/components/videos/tournament-match-video-card';

// Fixed by the API (queryTournamentMatchesByTournamentId).
const PAGE_SIZE = 5;

export default {
    name: 'TournamentClips',

    components: {
        'tournament-match-video-card': TournamentMatchVideoCard,
    },

    props: {
        tournamentId: {
            type: String,
            default: null,
        },
        account: {
            type: Object,
            default: null,
        },
    },

    data() {
        return {
            videos: [],
            isLoading: false,
            isLast: false,
            loadFailed: false,
            // Rows received, which is what the API pages on. videos.length can
            // be lower when a malformed or repeated clip is dropped.
            fetchedCount: 0,
        };
    },

    created() {
        if (this.tournamentId) this.fetchPage();
    },

    methods: {
        async fetchPage() {
            if (this.isLoading || this.isLast || !this.tournamentId) return;
            this.isLoading = true;
            this.loadFailed = false;
            try {
                const response = await TournamentMatchService.getTournamentMatches({
                    skip: this.fetchedCount,
                    searchQuery: [],
                    id: this.tournamentId,
                });
                const batch = (response.data && response.data.matches) || [];
                this.fetchedCount += batch.length;
                if (batch.length < PAGE_SIZE) this.isLast = true;
                batch.forEach((raw) => {
                    if (this.videos.some((v) => v.matchId === raw._id)) return;
                    const hydrated = this.hydrate(raw);
                    if (hydrated) this.videos.push(hydrated);
                });
            } catch (e) {
                console.error('tournament-clips: failed to load videos', e);
                this.loadFailed = true;
            }
            this.isLoading = false;
        },

        // tournament-match-video-card wants a fully-resolved object: player
        // names and characters come back as separate lookup arrays
        // (Team1Player / Team1PlayerCharacters) that have to be joined onto the
        // Team1Players entries by id. Same shape tournament.vue builds.
        hydrate(video) {
            try {
                const game = (video.Game && video.Game[0]) || null;
                const tournament = (video.Tournament && video.Tournament[0]) || null;

                return {
                    matchId: video._id,
                    contentType: 'Tournament Match',
                    isEditing: false,
                    isPlaying: false,
                    videoUrl: video.VideoUrl,
                    game: game
                        ? { title: game.Title, logoUrl: game.LogoUrl, id: game._id }
                        : { title: null, logoUrl: null, id: null },
                    match: {
                        team1Players: this.hydrateTeam(video.Team1Players, video.Team1Player, video.Team1PlayerCharacters),
                        team2Players: this.hydrateTeam(video.Team2Players, video.Team2Player, video.Team2PlayerCharacters),
                        startTime: video.ClipStart ? this.convertTime(video.ClipStart) : null,
                        endTime: video.ClipEnd ? this.convertTime(video.ClipEnd) : null,
                        notes: video.Notes || null,
                        secondaryNotes: video.SecondaryNotes || null,
                    },
                    tournament: tournament
                        ? { name: tournament.Name, logoUrl: tournament.Image }
                        : { name: null, logoUrl: null },
                    videoType: video.VideoPlatform,
                };
            } catch (e) {
                // A single malformed clip shouldn't take out the whole list —
                // tournament.vue's version throws on a missing player/character
                // lookup and loses the page.
                console.warn('tournament-clips: skipping malformed clip', video && video._id, e);
                return null;
            }
        },

        hydrateTeam(players, playerLookup, characterLookup) {
            return (players || []).map((player) => {
                const match = (playerLookup || []).find((p) => String(p._id) === String(player.Id));
                return {
                    id: player.Id,
                    slot: player.Slot,
                    // 1,369 of 3,697 clips reference a player id that no longer
                    // exists in the players collection, so the lookup array comes
                    // back empty. Label it rather than rendering a blank gap —
                    // and note tournament.vue's version throws outright here
                    // (`.filter(...)[0].Name` on an empty array), losing the
                    // whole page of videos.
                    name: match ? match.Name : 'Unknown player',
                    characters: this.hydrateCharacters(player.CharacterIds, characterLookup),
                };
            });
        },

        hydrateCharacters(characterIds, characters) {
            return (characterIds || [])
                .map((id) => (characters || []).find((c) => String(c._id) === String(id)))
                .filter(Boolean)
                .map((c) => ({ name: c.Name || null, id: c._id, imageUrl: c.AvatarUrl }));
        },

        convertTime(time) {
            const parts = String(time).split(':');
            if (parts.length === 3) {
                return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);
            }
            if (parts.length === 2) {
                return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
            }
            return parseInt(parts[0], 10);
        },
    },
};
</script>

<style scoped>
.tournament-clips .clips-loading,
.tournament-clips .clips-empty {
    color: rgba(255, 255, 255, 0.6);
    font-size: 14px;
    padding: 16px 0;
}

.tournament-clips .clips-more {
    display: flex;
    justify-content: center;
    margin-top: 20px;
}

.tournament-clips .clips-more-btn {
    padding: 10px 28px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    font-family: 'Roboto', sans-serif;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;
}

.tournament-clips .clips-more-btn:hover {
    border-color: #3eb489;
    color: #3eb489;
}
</style>
