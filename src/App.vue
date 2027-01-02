<!-- @format -->
<template>
    <div id="app" :class="{ mobile: isMobile, 'small-mobile': isSmallMobile }">
        <div ref="mainPanel" class="main-panel">
            <modal
                v-if="isWidgetOpen"
                :options="options"
                :account="account"
                @closeModal="closeModal()"
            />
            <div class="content-container">
                <div v-if="!isLoading" class="main-content-container">
                    <top-bar :account="account" />
                    <follows :account="account" />
                    <sidebar
                        v-if="isMobile && showMobileMenu"
                        :account="account"
                        @logout="logout()"
                    />
                    <router-view :account="account" :isMobile="isMobile" />
                </div>
            </div>
        </div>
    </div>
</template>

<script>

import { eventbus } from '@/main';
import { trackMatchSaved } from '@/services/analytics-service';
import Modal from '@/components/common/modal';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '@/services/firebase';
import AccountsService from '@/services/accounts-service';
import moment from 'moment';
import TopBar from '@/components/common/top-bar';
import MoreInfoPanel from '@/components/common/more-info-panel';
import Follows from '@/components/account/follows';
import Sidebar from '@/components/common/sidebar';

function normalizeLinkedPlayerIdsFromAccount(raw) {
    if (!raw) {
        return [];
    }
    if (Array.isArray(raw.LinkedPlayerIds) && raw.LinkedPlayerIds.length) {
        return raw.LinkedPlayerIds.map(function (id) {
            if (id == null) {
                return null;
            }
            return id && id.toString ? id.toString() : String(id);
        }).filter(Boolean);
    }
    if (raw.LinkedPlayerId) {
        var s = raw.LinkedPlayerId;
        if (s && s._id) {
            s = s._id;
        }
        return [String(s)];
    }
    return [];
}

// Widgets that submit something, which the server only accepts when signed in.
const SIGN_IN_WIDGETS = ['match', 'combo', 'montage', 'video', 'note', 'collections'];

export default {
    name: 'App',

    components: {
        modal: Modal,
        'top-bar': TopBar,
        'more-info-panel': MoreInfoPanel,
        follows: Follows,
        sidebar: Sidebar,
    },

    data() {
        return {
            options: null,
            isWidgetOpen: false,
            screenWidth: 0,
            isMobile: false,
            isSmallMobile: false,
            account: null,
            isLoading: true,
            showMobileMenu: false,
            request: { FavoriteVideos: null },
            followedPlayers: [],
            followedGames: [],
            followedCharacters: [],
            collections: [],
        };
    },

    watch: {
        account() {
            eventbus.$emit('account:update', this.account);
        },
    },

    created() {
        this.getPersistantUser();
        eventbus.$on('open:widget', this.openModal);
        eventbus.$on('account:login', this.setAccount);
        eventbus.$on('video:favorite', this.addFavoriteVideo);
        eventbus.$on('player:follow', this.followPlayer);
        eventbus.$on('player:unfollow', this.unfollowPlayer);
        eventbus.$on('game:follow', this.followGame);
        eventbus.$on('game:unfollow', this.unfollowGame);
        eventbus.$on('character:follow', this.followCharacter);
        eventbus.$on('character:unfollow', this.unfollowCharacter);
        eventbus.$on('video:unfavorite', this.removeFavoriteVideo);
        eventbus.$on('account:logout', this.logout);
        eventbus.$on('account:loggedOut', this.resetAccount);
        eventbus.$on('account:loggedIn', this.getPersistantUser);
        eventbus.$on('refetch:account', this.refetchCurrentAccount);
        eventbus.$on('toggle:mobile-nav', this.toggleMobileMenu);
        window.addEventListener('resize', this.calculateScreenWidth);
    },

    beforeDestroy() {
        eventbus.$off('open:widget', this.openModal);
        eventbus.$off('account:login', this.setAccount);
        eventbus.$off('video:favorite', this.addFavoriteVideo);
        eventbus.$off('game:follow', this.followGame);
        eventbus.$off('game:unfollow', this.unfollowGame);
        eventbus.$off('player:follow', this.followPlayer);
        eventbus.$off('player:unfollow', this.unfollowPlayer);
        eventbus.$off('character:follow', this.followCharacter);
        eventbus.$off('character:unfollow', this.unfollowCharacter);
        eventbus.$off('video:unfavorite', this.removeFavoriteVideo);
        eventbus.$off('account:logout', this.logout);
        eventbus.$off('account:loggedOut', this.resetAccount);
        eventbus.$off('account:loggedIn', this.getPersistantUser);
        eventbus.$off('refetch:account', this.refetchCurrentAccount);
        eventbus.$off('toggle:mobile-nav', this.toggleMobileMenu);

        window.removeEventListener('resize', this.calculateScreenWidth);
    },

    mounted() {
        this.calculateScreenWidth();
    },

    methods: {
        resetAccount() {
            this.account = {
                id: null,
                role: 'unregistered user',
                linkedPlayerIds: [],
            };
        },

        openModal(options) {
            const signedIn = this.account && this.account.id;
            if (!signedIn && SIGN_IN_WIDGETS.includes(options.name)) {
                options = { name: 'login' };
            }
            this.options = options;
            this.isWidgetOpen = true;
        },

        closeModal() {
            const closed = this.options;
            this.isWidgetOpen = false;
            // Let whatever opened the widget know it's gone, so a card that put
            // itself into an editing state can come back out of it even when
            // the user cancels instead of saving.
            eventbus.$emit('close:widget', closed);
        },

        calculateScreenWidth() {
            this.screenWidth = this.$refs.mainPanel.clientWidth;
            if (this.screenWidth < 820) {
                this.isSmallMobile = true;
                this.isMobile = true;
            } else {
                this.isMobile = false;
                this.isSmallMobile = false;
            }
            // eventbus.$emit('screen-size:update', this.screenWidth);
        },

        async fetchAccount(user) {
            this.isLoading = true;
            if (user.emailVerified) {
                const response = await AccountsService.getAccount({ id: user.uid });
                if (response.data.account[0]) {
                    this.account = {
                        id: response.data.account[0]._id,
                        uid: user.uid,
                        displayName: response.data.account[0].DisplayName,
                        email: response.data.account[0].Email,
                        emailVerified: response.data.account[0].IsEmailVerified,
                        favoriteVideos: response.data.account[0].FavoriteVideos
                            ? response.data.account[0].FavoriteVideos.map((video) => {
                                  return {
                                      contentType: video.ContentType,
                                      id: video.Id,
                                  };
                              })
                            : [],
                        followedPlayers:
                            response.data.account[0].FollowedPlayersDetails.map((player) => {
                                return {
                                    id: player._id,
                                    name: player.Name,
                                    imageUrl: player.PlayerImg,
                                    type: 'player',
                                    addedDate: this.getAddedDate(
                                        'player',
                                        player._id,
                                        response.data.account[0]
                                    ),
                                };
                            }) || [],
                        followedCharacters:
                            response.data.account[0].FollowedCharactersDetails.map((character) => {
                                return {
                                    id: character._id,
                                    name: character.Name,
                                    imageUrl: character.AvatarUrl,
                                    type: 'character',
                                    addedDate: this.getAddedDate(
                                        'character',
                                        character._id,
                                        response.data.account[0]
                                    ),
                                };
                            }) || [],
                        followedGames:
                            response.data.account[0].FollowedGamesDetails.map((game) => {
                                return {
                                    id: game._id,
                                    name: game.Title,
                                    imageUrl: game.LogoUrl,
                                    type: 'game',
                                    addedDate: this.getAddedDate(
                                        'game',
                                        game._id,
                                        response.data.account[0]
                                    ),
                                };
                            }) || [],
                        collections:
                            response.data.account[0].Collections.map((collection) => {
                                return {
                                    id: collection._id,
                                    title: collection.Name,
                                };
                            }) || [],
                        role: response.data.account[0].AccountType,
                        linkedPlayerIds: normalizeLinkedPlayerIdsFromAccount(
                            response.data.account[0]
                        ),
                    };
                }
                eventbus.$emit('account:update', this.account);
                this.isLoading = false;
            } else {
                eventbus.$emit('error:verification');
                this.isLoading = false;
            }
        },

        getAddedDate(type, id, response) {
            var date = null;
            switch (type) {
                case 'player':
                    date = response.FollowedPlayers.filter((player) => player.PlayerId === id)[0]
                        .AddedDate;
                    return date;
                case 'game':
                    date = response.FollowedGames.filter((game) => game.GameId === id)[0].AddedDate;
                    return date;
                case 'character':
                    date = response.FollowedCharacters.filter(
                        (character) => character.CharacterId === id
                    )[0].AddedDate;
                    return date;
                default:
                    return null;
            }
        },

        getPersistantUser() {
            var globalScope = this;
            onAuthStateChanged(auth, function (user) {
                if (user) {
                    globalScope.fetchAccount(user);
                } else {
                    globalScope.isLoading = false;
                }
            });
        },

        refetchCurrentAccount() {
            const user = auth.currentUser;
            if (user) {
                this.fetchAccount(user);
            }
        },

        logout() {
            signOut(auth)
                .then(() => {
                    this.account = null;
                    eventbus.$emit('account:loggedOut', this.account);
                })
                .catch(() => {});
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
            this.$router.push('/');
        },

        getRequest() {
            this.request = {
                id: this.account.id,
                FavoriteVideos: this.account.favoriteVideos,
                Collections: this.mapCollections(),
                FollowedPlayers: this.mapPlayers(),
                FollowedGames: this.mapGames(),
                FollowedCharacters: this.mapCharacters(),
            };
        },

        addFavoriteVideo(video) {
            var targetId = null;

            if (video.contentType === 'Combo') {
                targetId = video.combo.id;
            } else {
                targetId = video.id;
            }

            trackMatchSaved({ content_type: video.contentType, video_id: targetId });

            var favoriteVideos = this.createFavoriteVideoRequest(targetId, video);
            this.account.favoriteVideos = favoriteVideos;
            this.cloneFollowed();
            this.patchAccount();
        },

        followPlayer(playerId) {
            this.cloneFollowed();
            var newFollowPlayer = { id: playerId, addedDate: moment().format() };

            if (this.followedPlayers.length == 0) {
                this.followedPlayers = [newFollowPlayer];
            } else {
                this.followedPlayers.push(newFollowPlayer);
            }

            this.patchAccount();
        },

        followCharacter(characterId) {
            this.cloneFollowed();
            var newFollowCharacter = { id: characterId, addedDate: moment().format() };

            if (this.followedCharacters.length == 0) {
                this.followedCharacters = [newFollowCharacter];
            } else {
                this.followedCharacters.push(newFollowCharacter);
            }

            this.patchAccount();
        },

        followGame(gameId) {
            this.cloneFollowed();
            var newFollowedGame = { id: gameId, addedDate: moment().format() };

            if (this.followedGames.length == 0) {
                this.followedGames = [newFollowedGame];
            } else {
                this.followedGames.push(newFollowedGame);
            }

            this.patchAccount();
        },

        createFavoriteVideoRequest(targetId, video) {
            if (this.account.favoriteVideos.length == 0) {
                return [
                    {
                        ContentType: video.contentType,
                        Id: targetId,
                    },
                ];
            } else {
                var favoriteVideos = this.account.favoriteVideos.map((video) => {
                    return {
                        ContentType: video.contentType,
                        Id: video.id,
                    };
                });

                favoriteVideos.push({
                    ContentType: video.contentType,
                    Id: targetId,
                });

                return favoriteVideos;
            }
        },

        removeFavoriteVideo(video) {
            var targetId = null;

            if (video.contentType === 'Combo') {
                targetId = video.combo.id;
            } else {
                targetId = video.id;
            }

            for (var i = 0; i < this.account.favoriteVideos.length; i++) {
                if (this.account.favoriteVideos[i].Id === targetId) {
                    this.account.favoriteVideos.splice(i, -1);
                }
            }

            this.patchAccount();
        },

        unfollowPlayer(playerId) {
            this.cloneFollowed();

            for (var i = 0; i < this.followedPlayers.length; i++) {
                if (this.followedPlayers[i].id === playerId) {
                    this.followedPlayers.splice(i, 1);
                }
            }

            this.patchAccount();
        },

        unfollowCharacter(characterid) {
            this.cloneFollowed();

            for (var i = 0; i < this.followedCharacters.length; i++) {
                if (this.followedCharacters[i].id === characterid) {
                    this.followedCharacters.splice(i, 1);
                }
            }

            this.patchAccount();
        },

        unfollowGame(game) {
            this.cloneFollowed();
            for (var i = 0; i < this.followedGames.length; i++) {
                if (this.followedGames[i].id === game.id) {
                    this.followedGames.splice(i, 1);
                }
            }

            this.patchAccount();
        },

        mapPlayers() {
            return this.followedPlayers.map((player) => {
                return {
                    PlayerId: player.id,
                    AddedDate: player.addedDate,
                };
            });
        },

        mapCharacters() {
            return this.followedCharacters.map((character) => {
                return {
                    CharacterId: character.id,
                    AddedDate: character.addedDate,
                };
            });
        },

        mapGames() {
            return this.followedGames.map((game) => {
                return {
                    GameId: game.id,
                    AddedDate: game.addedDate,
                };
            });
        },

        mapCollections() {
            return this.collections.map((collection) => {
                return collection.id;
            });
        },

        async patchAccount() {
            this.getRequest();
            await AccountsService.patchAccount(this.request);
            this.fetchAccount(this.account);
        },

        cloneFollowed() {
            this.followedPlayers = this.account.followedPlayers;
            this.followedCharacters = this.account.followedCharacters;
            this.followedGames = this.account.followedGames;
            this.collections = this.account.collections;
        },

        setAccount(account) {
            this.account = account;
        },

        toggleMobileMenu() {
            this.showMobileMenu = !this.showMobileMenu;
        },
    },
};
</script>
<style src="vue-multiselect/dist/vue-multiselect.min.css"></style>
<style>
#app {
    --app-top-bar-height: 84px;
    /* Fixed strip under the top bar (follows avatars + optional guest line). Tuned in follows.vue */
    --app-follows-bar-height: 72px;
    font-family: 'Roboto';
    min-height: 100vh;
    background: #242832;
    overflow: hidden;
    align-items: center;
    justify-content: center;
}

#app.mobile {
    --app-top-bar-height: 70px;
}

#app.mobile.small-mobile {
    --app-top-bar-height: 60px;
}

h2 {
    color: #fff;
    font-size: 40px;
    font-family: 'Roboto';
    margin-bottom: 24px;
}

button {
    padding: 12px 24px;
    border-radius: 24px;
    background: #191b24;
    color: #fff;
}

p {
    line-height: 1.5em;
}

.content-container {
    position: relative;
    z-index: 1;
}

.container {
    max-width: initial;
    width: initial;
    padding: initial;
}

.v-input--selection-controls .v-input__slot > .v-label,
.v-input--selection-controls .v-radio > .v-label {
    color: #fff;
}

.vue-tooltip-theme {
    color: #fff;
    background: #4447e2;
    padding: 4px 16px;
    border-radius: 24px;
    font-family: 'Roboto';
    z-index: 9999;
    box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
}

.main-content-container {
    position: relative;
}
</style>
