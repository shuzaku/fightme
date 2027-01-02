<!-- @format -->
<template>
    <div ref="videoList">
        <div v-if="isLoading"></div>
        <div v-else class="admin-match-card card">
            <div
                :id="videoId"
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
                    :player-vars="{
                        rel: 0,
                        autoplay: 0,
                        start: comboData ? comboData.startTime : video.match.startTime,
                        end: comboData ? comboData.endTime : video.match.endTime,
                    }"
                    :mute="true"
                    :playsinline="1"
                    @ready="ready"
                />
            </div>
            <div class="card-label">{{ video.contentType }}</div>
            <div class="aside">
                <!-- Combo Video Display -->
                <div v-if="comboData" class="combo-info">
                    <div class="game">
                        <div class="game-title" @click="queryGame()">
                            <p>
                                <span>
                                    <div class="img-container">
                                        <img :src="video.game.logoUrl" />
                                    </div>
                                    {{ video.game.title }}</span
                                >
                            </p>
                        </div>
                    </div>

                    <div class="character-name" @click="queryCharacter(comboData.character)">
                        <p>
                            <span>
                                <div class="img-container">
                                    <img :src="comboData.character.avatarUrl" />
                                </div>
                                {{ comboData.character.name }}</span
                            >
                        </p>
                    </div>
                    <div class="combo-stats">
                        <p v-if="comboData.hits">{{ comboData.hits }} Hits</p>
                        <p v-if="comboData.damage">{{ comboData.damage }} Damage</p>
                    </div>
                    <div class="combo-input">
                        <p class="inputs">{{ comboData.inputs }}</p>
                    </div>
                </div>

                <!-- Match Video Display -->
                <div v-else class="info">
                    <div class="game">
                        <div class="game-title" @click="queryGame()">
                            <p>
                                <span>
                                    <div class="img-container">
                                        <img :src="video.game.logoUrl" />
                                    </div>
                                    {{ video.game.title }}</span
                                >
                            </p>
                        </div>
                    </div>
                    <div class="players">
                        <div class="team1">
                            <div
                                v-for="team1Player in video.match.team1Players"
                                :key="team1Player.id"
                                class="player"
                            >
                                <div
                                    class="heavy-weight player-name"
                                    @click="queryPlayer(team1Player)"
                                >
                                    <p>{{ team1Player.name }}</p>
                                </div>
                                <div class="characters">
                                    <div
                                        v-for="(character, index) in team1Player.characters"
                                        :key="index"
                                        class="character"
                                    >
                                        <div
                                            class="character-name"
                                            @click="queryCharacter(character)"
                                        >
                                            <p>
                                                <span>
                                                    <div class="img-container">
                                                        <img :src="character.imageUrl" />
                                                    </div>
                                                    {{ character.name }}</span
                                                >
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="team2">
                            <div
                                v-for="team2Player in video.match.team2Players"
                                :key="team2Player.id"
                                class="player"
                            >
                                <div
                                    class="heavy-weight player-name"
                                    @click="queryPlayer(team2Player)"
                                >
                                    <p>{{ team2Player.name }}</p>
                                </div>
                                <div class="characters">
                                    <div
                                        v-for="(character, index) in team2Player.characters"
                                        :key="index"
                                        class="character"
                                    >
                                        <div
                                            class="character-name"
                                            @click="queryCharacter(character)"
                                        >
                                            <p>
                                                <span>
                                                    <div class="img-container">
                                                        <img :src="character.imageUrl" />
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
                    <v-btn
                        v-if="!isFavorited"
                        class="favorite-button"
                        @click="favoriteVideo()"
                    >
                        <v-icon> mdi-heart-outline </v-icon>
                    </v-btn>
                    <v-btn v-else class="unfavorite-button" @click="unfavoriteVideo()">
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
import CollectionSearch from '@/components/collection/collection-search';
import CollectionsService from '@/services/collections-service';
import { eventbus } from '@/main';
import { pauseWaypointMedia } from '@/utils/pause-waypoint-media';
import { gameHrefFromLike, characterPagePath, playerPagePath } from '@/utils/game-character-routes';

export default {
    name: 'AdminVideoCard',
    components: {
        'collection-search': CollectionSearch,
    },
    inheritAttrs: false,

    props: {
        video: {
            type: Object,
            required: true,
        },
        rawVideoData: {
            type: Object,
            required: true,
        },
        videoId: {
            type: String,
            required: true,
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
            isLoading: false,
            intersectionOptions: {
                root: null,
                rootMargin: '0px 0px 0px 0px',
                threshold: 1,
            },
            player: null,
            collections: null,
            showCollections: false,
            isFavorited: !!this.video.isFavorited,
        };
    },

    computed: {
        isAdmin() {
            return this.account ? this.account.role === 'admin' : null;
        },

        comboData() {
            var combo = this.rawVideoData.Combos && this.rawVideoData.Combos[0];
            if (this.rawVideoData.ContentType === 'Combo' && combo) {
                return {
                    id: combo._id,
                    character: {
                        id: combo.CharacterId[0]._id,
                        name: combo.CharacterId[0].Name,
                        avatarUrl: combo.CharacterId[0].AvatarUrl,
                        imageUrl: combo.CharacterId[0].ImageUrl,
                        slug: combo.CharacterId[0].Slug || null,
                    },
                    damage: combo.Damage,
                    hits: combo.Hits,
                    inputs: combo.Inputs,
                    startTime: combo.StartTime ? this.convertTime(combo.StartTime) : null,
                    endTime: combo.EndTime ? this.convertTime(combo.EndTime) : null,
                };
            }
            return null;
        },
    },

    watch: {
        // The parent's v-model holds whether this video is playing.
        modelValue() {
            if (this.video.videoType === 'uploaded') {
                if (this.modelValue === true) {
                    this.$refs.videoRef.play();
                } else {
                    this.$refs.videoRef.pause();
                }
            } else if (this.video.videoType === 'youtube' && this.player) {
                if (this.modelValue === true) {
                    this.player.playVideo();
                } else {
                    this.player.pauseVideo();
                }
            }

            if (this.modelValue === true && this.video.match.startTime) {
                this.setTimer();
            }
        },
    },

    created() {
        if (this.account && this.account.id) {
            this.getCollections();
        }
        this.playVideo();
    },

    methods: {
        seekToTimestamp(seconds) {
            this.$refs.youtubeRef.player.seekTo(seconds);
        },

        convertTime(time) {
            var a = time.split(':');
            var n = a.length;
            var minutesToSeconds = null;
            var hoursToSeconds = null;
            var seconds = 0;
            if (n === 3) {
                hoursToSeconds = parseInt(a[0]) * 3600;
                minutesToSeconds = parseInt(a[1]) * 60;
                seconds = hoursToSeconds + minutesToSeconds + parseInt(a[2]);
            } else if (n === 2) {
                minutesToSeconds = parseInt(a[0]) * 60;
                seconds = minutesToSeconds + parseInt(a[1]);
            } else {
                return parseInt(a[0]);
            }
            seconds === 0 ? seconds++ : seconds;
            return seconds;
        },

        playVideo() {
            if (this.video.videoType === 'uploaded') {
                if (this.modelValue) {
                    this.$refs.videoRef.play();
                }
            } else if (this.video.videoType === 'youtube') {
                if (this.modelValue) {
                    // this.player.playVideo();
                }
            }
        },

        ready(event) {
            this.player = event.target;
            if (this.modelValue) {
                this.player.playVideo();
                if (this.video.startTime) {
                    this.setTimer();
                }
            }
        },

        deleteVideo() {
            if (!window.confirm('Delete this video? This cannot be undone.')) return;
            this.$emit('video:delete', this.video);
        },

        queryPlayer(player) {
            var path = playerPagePath(player);
            if (path) { this.$router.push(path); }
        },

        gameLikeForNav() {
            var g = this.video && this.video.game;
            if (!g) {
                return null;
            }
            var abbr = null;
            if (this.rawVideoData && this.rawVideoData.Game && this.rawVideoData.Game[0]) {
                abbr = this.rawVideoData.Game[0].Abbreviation || null;
            }
            return {
                title: g.title,
                logoUrl: g.logoUrl,
                id: g.id,
                abbreviation: abbr,
            };
        },

        queryGame() {
            var path = gameHrefFromLike(this.gameLikeForNav());
            if (path) {
                this.$router.push(path);
            }
        },

        queryCharacter(characterOrId) {
            var ch =
                typeof characterOrId === 'object' && characterOrId != null
                    ? characterOrId
                    : { id: characterOrId };
            var path = characterPagePath(this.gameLikeForNav(), ch);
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
            eventbus.$emit('open:widget', {
                name: 'match',
                videoId: this.video.id,
                pendingVideo: this.rawVideoData,
            });
        },

        copyLink() {
            copyText(`https://fighters-edge.com/match/${this.video.id}`).then(() => {
                alert('match copied');
            });
        },

        favoriteVideo() {
            eventbus.$emit('video:favorite', { contentType: this.video.contentType, id: this.video.id });
            this.isFavorited = true;
        },

        unfavoriteVideo() {
            eventbus.$emit('video:unfavorite', { contentType: this.video.contentType, id: this.video.id });
            this.isFavorited = false;
        },

        onWaypoint({ el, going, direction }) {
            var objectId = el.id;
            if (!objectId) {
                return;
            }
            const vt = this.video && this.video.videoType;
            const isYoutube = typeof vt === 'string' && vt.toLowerCase() === 'youtube';

            if (going === this.$waypointMap.GOING_OUT) {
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
                this.$emit('update:modelValue', true);
            }
        },

        updateCollections(collections) {
            var collectionIds = collections.map((collection) => {
                return collection.id;
            });

            var matchObject = { id: this.videoId, contentType: 'Match' };

            this.collections.forEach((collection) => {
                var collectionHasVideo = collection.videos.some((videos) => {
                    return videos.id === this.videoId;
                });

                var collectionShouldHaveVideo = collectionIds.some((collectionId) => {
                    return collectionId === collection.id;
                });

                if (collectionShouldHaveVideo && !collectionHasVideo) {
                    collection.videos.push(matchObject);
                    this.patchCollection(collection);
                } else if (!collectionShouldHaveVideo && collectionHasVideo) {
                    collection.videos = collection.videos.splice(
                        collection.videos.indexOf(matchObject),
                        1
                    );
                    this.patchCollection(collection);
                }
            });
            this.showCollections = false;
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
                        return video.id === this.videoId;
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
.admin-match-card {
    margin: 60px 0;
    display: flex;
    /* background-image: linear-gradient(#515b89, #171b33); */
    background: #242832;
    border: 5px solid #242832;
    border-radius: 15px;
    margin-bottom: 30px;
    position: relative;
    cursor: pointer;
    width: 100%;
    box-shadow: 0px 0px 30px 0px rgb(0 0 0 / 54%);
}

.admin-match-card .aside {
    padding: 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    max-width: 25%;
    width: 100%;
}

.admin-match-card .versus {
    font-size: 25px;
    color: #3eb489;
    text-transform: uppercase;
}

.admin-match-card .card-label {
    position: absolute;
    width: 70px;
    border-radius: 30px;
    top: -15px;
    left: 50%;
    margin-left: -35px;
    background: #db8c10;
    text-align: center;
    padding: 5px;
    color: #fff;
    font-size: 11px;
    font-weight: 600;
}

.admin-match-card .card-label {
    background: #3c73a8;
}

.admin-match-card video {
    width: 100%;
}

.admin-match-card .character-name span,
.admin-match-card .game-title span {
    padding: 3px 20px;
    color: #242832;
    font-size: 20px;
    background: #3eb489;
    font-size: 14px;
    border-radius: 15px;
    display: inline-block;
    position: relative;
    padding-left: 40px;
    overflow: hidden;
}

.admin-match-card .team2 .character-name span {
    color: #fff;
    background: #4447e2;
}

.admin-match-card .player-name {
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

.admin-match-card .player-name p {
    font-weight: 400;
    font-size: 18px;
}

.admin-match-card .character-name {
    padding-top: 0px;
    font-size: 13px;
}

.admin-match-card .character-name p {
    font-size: 14px;
    color: #242832;
    font-weight: 300;
    margin-top: 3px;
}

.admin-match-card .character {
    padding: 5px;
}

.admin-match-card .game {
    margin-bottom: 20px;
    text-align: right;
}

.admin-match-card .game .img-container img,
.admin-match-card .character .img-container img,
.admin-match-card .character-name .img-container img {
    width: 30px;
}

.admin-match-card .game .img-container,
.admin-match-card .character .img-container,
.admin-match-card .character-name .img-container {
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

.admin-match-card .video-ghost {
    height: 313px;
    width: 556px;
}

.admin-match-card .inputs {
    border-radius: 3px;
    padding: 10px;
    background: rgba(255, 255, 255, 0.2);
    border: 1px solid #4a5689;
}

/* Combo-specific styles */
.admin-match-card .combo-info {
    display: flex;
    flex-direction: column;
    height: 100%;
}

.admin-match-card .combo-stats {
    margin: 10px 0;
}

.admin-match-card .combo-stats p {
    color: #fff;
    font-size: 14px;
    margin: 5px 0;
    background: rgba(255, 255, 255, 0.1);
    padding: 5px 10px;
    border-radius: 5px;
}

.admin-match-card .combo-input {
    margin-top: 10px;
}

.admin-match-card .combo-input .inputs {
    color: #fff;
    font-family: monospace;
    font-size: 12px;
    word-break: break-all;
    background: rgba(0, 0, 0, 0.3);
    border: 1px solid #3eb489;
}

.admin-match-card.card .edit-btn-container {
    padding: 10px;
}

.admin-match-card.card .edit-btn-container button {
    padding: 20px 10px;
    background-color: #4447e2 !important;
    border-radius: 50%;
    min-width: 0px;
    color: #fff;
}

.admin-match-card .video-container {
    border-top-right-radius: 15px;
    border-top-left-radius: 15px;
    position: relative;
    padding-bottom: 42.25%;
    height: 0;
    overflow: hidden;
    min-width: 75%;
}

.video-container iframe,
.video-container object,
.video-container embed {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
}

.admin-match-card .character-2 {
    top: 40px;
}

.admin-match-card .character-3 {
    top: 120px;
}

.admin-match-card .admin-controls {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding: 0 20px;
}

#app .admin-match-card .admin-controls button {
    width: 35px;
    height: 50px;
    min-width: initial;
    background-color: transparent;
    box-shadow: none;
    border-radius: 50%;
}

#app .admin-match-card .admin-controls button:hover i::before {
    opacity: 1;
}

#app .admin-match-card .admin-controls button i::before {
    color: #3eb489;
    opacity: 0.9;
}

.admin-match-card .admin-controls button.share-button {
    width: 50px;
    height: 50px;
    min-width: initial;
    background-color: transparent;
    box-shadow: none;
    border-radius: 50%;
}

.admin-match-card .player {
    border: 1px dashed #3eb489;
    position: relative;
    padding-top: 10px;
    margin-bottom: 40px;
}

.admin-match-card .team2 .player {
    border: 1px dashed #4447e2;
}

.admin-match-card .characters {
    display: flex;
    flex-wrap: wrap;
    padding: 5px;
}

#app.mobile.small-mobile .admin-match-card {
    flex-direction: column;
}

#app.mobile.small-mobile .admin-match-card .players {
    display: flex;
    width: 100%;
    flex-direction: column;
}

#app.mobile.small-mobile .admin-match-card .players .player {
    margin-bottom: 0;
    max-width: 100%;
    width: 100%;
    margin-bottom: 20px;
}

#app.mobile.small-mobile .admin-match-card .player-name {
    top: -9px;
}

#app.mobile.small-mobile .admin-match-card .characters {
    padding: 0 5px;
}

#app.mobile.small-mobile .admin-match-card .character-name span {
    padding: 3px 20px 3px 40px;
}

#app.mobile.small-mobile .admin-match-card .game {
    margin-bottom: 0px;
}

#app.mobile.small-mobile .admin-match-card .admin-controls button {
    height: 10px;
}

#app.mobile.small-mobile .admin-match-card .player-name p {
    font-size: 12px;
}

#app.mobile.small-mobile .admin-match-card .video-container {
    padding-bottom: 56.25%;
}

#app.mobile.small-mobile .admin-match-card .aside {
    max-width: 100%;
}
</style>
