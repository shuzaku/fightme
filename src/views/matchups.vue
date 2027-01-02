<!-- @format -->
<template>
    <div ref="videoViewRef" class="matchups-view">
        <loading v-if="isLoading"></loading>
        <div v-else>
            <div class="header">
                <h1>Character Matchup</h1>
                <div class="character-pills">
                    <div v-if="character1" @click="navigateToCharacter(character1.id)">
                        <character-nav
                            :key="character1.id"
                            :character="character1"
                            :showMenu="false"
                        />
                    </div>
                    <p class="versus">Vs.</p>
                    <div v-if="character2" @click="navigateToCharacter(character2.id)">
                        <character-nav
                            :key="character2.id"
                            :character="character2"
                            :showMenu="false"
                        />
                    </div>
                </div>
            </div>
            <div v-if="videos.length > 0" class="videos-container">
                <div
                    v-for="(video, index) in videos"
                    :key="index"
                    :class="{ selected: video.selected }"
                >
                    <match-video-card
                        v-if="video.contentType === 'Match'"
                        v-model="video.isPlaying"
                        :matchId="video.matchId"
                        :account="account"
                        :favoriteVideos="account ? account.favoriteVideos : null"
                        @video:delete="refreshDelete()"
                    />
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import CharacterMatchupService from '@/services/character-matchup-service';
import CharactersService from '@/services/characters-service';
import { characterPagePath } from '@/utils/game-character-routes';
import NewMatchVideoCard from '@/components/videos/match-video-card';
import CharacterNav from '@/components/character/character-nav';
import Loading from '@/components/common/loading';
import { setPageTitle } from '@/services/og-meta-service';

import { eventbus } from '@/main';

export default {
    name: 'Matchups',

    components: {
        'match-video-card': NewMatchVideoCard,
        'character-nav': CharacterNav,
        loading: Loading,
    },

    props: {
        account: {
            type: Object,
            default: null,
        },
    },

    data() {
        return {
            videos: [],
            isLoading: true,
            query: null,
            savedQuery: null,
            favorites: [],
            filter: 'Match',
            sort: null,
            character1Id: this.$route.params ? this.$route.params.id : null,
            character2Id: this.$route.params ? this.$route.params.id2 : null,
            character1: null,
            character2: null,
        };
    },

    computed: {
        skip: function () {
            return this.videos.length;
        },

        path: function () {
            return this.$route.path;
        },

        character1Slug: function () {
            return this.$route.params.slug1;
        },

        character2Slug: function () {
            return this.$route.params.slug2;
        },
    },

    watch: {
        path() {
            this.videos = [];
            this.character1Id = this.$route.params.id;
            this.character2Id = this.$route.params.id2;
            this.character1 = null;
            this.character2 = null;
            this.queryVideos();
            this.loadCharacters();
        },
    },

    mounted() {
        if (this.account && this.account.id) {
            this.updateFavorites();
        }
        if (
            (this.character1Id && this.character2Id) ||
            (this.character1Slug && this.character2Slug)
        ) {
            this.queryVideos();
            this.setMatchupTitle();
            this.loadCharacters();
        }
        window.addEventListener('scroll', this.handleScroll);
        eventbus.$on('account:update', this.updateFavorites);
        eventbus.$on('matchup-character1', this.addCharacter1);
        eventbus.$on('matchup-character2', this.addCharacter2);
    },

    beforeUnmount() {
        window.removeEventListener('scroll', this.handleScroll);
        eventbus.$off('account:update', this.updateFavorites);
        eventbus.$off('matchup-character1', this.addCharacter1);
        eventbus.$off('matchup-character2', this.addCharacter2);
    },

    methods: {
        setMatchupTitle() {
            if (this.character1 && this.character2) {
                const c1 = this.character1.name;
                const c2 = this.character2.name;
                setPageTitle(
                    `${c1} vs ${c2} matchup footage`,
                    `Watch every indexed ${c1} vs ${c2} match on Fighters Edge. Filter by player, tournament tier, and more.`
                );
            } else {
                setPageTitle(
                    'Matchup footage',
                    'Watch character matchup footage on Fighters Edge. Filter by player, tournament, and skill level.'
                );
            }
        },

        async queryVideos() {
            var searchQuery = [
                {
                    characters: { character1: this.character1Id, character2: this.character2Id },
                },
            ];

            if (this.character1Slug && this.character2Slug) {
                searchQuery[0].characters.character1 = this.character1Slug;
                searchQuery[0].characters.character2 = this.character2Slug;
            }

            var queryParameter = {
                skip: this.skip,
                sort: this.sort,
                filter: this.filter,
                searchQuery: searchQuery,
            };

            var response = null;

            if (this.character1Slug && this.character2Slug) {
                response = await CharacterMatchupService.querySlugMatchup(queryParameter);
            } else {
                response = await CharacterMatchupService.queryMatchup(queryParameter);
            }

            this.hydrateVideos(response);
            // this.checkFavorites();

            this.isLoading = false;
        },

        hydrateVideos(response) {
            response.data.matches.forEach((match) => {
                this.videos.push({
                    matchId: match._id,
                    contentType: 'Match',
                    isEditing: false,
                    isPlaying: false,
                });
            });
        },

        // Reads both characters from the link, which holds either ids or slugs.
        async loadCharacters() {
            const path = this.path;
            const bySlug = Boolean(this.character1Slug && this.character2Slug);
            const load = async (key) => {
                try {
                    const response = bySlug
                        ? await CharactersService.getCharacterBySlug({ slug: key.toLowerCase() })
                        : await CharactersService.getCharacter({ id: key });
                    const row = response.data.characters && response.data.characters[0];
                    return row ? this.hydrateCharacter(row) : null;
                } catch (e) {
                    return null;
                }
            };
            const [first, second] = await Promise.all(
                (bySlug
                    ? [this.character1Slug, this.character2Slug]
                    : [this.character1Id, this.character2Id]
                ).map(load)
            );
            // The visitor may have moved on to another matchup meanwhile.
            if (path !== this.path) return;
            this.character1 = first;
            this.character2 = second;
            if (first) this.character1Id = first.id;
            if (second) this.character2Id = second.id;
            this.setMatchupTitle();
        },

        hydrateCharacter(row) {
            return {
                id: row._id,
                name: row.Name,
                slug: row.Slug || null,
                imageUrl: row.AvatarUrl,
                fullArtUrl: row.ImageUrl || row.AvatarUrl,
                gameId: row.GameId,
                archetype: row.Archetype,
                pickRate: row.PickRate,
                winRate: row.WinRate,
                tier: row.Tier,
                ease: row.Ease,
            };
        },

        onWaypoint({ el, going, direction }) {
            var objectId = el.id;
            var featuredVideo = this.videos.find((video) => video.matchId === objectId);
            if (going === this.$waypointMap.GOING_IN && direction) {
                featuredVideo.isPlaying = true;
            }

            if (going === this.$waypointMap.GOING_OUT && direction) {
                featuredVideo.isPlaying = false;
            }
        },

        handleScroll() {
            var bottomOfWindow =
                document.documentElement.scrollTop + window.innerHeight ===
                document.documentElement.offsetHeight;
            if (bottomOfWindow && !this.isLoading) {
                this.queryVideos();
            }
        },

        addedNewVideo() {
            this.videos = [];
            this.queryVideos();
        },

        updateFavorites() {
            if (this.account && this.account.id) {
                this.favorites = this.account.favoriteVideos.map((video) => {
                    return {
                        contentType: video.contentType,
                        id: video.id,
                    };
                });
            }
        },

        checkFavorites() {
            this.favorites.forEach((favorite) => {
                this.videos.filter((video) => video.id === favorite.id)[0].isFavorited = true;
            });
        },

        addCharacter1(characterId) {
            if (this.character2Id) {
                this.$router.push(`/matchups/${characterId}/${this.character2Id}`);
            } else {
                this.character1Id = characterId;
            }
        },

        addCharacter2(characterId) {
            if (this.character1Id) {
                this.$router.push(`/matchups/${this.character1Id}/${characterId}`);
            } else {
                this.character2Id = characterId;
            }
        },

        async navigateToCharacter(characterId) {
            try {
                const r = await CharactersService.getCharacter({ id: characterId });
                var row = r.data.characters && r.data.characters[0];
                if (!row) {
                    this.$router.push(`/character/${characterId}`);
                    return;
                }
                var gameLike = row.Game && row.Game[0] ? { Abbreviation: row.Game[0].Abbreviation } : null;
                var path = characterPagePath(gameLike, {
                    id: row._id,
                    slug: row.Slug,
                    name: row.Name,
                });
                if (path) {
                    this.$router.push(path);
                }
            } catch (e) {
                this.$router.push(`/character/${characterId}`);
            }
        },
    },
};
</script>

<style>
.matchups-view {
    position: relative;
    padding-top: 200px;
    height: 100%;
    overflow: hidden;
    width: 100%;
}

.matchups-view h1 {
    color: #fff;
    text-transform: uppercase;
    margin-bottom: 10px;
}

.matchups-view::-webkit-scrollbar-track {
    box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.2);
    border-radius: 10px;
    background-color: #1f1d2b;
}

.matchups-view::-webkit-scrollbar {
    width: 12px;
    background-color: #1f1d2b;
}

.matchups-view::-webkit-scrollbar-thumb {
    border-radius: 10px;
    box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.2);
    background-color: #515b89;
}

.matchups-view .videos-container {
    position: relative;
    width: 100%;
}

.matchups-view .videos-container video {
    max-width: 900px;
    margin: 0 auto;
    display: block;
}

.matchups-view .character-pills {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.matchups-view .character-pills > div {
    flex: 1 1 0;
    min-width: 0;
}

.matchups-view .character-pills .character-nav {
    min-width: initial;
    cursor: pointer;
}

/* The character banner is sized for a full page; two sit side by side here. */
.matchups-view .character-pills .hero {
    min-height: 200px;
    padding: 20px 24px;
}

.matchups-view .character-pills .hero-name {
    font-size: clamp(28px, 3vw, 48px);
}

.matchups-view .character-pills .hero-archetype {
    margin-bottom: 0;
}

.matchups-view .character-pills .stats,
.matchups-view .character-pills .hero-ghost-name {
    display: none;
}

.matchups-view .header {
    width: 100%;
    margin-bottom: 24px;
}

.matchups-view .versus {
    font-size: 30px;
    color: #fff;
    margin: 0 40px;
}

#app.mobile.small-mobile .matchups-view .character-pills {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
}

#app.mobile.small-mobile .matchups-view .character-pills > div {
    flex: none;
    text-align: left;
}

#app.mobile.small-mobile .matchups-view .header > h1 {
    text-align: center;
}
</style>
