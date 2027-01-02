<!-- @format -->
<template>
    <div></div>
</template>

<script>
import { markRaw } from 'vue';
import { loadYoutubeApi } from '@/utils/youtube-api';

export default {
    name: 'YoutubePlayer',

    props: {
        videoId: {
            type: String,
            default: undefined,
        },
        playerWidth: {
            type: [String, Number],
            default: 640,
        },
        playerHeight: {
            type: [String, Number],
            default: 360,
        },
        playerVars: {
            type: Object,
            default: () => ({ autoplay: 0 }),
        },
        mute: {
            type: Boolean,
            default: false,
        },
    },

    emits: ['ready', 'playing', 'paused', 'ended', 'buffering', 'cued', 'error'],

    data() {
        return {
            // Parents call YouTube's own methods on this through a ref.
            player: {},
            isReady: false,
        };
    },

    watch: {
        videoId: 'changeVideo',
        mute: 'applyMute',
        playerWidth: 'resize',
        playerHeight: 'resize',
    },

    mounted() {
        this.createPlayer();
    },

    beforeUnmount() {
        this.isGone = true;
        if (this.player.destroy) this.player.destroy();
    },

    methods: {
        async createPlayer() {
            let YT;
            try {
                YT = await loadYoutubeApi();
            } catch (error) {
                this.$emit('error', error);
                return;
            }
            if (this.isGone) return;

            // YouTube swaps this element for its iframe, so Vue must not own it.
            const target = document.createElement('div');
            this.$el.appendChild(target);

            const stateEvents = {
                [YT.PlayerState.ENDED]: 'ended',
                [YT.PlayerState.PLAYING]: 'playing',
                [YT.PlayerState.PAUSED]: 'paused',
                [YT.PlayerState.BUFFERING]: 'buffering',
                [YT.PlayerState.CUED]: 'cued',
            };
            const startVideoId = this.videoId;

            this.player = markRaw(
                new YT.Player(target, {
                    width: this.playerWidth,
                    height: this.playerHeight,
                    videoId: startVideoId,
                    playerVars: this.playerVars,
                    events: {
                        onReady: (event) => {
                            if (this.isGone) return;
                            this.isReady = true;
                            this.applyMute();
                            this.resize();
                            if (this.videoId !== startVideoId) this.changeVideo();
                            this.$emit('ready', event);
                        },
                        onStateChange: (event) => {
                            const name = stateEvents[event.data];
                            if (name) this.$emit(name, event);
                        },
                        onError: (event) => this.$emit('error', event),
                    },
                })
            );
        },

        // YouTube's methods only work once the player is ready; until then the
        // latest values wait and are applied by onReady.
        changeVideo() {
            if (!this.isReady || !this.videoId) return;
            if (this.playerVars.autoplay) {
                this.player.loadVideoById(this.videoId);
            } else {
                this.player.cueVideoById(this.videoId);
            }
        },

        applyMute() {
            if (!this.isReady) return;
            if (this.mute) {
                this.player.mute();
            } else {
                this.player.unMute();
            }
        },

        resize() {
            if (this.isReady) this.player.setSize(this.playerWidth, this.playerHeight);
        },
    },
};
</script>
