<!-- @format -->
<template>
    <div ref="videoList" class="montage-video-card">
        <div v-if="isLoading"></div>
        <div v-else class="montage-card card">
            <div
                :id="montageId"
                v-waypoint="{
                    active: true,
                    callback: onWaypoint,
                    options: intersectionOptions,
                }"
                class="video-container"
            >
                <youtube-media
                    v-if="video.videoType === 'youtube'"
                    ref="youtubeRef"
                    :video-id="video.url"
                    :player-width="556"
                    :player-height="313"
                    :player-vars="{ rel: 0, autoplay: 0, start: video.startTime, end: video.endTime }"
                    :mute="true"
                    :playsinline="1"
                    @ready="ready"
                />
            </div>
            <div class="card-label">Montage</div>
            <div v-if="!video.isEditing" class="aside">
                <div class="info">
                    <div v-if="video.game" class="game">
                        <div class="game-title" @click="queryGame(video.game)">
                            <img :src="video.game.logoUrl" :alt="video.game.name" />
                        </div>
                    </div>
                    <div class="players">
                        <div class="team1">
                            <div
                                v-for="(player, playerIndex) in montagePlayers"
                                :key="player.id || 'montage-player-' + playerIndex"
                                class="player"
                            >
                                <div
                                    v-if="player.id"
                                    class="heavy-weight player-name"
                                    @click="queryPlayer(player)"
                                >
                                    <p>{{ player.name }}</p>
                                </div>
                                <div
                                    v-if="showCharactersForPlayer(playerIndex)"
                                    class="characters"
                                >
                                    <div
                                        v-for="(character, index) in video.montage.characters"
                                        :key="character.id || index"
                                        class="character"
                                    >
                                        <div
                                            class="character-name"
                                            @click="queryCharacter(character)"
                                        >
                                            <p>
                                                <span>
                                                    <div class="img-container">
                                                        <img
                                                            :src="character.imageUrl"
                                                            :alt="character.name"
                                                        />
                                                    </div>
                                                    {{ character.name }}</span
                                                >
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="admin-controls">
                    <collection-search
                        v-if="showCollections"
                        :value="video.collections"
                        :account="account"
                        multiple
                        @update:collection="updateCollections($event, video)"
                    />
                    <v-btn
                        v-if="account"
                        class="favorite-button"
                        @click="showCollections = !showCollections"
                    >
                        <v-icon> mdi-plus </v-icon>
                    </v-btn>
                    <v-btn v-if="isAdmin" @click="editVideo()">
                        <v-icon color="white"> mdi-wrench </v-icon>
                    </v-btn>
                    <v-btn v-if="isAdmin" @click="deleteVideo()">
                        <v-icon color="white"> mdi-delete </v-icon>
                    </v-btn>
                    <v-btn v-if="account && !video.isFavorited" class="favorite-button" @click="favoriteVideo()">
                        <v-icon> mdi-heart-outline </v-icon>
                    </v-btn>
                    <v-btn v-else-if="account" class="unfavorite-button" @click="unfavoriteVideo()">
                        <v-icon> mdi-heart </v-icon>
                    </v-btn>
                    <v-btn class="share-button" @click="copyLink()">
                        <v-icon> mdi-link </v-icon>
                    </v-btn>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { copyText } from '@/utils/copy-text';
import MontagesService from '@/services/montages-service';
import CollectionSearch from '@/components/collection/collection-search';
import CollectionsService from '@/services/collections-service';
import { eventbus } from '@/main';
import { pauseWaypointMedia } from '@/utils/pause-waypoint-media';
import { characterPagePath, gameHrefFromLike, playerPagePath } from '@/utils/game-character-routes';

export default {
    name: 'VideoCard',
    components: {
        'collection-search': CollectionSearch,
    },

    props: {
        montageId: {
            type: String,
            default: null,
        },
        modelValue: {
            type: Boolean,
            default: false,
        },
        isFirst: {
            type: Boolean,
            default: false,
        },
        favoriteVideos: {
            type: Array,
            default: null,
        },
        account: {
            type: Object,
            default: null,
        },
    },

    emits: ['video:delete', 'update:modelValue'],

    data() {
        return {
            videoCurrentTime: 0,
            isLoading: true,
            video: {
                videoType: null,
                isPlaying: false,
                url: null,
                isFavorited: false,
            },
            intersectionOptions: {
                root: null,
                rootMargin: '0px 0px 0px 0px',
                threshold: 1,
            },
            player: null,
            collections: null,
            showCollections: false,
        };
    },

    computed: {
        formattedInputs() {
            return this.video.combo.inputs.join(' > ');
        },
        isAdmin() {
            return this.account && this.account.role === 'admin';
        },
        montagePlayers() {
            const players = (this.video.montage && this.video.montage.players) || [];
            if (players.length) {
                return players;
            }
            const characters = (this.video.montage && this.video.montage.characters) || [];
            if (characters.length) {
                return [{ id: null, name: null }];
            }
            return [];
        },
    },

    watch: {
        'video.isPlaying'() {
            if (this.video.videoType === 'uploaded') {
                if (this.video.isPlaying === true) {
                    this.$refs.videoRef.play();
                } else {
                    this.$refs.videoRef.pause();
                }
            } else if (this.video.videoType === 'youtube' && this.player) {
                if (this.video.isPlaying === true) {
                    this.player.playVideo();
                } else {
                    this.player.pauseVideo();
                }
            }

            if (this.modelValue === true && this.video.combo.startTime) {
                this.setTimer();
            }
        },

        videoCurrentTime() {
            if (this.videoCurrentTime > parseInt(this.video.combo.endTime)) {
                this.$refs.youtubeRef.player.seekTo(this.video.combo.startTime);
            }
        },
    },

    created() {
        if (this.account && this.account.id) {
            this.getCollections();
        }
        this.getMontage();
        this.playVideo();
    },

    methods: {
        extractYoutubeId(url) {
            if (!url || typeof url !== 'string') return null;
            var s = url.trim();
            if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
            var m = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
            return m ? m[1] : null;
        },

        inferVideoType(url) {
            if (!url) return null;
            var u = url.trim().toLowerCase();
            if (u.includes('youtube') || u.includes('youtu.be') || /^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return 'youtube';
            if (u.includes('twitter') || u.includes('x.com')) return 'twitter';
            return 'uploaded';
        },

        async getMontage() {
            const response = await MontagesService.getMontage(this.montageId);
            var montageResponse = response.data.montages[0];
            this.video.montage = {
                players: montageResponse.Player.map((player) => {
                    return {
                        id: player._id,
                        name: player.Name,
                        slug: player.Slug || null,
                    };
                }),
                characters: montageResponse.Characters.map((character) => {
                    return {
                        id: character._id,
                        imageUrl: character.AvatarUrl,
                        name: character.Name,
                        slug: character.Slug || null,
                    };
                }),
                collections: this.assignCollection(this.montageId),
            };
            this.video.url = this.extractYoutubeId(montageResponse.VideoUrl) || montageResponse.VideoUrl;
            this.video.videoType = this.inferVideoType(montageResponse.VideoUrl);
            const gameDoc = montageResponse.Game && montageResponse.Game[0];
            if (gameDoc) {
                this.video.game = {
                    id: gameDoc._id,
                    name: gameDoc.Name,
                    logoUrl: gameDoc.LogoUrl,
                    slug: gameDoc.Slug || null,
                };
            }
            this.video.isPlaying = false;
            this.video.montage.id = this.montageId;
            this.video.contentType = 'Montage';
            this.video.isFavorited = (this.favoriteVideos || []).some(
                (favorite) => favorite.id === this.montageId
            );
            this.isLoading = false;
        },

        playVideo() {
            if (this.video.videoType === 'uploaded') {
                if (this.video.isPlaying) {
                    this.$refs.videoRef.play();
                }
            } else if (this.video.videoType === 'youtube') {
                if (this.video.isPlaying) {
                    // this.player.playVideo();
                }
            }
        },

        ready(event) {
            this.player = event.target;
            if (this.video.isPlaying) {
                this.player.playVideo();
                if (this.video.startTime) {
                    this.setTimer();
                }
            }
        },

        async deleteVideo() {
            if (!window.confirm('Delete this montage? This cannot be undone.')) return;
            var montageId = this.montageId && this.montageId.id ? this.montageId.id : this.montageId;
            var montageResponse = await MontagesService.deleteMatch(montageId);
            this.$emit('video:delete', montageResponse);
        },

        showCharactersForPlayer(playerIndex) {
            const players = (this.video.montage && this.video.montage.players) || [];
            const characters = (this.video.montage && this.video.montage.characters) || [];
            if (!characters.length) {
                return false;
            }
            if (!players.length) {
                return playerIndex === 0;
            }
            return playerIndex === players.length - 1;
        },

        queryPlayer(player) {
            var path = playerPagePath(player);
            if (path) { this.$router.push(path); }
        },

        queryGame(gameLike) {
            var path = gameHrefFromLike(gameLike);
            if (path) {
                this.$router.push(path);
            }
        },

        queryCharacter(characterOrId) {
            var ch =
                typeof characterOrId === 'object' && characterOrId != null
                    ? characterOrId
                    : { id: characterOrId };
            var path = characterPagePath(this.video.game, ch);
            if (path) {
                this.$router.push(path);
            }
        },

        setTimer() {
            this.$nextTick(function () {
                window.setInterval(() => {
                    this.getTimeStamp();
                }, 1000);
            });
        },

        getTimeStamp() {
            this.videoCurrentTime = this.$refs.youtubeRef.player.getCurrentTime();
        },

        editVideo() {
            this.video.isEditing = true;
            eventbus.$emit('open:widget', {
                name: 'video',
                videoId: this.video.id,
            });
        },

        copyLink() {
            var id = this.montageId && this.montageId.id ? this.montageId.id : this.montageId;
            copyText(`https://fighters-edge.com/montage/${id}`).then(() => {
                alert('montage copied');
            });
        },

        favoriteVideo() {
            eventbus.$emit('video:favorite', { contentType: 'Montage', id: this.montageId });
            this.video.isFavorited = true;
        },

        unfavoriteVideo() {
            eventbus.$emit('video:unfavorite', { contentType: 'Montage', id: this.montageId });
            this.video.isFavorited = false;
        },

        onWaypoint({ el, going, direction }) {
            var objectId = el.id;
            if (!objectId) {
                return;
            }
            const vt = this.video && this.video.videoType;
            const isYoutube = typeof vt === 'string' && vt.toLowerCase() === 'youtube';

            if (going === this.$waypointMap.GOING_OUT) {
                this.video.isPlaying = false;
                this.$emit('update:modelValue', false);
                pauseWaypointMedia({
                    videoType: this.video.videoType,
                    videoRef: this.$refs.videoRef,
                    youtubePlayer:
                        this.player ||
                        (this.$refs.youtubeRef && this.$refs.youtubeRef.player) ||
                        null,
                });
                return;
            }
            if (going === this.$waypointMap.GOING_IN && direction && !isYoutube) {
                this.video.isPlaying = true;
            }
        },

        updateCollections(collections) {
            var collectionIds = collections.map((collection) => {
                return collection.id;
            });

            var comboObject = { id: this.montageId, contentType: 'Montage' };

            this.collections.forEach((collection) => {
                var collectionHasVideo = collection.videos.some((videos) => {
                    return videos.id === this.montageId;
                });

                var collectionShouldHaveVideo = collectionIds.some((collectionId) => {
                    return collectionId === collection.id;
                });

                if (collectionShouldHaveVideo && !collectionHasVideo) {
                    collection.videos.push(comboObject);
                    this.patchCollection(collection);
                } else if (!collectionShouldHaveVideo && collectionHasVideo) {
                    collection.videos = collection.videos.splice(
                        collection.videos.indexOf(comboObject),
                        1
                    );
                    this.patchCollection(collection);
                }
            });
        },

        async patchCollection(collection) {
            var patchRequest = {
                id: collection.id,
                Videos: collection.videos,
                Name: collection.name,
            };

            await CollectionsService.updateCollection(patchRequest);
        },

        async getCollections() {
            var searchQuery = [
                {
                    queryName: 'OwnerId',
                    queryValue: this.account.id,
                },
            ];

            var queryParameter = {
                searchQuery: searchQuery,
            };

            const response = await CollectionsService.queryCollections(queryParameter);
            this.collections = response.data.collections.map((collection) => {
                return {
                    id: collection._id,
                    name: collection.Name,
                    ownerId: collection.OwnerId,
                    videos: collection.Videos.map((video) => {
                        return {
                            id: video.Id,
                            contentType: video.ContentType,
                        };
                    }),
                };
            });
        },

        assignCollection() {
            if (this.collections) {
                var collections = [];
                this.collections.forEach((collection) => {
                    var hasVideo = collection.videos.some((video) => {
                        return video.id === this.montageId;
                    });
                    if (hasVideo) {
                        collections.push(collection.id);
                    }
                });
                return collections;
            } else {
                return [];
            }
        },
    },
};
</script>

<style>
.montage-video-card .montage-card {
    margin: 60px 0;
    display: flex;
    background: #242832;
    border: 5px solid #242832;
    border-radius: 15px;
    margin-bottom: 30px;
    position: relative;
    cursor: pointer;
    width: 100%;
    box-shadow: 0px 0px 30px 0px rgb(0 0 0 / 54%);
}

.montage-video-card .montage-card .aside {
    padding: 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    max-width: 25%;
    width: 100%;
    min-width: 200px;
}

.montage-video-card .montage-card .card-label {
    position: absolute;
    width: 70px;
    border-radius: 30px;
    top: -15px;
    left: 50%;
    margin-left: -35px;
    background: #fc73c4;
    text-align: center;
    padding: 5px;
    color: #fff;
    font-size: 11px;
    font-weight: 600;
    z-index: 2;
}

.montage-video-card .montage-card video {
    width: 100%;
}

.montage-video-card .montage-card .character-name span,
.montage-video-card .montage-card .game-title span {
    padding: 3px 20px;
    color: #242832;
    font-size: 14px;
    background: #3eb489;
    border-radius: 15px;
    display: inline-block;
    position: relative;
    padding-left: 40px;
    overflow: hidden;
}

.montage-video-card .montage-card .game-title img {
    max-width: 100px;
}

.montage-video-card .montage-card .player-name {
    color: #fff;
    font-size: 20px;
    background: #131419;
    display: inline-block;
    padding: 2px 20px;
    border-radius: 15px;
    position: absolute;
    top: -15px;
    left: 10px;
}

.montage-video-card .montage-card .player-name p {
    font-weight: 400;
    font-size: 18px;
    margin: 0;
}

.montage-video-card .montage-card .character-name {
    padding-top: 0;
    font-size: 13px;
}

.montage-video-card .montage-card .character-name p {
    font-size: 14px;
    color: #242832;
    font-weight: 300;
    margin-top: 3px;
}

.montage-video-card .montage-card .character {
    padding: 5px;
}

.montage-video-card .montage-card .game {
    margin-bottom: 20px;
    text-align: right;
}

.montage-video-card .montage-card .game .img-container img,
.montage-video-card .montage-card .character .img-container img {
    width: 30px;
}

.montage-video-card .montage-card .game .img-container,
.montage-video-card .montage-card .character .img-container {
    position: absolute;
    left: 0;
    top: 0;
    background: #fff;
    border-radius: 50%;
    overflow: hidden;
    height: 30px;
    display: flex;
    align-items: center;
}

.montage-video-card .montage-card .player {
    border: 1px dashed #3eb489;
    position: relative;
    padding-top: 10px;
    margin-bottom: 40px;
}

.montage-video-card .montage-card .characters {
    display: flex;
    flex-wrap: wrap;
    padding: 5px;
}

.montage-video-card .montage-card .admin-controls {
    position: relative;
}

.montage-video-card .video-container {
    border-top-right-radius: 15px;
    border-bottom-right-radius: 0;
    border-top-left-radius: 15px;
    position: relative;
    padding-bottom: 42.25%;
    height: 0;
    overflow: hidden;
    min-width: 75%;
    flex: 1 1 75%;
}

.montage-video-card .video-container iframe,
.montage-video-card .video-container object,
.montage-video-card .video-container embed {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
}

.montage-video-card .montage-card .admin-controls {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 20px;
    bottom: 5px;
    margin-top: auto;
}

#app .montage-video-card .montage-card .admin-controls button {
    width: 35px;
    height: 50px;
    min-width: initial;
    background-color: transparent;
    box-shadow: none;
    border-radius: 50%;
}

#app .montage-video-card .montage-card .admin-controls button:hover i::before {
    opacity: 1;
}

#app .montage-video-card .montage-card .admin-controls button i::before {
    color: #3eb489;
    opacity: 0.9;
}

.montage-video-card .montage-card .admin-controls button.share-button {
    width: 50px;
    height: 50px;
    min-width: initial;
    background-color: transparent;
    box-shadow: none;
    border-radius: 50%;
}
</style>
