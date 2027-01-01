<!-- @format -->
<template>
    <div class="tournament-detail">
        <loading v-if="isLoading"></loading>

        <div v-else-if="notFound" class="detail-not-found">
            <p>We could not find that tournament.</p>
            <router-link :to="browseBackTo" class="back-link">Browse tournaments</router-link>
        </div>

        <div v-else class="detail-content">
            <div class="detail-header">
                <img v-if="tournament.image" :src="tournament.image" class="header-logo" :alt="tournament.name" />
                <div class="header-text">
                    <router-link :to="browseBackTo" class="back-link">
                        <i class="fas fa-arrow-left"></i> Tournaments
                    </router-link>
                    <h1>{{ tournament.name }}</h1>
                    <div class="header-meta">
                        <span v-if="tournament.eventDateLabel" class="meta-item">
                            <i class="fas fa-calendar"></i>{{ tournament.eventDateLabel }}
                        </span>
                        <span v-if="tournament.location" class="meta-item">
                            <i class="fas fa-map-marker-alt"></i>{{ tournament.location }}
                        </span>
                        <span v-if="tournament.entrantCount" class="meta-item">
                            <i class="fas fa-users"></i>{{ tournament.entrantCount | commaDelimited }} entrants
                        </span>
                        <span v-if="tournament.tier" class="meta-item">
                            <i class="fas fa-medal"></i>Tier {{ tournament.tier }}
                        </span>
                    </div>
                    <div v-if="tournament.gameNames" class="header-games">{{ tournament.gameNames }}</div>
                    <div class="header-links">
                        <a v-if="tournament.bracketUrl" :href="tournament.bracketUrl" target="_blank" rel="noopener" class="ext-link">
                            <i class="fas fa-sitemap"></i> {{ bracketLinkLabel }}
                        </a>
                        <a v-if="tournament.liquipediaUrl" :href="tournament.liquipediaUrl" target="_blank" rel="noopener" class="ext-link">
                            <i class="fas fa-external-link-alt"></i> Liquipedia
                        </a>
                        <button v-if="isAdmin" class="ext-link admin-edit-link" @click="openEditModal()">
                            <i class="fas fa-pencil-alt"></i> Edit tournament
                        </button>
                    </div>
                </div>
            </div>

            <div class="detail-tabs" role="tablist" aria-label="Tournament sections">
                <button
                    v-for="tab in tabs"
                    :id="`tournament-tab-${tab.id}`"
                    :key="tab.id"
                    type="button"
                    role="tab"
                    :class="['detail-tab', { active: activeTab === tab.id }]"
                    :aria-selected="activeTab === tab.id ? 'true' : 'false'"
                    aria-controls="tournament-tab-panel"
                    @click="selectTab(tab.id)"
                >
                    {{ tab.label }}
                </button>
            </div>

            <div
                id="tournament-tab-panel"
                role="tabpanel"
                :aria-labelledby="`tournament-tab-${activeTab}`"
            >
            <template v-if="activeTab === 'results'">
            <!-- Top players -->
            <div v-if="topStandings.length" class="section">
                <h2>Top Players</h2>
                <div class="standings-list">
                    <div v-for="s in topStandings" :key="s.id" class="standing-row">
                        <div class="placement">{{ placementLabel(s.placement) }}</div>
                        <router-link v-if="s.playerLink" :to="s.playerLink" class="standing-name standing-name--link">
                            {{ s.name }}
                        </router-link>
                        <div v-else class="standing-name">{{ s.name }}</div>
                        <div v-if="s.prizeAmount" class="standing-prize">${{ s.prizeAmount | commaDelimited }}</div>
                    </div>
                </div>
            </div>
            <div v-else-if="!isLoading" class="section empty-note">
                No standings recorded for this tournament yet.
            </div>

            <!-- Bracket accordions. Rounds collapse individually — a full
                 open bracket is 1,000+ sets on some events, with Winners
                 Round 1 alone running to 264. Stages get an outer accordion
                 only when there's more than one (EWC runs two group stages
                 then a top 8); a single-bracket event would just be one
                 pointless panel wrapping everything. -->
            <div v-if="bracketStages.length" class="section">
                <div class="section-heading">
                    <h2>Bracket</h2>
                    <router-link
                        v-if="videoCount"
                        :to="{ query: { ...$route.query, tab: 'matches' } }"
                        class="ext-link"
                    >
                        <i class="fas fa-play-circle"></i>
                        {{ videoCount === 1 ? 'View match video' : `View all ${videoCount} match videos` }}
                    </router-link>
                </div>
                <div class="stages-list">
                    <div
                        v-for="stage in bracketStages"
                        :key="stage.name"
                        :class="[
                            'stage-group',
                            { open: isStageOpen(stage.name), 'stage-group--bare': !showStageAccordion },
                        ]"
                    >
                        <button
                            v-if="showStageAccordion"
                            class="stage-heading"
                            :aria-expanded="isStageOpen(stage.name) ? 'true' : 'false'"
                            @click="toggleStage(stage.name)"
                        >
                            <i class="fas fa-chevron-right stage-chevron"></i>
                            <span class="stage-name">{{ stage.name }}</span>
                            <span class="stage-count">
                                {{ stage.setCount }} {{ stage.setCount === 1 ? 'set' : 'sets' }}
                            </span>
                        </button>
                        <div
                            v-show="!showStageAccordion || isStageOpen(stage.name)"
                            class="rounds-list"
                        >
                            <div
                                v-for="round in stage.rounds"
                                :key="round.roundText"
                                :class="['round-group', { open: isRoundOpen(stage.name, round) }]"
                            >
                                <button
                                    class="round-heading"
                                    :aria-expanded="isRoundOpen(stage.name, round) ? 'true' : 'false'"
                                    @click="toggleRound(stage.name, round)"
                                >
                                    <i class="fas fa-chevron-right round-chevron"></i>
                                    <span class="round-name">{{ round.roundText }}</span>
                                    <span v-if="round.videoCount" class="round-videos">
                                        <i class="fas fa-play-circle"></i>
                                        {{ round.videoCount }}
                                        {{ round.videoCount === 1 ? 'video' : 'videos' }}
                                    </span>
                                    <span class="round-count">
                                        {{ round.sets.length }}
                                        {{ round.sets.length === 1 ? 'set' : 'sets' }}
                                    </span>
                                </button>
                                <div v-show="isRoundOpen(stage.name, round)" class="sets-list">
                                    <div
                                        v-for="set in round.sets"
                                        :key="set.id"
                                        :class="['set-row', { 'set-row--videos': round.videoCount }]"
                                    >
                                        <router-link
                                            v-if="set.entrant1Link"
                                            :to="set.entrant1Link"
                                            :class="['set-entrant', 'set-entrant--link', { winner: set.winnerId && set.winnerId === set.entrant1Id }]"
                                        >
                                            {{ set.entrant1Name || 'TBD' }}
                                        </router-link>
                                        <div v-else :class="['set-entrant', { winner: set.winnerId && set.winnerId === set.entrant1Id }]">
                                            {{ set.entrant1Name || 'TBD' }}
                                        </div>
                                        <div class="set-score">
                                            {{ set.entrant1Score != null ? set.entrant1Score : '-' }}
                                            &ndash;
                                            {{ set.entrant2Score != null ? set.entrant2Score : '-' }}
                                        </div>
                                        <router-link
                                            v-if="set.entrant2Link"
                                            :to="set.entrant2Link"
                                            :class="['set-entrant', 'set-entrant--right', 'set-entrant--link', { winner: set.winnerId && set.winnerId === set.entrant2Id }]"
                                        >
                                            {{ set.entrant2Name || 'TBD' }}
                                        </router-link>
                                        <div v-else :class="['set-entrant', 'set-entrant--right', { winner: set.winnerId && set.winnerId === set.entrant2Id }]">
                                            {{ set.entrant2Name || 'TBD' }}
                                        </div>
                                        <router-link
                                            v-if="set.videoLink"
                                            :to="set.videoLink"
                                            class="set-watch"
                                            :aria-label="`Watch ${set.entrant1Name} vs ${set.entrant2Name}`"
                                        >
                                            <i class="fas fa-play"></i><span class="set-watch-label">Watch</span>
                                        </router-link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div v-else-if="!isLoading" class="section empty-note">
                No bracket data recorded for this tournament yet.
            </div>

            </template>

            <!-- Video clips (tournament-matches). Keyed so moving between
                 tournaments starts a fresh list. -->
            <tournament-clips
                v-else
                :key="tournamentId"
                :tournamentId="tournamentId"
                :account="account"
            />
            </div>
        </div>
    </div>
</template>

<script>
import TournamentsService from '@/services/tournaments-service';
import Loading from '@/components/common/loading.vue';
import TournamentClips from '@/components/tournament/tournament-clips.vue';
import { setOgMeta, tournamentOgUrl } from '@/services/og-meta-service';
import { playerPagePath } from '@/utils/game-character-routes';
import { startggBracketUrl } from '@/utils/startgg-bracket-url';
import { getLastBrowseQuery } from '@/utils/tournaments-browse-state';
import { eventDayLabel, isPastEventDay } from '@/utils/event-date';
import { eventbus } from '@/main';

// Liquipedia names a multi-stage event's phases in ordinal words ("First
// Phase", "Second Phase", "Third Phase"), and those arrive in whatever order
// the sets happened to come back in — First Phase is rarely first. Recognise
// the ordinal and sort on it; anything unrecognised (start.gg's "Pools",
// "Top 8", or the plain "Bracket" a single-bracket event gets) keeps the order
// the API gave it, after the recognised ones.
// A round this size or smaller starts expanded. Sized to clear a top 8's
// worth of sets while keeping the early rounds — Winners Round 1 runs to 264
// sets on a large open — folded away.
const AUTO_OPEN_SET_LIMIT = 8;

const ORDINAL_WORDS = [
    'first', 'second', 'third', 'fourth', 'fifth',
    'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
];

function stageOrder(name, fallbackIndex) {
    const first = String(name || '').trim().split(/\s+/)[0].toLowerCase();
    const ordinal = ORDINAL_WORDS.indexOf(first);
    if (ordinal !== -1) return ordinal;
    return ORDINAL_WORDS.length + fallbackIndex;
}

// Liquipedia labels rounds R<round>M<match> ("R2M4"), with an Rx form for the
// one-off slots — RxMBR is the grand-final bracket reset, RxMTP the third-place
// match. Those arrive in no order at all, because the API sorts sets by a
// CompletedAt that Liquipedia parsing never fills in.
const LIQUIPEDIA_ROUND = /^R(\d+|x)M(\d+|[A-Za-z]+)$/;

function roundSortKey(roundText) {
    const match = LIQUIPEDIA_ROUND.exec(String(roundText || '').trim());
    if (!match) return [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER];
    const round = match[1] === 'x' ? Number.MAX_SAFE_INTEGER : Number(match[1]);
    const slot = /^\d+$/.test(match[2]) ? Number(match[2]) : Number.MAX_SAFE_INTEGER;
    return [round, slot];
}

// Only reorder when every label in the stage is one of those codes. start.gg
// names its rounds in words ("Winners Round 1", "Losers Quarter-Final",
// "Grand Final") and does set CompletedAt, so the API hands those back in true
// bracket order — sorting them would fall through to alphabetical and float
// Grand Final to the top, above Winners Round 1.
function sortRounds(rounds) {
    const sortable = rounds.every((r) => LIQUIPEDIA_ROUND.test(String(r.roundText || '').trim()));
    if (!sortable) return rounds;

    return rounds.slice().sort((a, b) => {
        const ka = roundSortKey(a.roundText);
        const kb = roundSortKey(b.roundText);
        if (ka[0] !== kb[0]) return ka[0] - kb[0];
        if (ka[1] !== kb[1]) return ka[1] - kb[1];
        return String(a.roundText).localeCompare(String(b.roundText));
    });
}

const TABS = [
    { id: 'results', label: 'Results' },
    { id: 'matches', label: 'Matches' },
];

export default {
    name: 'TournamentDetail',

    components: {
        loading: Loading,
        'tournament-clips': TournamentClips,
    },

    props: {
        // Supplied by the router-view in App.vue; needed for the admin check.
        account: {
            type: Object,
            default: null,
        },
    },

    filters: {
        commaDelimited(value) {
            if (value == null) return '';
            return Number(value).toLocaleString();
        },
    },

    data() {
        return {
            tabs: TABS,
            isLoading: true,
            notFound: false,
            tournament: {},
            topStandings: [],
            rounds: [],
            // All of the tournament's match videos, including any that could
            // not be tied to one set.
            videoCount: 0,
            // Stage names the user has explicitly toggled, name -> bool. Stages
            // absent from this map fall back to `defaultOpenStage`, so the
            // sensible default survives until the user overrides it.
            stageOverrides: {},
            // Same idea for rounds, keyed "stage|round" — roundText repeats
            // across stages (every phase of EWC has an R1M1), so the stage has
            // to be part of the key or toggling one would toggle its namesakes.
            roundOverrides: {},
        };
    },

    computed: {
        tournamentId() {
            return this.$route.params.id;
        },

        // Kept in the URL so a tab can be linked to and survives going back.
        // With no ?tab, open on Results — unless there are none, which is the
        // case for weeklies that only have video clips.
        activeTab() {
            const requested = this.$route.query.tab;
            if (TABS.some((tab) => tab.id === requested)) return requested;
            return this.topStandings.length || this.rounds.length ? 'results' : 'matches';
        },

        // The flat `rounds` list carries a phaseName per round, but the API
        // groups sets only by (phase, round) and orders them by CompletedAt —
        // which Liquipedia-parsed sets don't have, so stages come back
        // interleaved. Regroup by stage and impose an order on both levels.
        bracketStages() {
            const byName = new Map();
            this.rounds.forEach((round) => {
                const name = round.phaseName || 'Bracket';
                if (!byName.has(name)) byName.set(name, []);
                byName.get(name).push(round);
            });

            const names = Array.from(byName.keys());
            return names
                .map((name, index) => {
                    const rounds = sortRounds(byName.get(name));
                    return {
                        name,
                        rounds,
                        setCount: rounds.reduce((sum, r) => sum + r.sets.length, 0),
                        order: stageOrder(name, index),
                    };
                })
                .sort((a, b) => a.order - b.order);
        },

        // Collapsing everything by default would hide the whole bracket, so a
        // single-stage tournament opens outright. Multi-stage events open the
        // final stage — the top 8 is what people come for; the group stages
        // that feed it are reference.
        defaultOpenStage() {
            const stages = this.bracketStages;
            if (!stages.length) return null;
            return stages[stages.length - 1].name;
        },

        // With one stage the outer accordion adds a layer of chrome around
        // the entire bracket and nothing else — the round accordions inside
        // are doing the real work.
        showStageAccordion() {
            return this.bracketStages.length > 1;
        },

        // BracketUrl is free text on manually-entered tournaments — often a
        // Liquipedia or Challonge page rather than start.gg — so name the host
        // the link actually points at instead of always claiming start.gg.
        bracketLinkLabel() {
            const url = this.tournament && this.tournament.bracketUrl;
            if (!url) return 'View bracket';
            const host = String(url).toLowerCase();
            if (host.includes('start.gg') || host.includes('smash.gg')) {
                return 'View bracket on start.gg';
            }
            if (host.includes('liquipedia.net')) return 'View bracket on Liquipedia';
            if (host.includes('challonge.com')) return 'View bracket on Challonge';
            return 'View bracket';
        },

        isAdmin() {
            return this.account && String(this.account.role || '').toLowerCase() === 'admin';
        },

        // Return to the browse page with whatever filters were last applied,
        // so the back link doesn't dump the user into an unfiltered list.
        browseBackTo() {
            return { path: '/tournaments', query: getLastBrowseQuery() };
        },
    },

    watch: {
        tournamentId() {
            this.fetchResults();
        },
    },

    mounted() {
        this.fetchResults();
        eventbus.$on('tournament:updated', this.onTournamentUpdated);
    },

    beforeDestroy() {
        eventbus.$off('tournament:updated', this.onTournamentUpdated);
    },

    methods: {
        selectTab(id) {
            if (id === this.activeTab) return;
            this.$router.replace({ query: { ...this.$route.query, tab: id } });
        },

        isStageOpen(name) {
            if (Object.prototype.hasOwnProperty.call(this.stageOverrides, name)) {
                return this.stageOverrides[name];
            }
            return name === this.defaultOpenStage;
        },

        toggleStage(name) {
            // Vue 2 can't observe plain key additions, hence $set.
            this.$set(this.stageOverrides, name, !this.isStageOpen(name));
        },

        roundKey(stageName, round) {
            return `${stageName}|${round.roundText}`;
        },

        isRoundOpen(stageName, round) {
            const key = this.roundKey(stageName, round);
            if (Object.prototype.hasOwnProperty.call(this.roundOverrides, key)) {
                return this.roundOverrides[key];
            }
            // Default on size rather than position: the decisive rounds are
            // small (a Grand Final is one set) and worth showing, while the
            // early rounds that bury the page are large. On a small bracket
            // every round clears the bar, so nothing starts hidden.
            return round.sets.length <= AUTO_OPEN_SET_LIMIT;
        },

        toggleRound(stageName, round) {
            this.$set(
                this.roundOverrides,
                this.roundKey(stageName, round),
                !this.isRoundOpen(stageName, round)
            );
        },

        onTournamentUpdated(id) {
            if (id === this.tournamentId) this.fetchResults();
        },

        openEditModal() {
            eventbus.$emit('open:widget', {
                name: 'edit-tournament',
                tournamentId: this.tournamentId,
            });
        },

        placementLabel(placement) {
            if (placement === 1) return '1st';
            if (placement === 2) return '2nd';
            if (placement === 3) return '3rd';
            return placement ? `${placement}th` : '—';
        },

        async fetchResults() {
            this.isLoading = true;
            this.notFound = false;
            try {
                const res = await TournamentsService.getTournamentResults(this.tournamentId, 8);
                const data = res.data;
                if (!data || !data.tournament) {
                    this.notFound = true;
                    this.isLoading = false;
                    return;
                }

                this.tournament = this.hydrateTournament(data.tournament);
                this.topStandings = (data.topStandings || []).map(this.hydrateStanding);
                this.videoCount = data.videoCount || 0;
                this.rounds = (data.rounds || []).map((r) => this.hydrateRound(r, data.setVideos || {}));
                // Stage and round names don't carry across tournaments, and a
                // stale override would collapse the new event's default-open
                // stage or misapply to a same-named round.
                this.stageOverrides = {};
                this.roundOverrides = {};

                setOgMeta({
                    title: this.tournament.name,
                    description: [this.tournament.gameNames, this.tournament.location]
                        .filter(Boolean)
                        .join(' — '),
                    imageUrl: tournamentOgUrl(this.tournamentId),
                    ogType: 'website',
                });
            } catch (e) {
                console.error(e);
                if (e.response && e.response.status === 404) {
                    this.notFound = true;
                } else {
                    this.notFound = true;
                }
            }
            this.isLoading = false;
        },

        hydrateTournament(t) {
            // Manually-entered / backfilled tournaments carry the curated Games
            // array; most auto-ingested ones only reliably have the single
            // GameId until that array's been backfilled — fall back to it so
            // those still show a game/logo.
            const gamesList = (t.Games || []).filter((g) => g && typeof g === 'object');
            const gameId = t.GameId && typeof t.GameId === 'object' ? t.GameId : null;
            if (gamesList.length === 0 && gameId) {
                gamesList.push(gameId);
            }
            const gameNames = gamesList.map((g) => g.Title).filter(Boolean).join(', ');
            const gameLogo = gamesList.length ? gamesList[0].LogoUrl : null;
            return {
                id: t._id,
                name: t.Name,
                image: t.Image || t.LogoUrl || gameLogo,
                location: t.Location,
                tier: t.Tier,
                // Same reasoning as tournaments-browse.vue: IsFinished isn't set by
                // the auto-ingestion pipeline, so derive it from EventDate instead.
                isFinished: isPastEventDay(t.EventDate),
                entrantCount: t.EntrantCount,
                gameNames,
                bracketUrl: t.BracketUrl || startggBracketUrl(t.StartggSlug),
                liquipediaUrl: t.LiquipediaUrl,
                eventDateLabel: eventDayLabel(t.EventDate),
            };
        },

        hydrateStanding(s) {
            const player = s.PlayerId && typeof s.PlayerId === 'object' ? s.PlayerId : null;
            const entrant = s.EntrantId && typeof s.EntrantId === 'object' ? s.EntrantId : null;
            const name = (player && player.Name) || (entrant && entrant.RawName) || 'Unknown';
            let playerLink = null;
            if (player) {
                playerLink = playerPagePath(player) || null;
            }
            return {
                id: s._id,
                placement: s.Placement,
                prizeAmount: s.PrizeAmount,
                name,
                playerLink,
            };
        },

        // An entrant links to a player page only when the ingestion matcher
        // resolved it to a real Players record; unmatched entrants stay plain
        // text.
        entrantPlayerLink(entrant) {
            const player =
                entrant && entrant.PlayerId && typeof entrant.PlayerId === 'object'
                    ? entrant.PlayerId
                    : null;
            if (!player) return null;
            return playerPagePath(player) || null;
        },

        // setVideos maps a set's id to the match video that shows it. Those sets
        // go first: an early round can be 60+ sets with only a few on video.
        hydrateRound(r, setVideos) {
            return {
                phaseName: r.phaseName,
                roundText: r.roundText,
                videoCount: (r.sets || []).filter((set) => setVideos[set._id]).length,
                sets: (r.sets || []).map((set) => {
                    const e1 = set.Entrant1Id && typeof set.Entrant1Id === 'object' ? set.Entrant1Id : null;
                    const e2 = set.Entrant2Id && typeof set.Entrant2Id === 'object' ? set.Entrant2Id : null;
                    const winner =
                        set.WinnerEntrantId && typeof set.WinnerEntrantId === 'object'
                            ? set.WinnerEntrantId._id
                            : set.WinnerEntrantId;
                    return {
                        id: set._id,
                        entrant1Id: e1 ? e1._id : (set.Entrant1Id || null),
                        entrant2Id: e2 ? e2._id : (set.Entrant2Id || null),
                        entrant1Name: e1 ? e1.RawName : null,
                        entrant2Name: e2 ? e2.RawName : null,
                        entrant1Link: this.entrantPlayerLink(e1),
                        entrant2Link: this.entrantPlayerLink(e2),
                        entrant1Score: set.Entrant1Score,
                        entrant2Score: set.Entrant2Score,
                        winnerId: winner,
                        videoLink: setVideos[set._id] ? `/tournament-match/${setVideos[set._id]}` : null,
                    };
                }).sort((a, b) => Boolean(b.videoLink) - Boolean(a.videoLink)),
            };
        },
    },
};
</script>

<style scoped>
.tournament-detail {
    padding-top: calc(var(--app-top-bar-height, 84px) + var(--app-follows-bar-height, 72px) + 32px);
    max-width: calc(1200px + 2 * clamp(16px, 3vw, 48px));
    margin: 0 auto;
    padding-left: clamp(16px, 3vw, 48px);
    padding-right: clamp(16px, 3vw, 48px);
    padding-bottom: 80px;
    box-sizing: border-box;
    width: 100%;
}

.detail-not-found {
    text-align: center;
    color: rgba(255, 255, 255, 0.6);
    padding: 100px 20px;
}

.back-link {
    color: #3eb489;
    font-size: 13px;
    font-weight: 600;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 14px;
}

.back-link:hover {
    text-decoration: underline;
}

.detail-header {
    display: flex;
    gap: 24px;
    align-items: flex-start;
    background: #1c1c24;
    border-radius: 16px;
    padding: 24px;
    margin-bottom: 28px;
}

.header-logo {
    width: 110px;
    height: 110px;
    object-fit: contain;
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.3);
    flex-shrink: 0;
}

.header-text {
    min-width: 0;
    flex: 1;
}

.header-text h1 {
    color: #fff;
    font-family: 'Roboto', sans-serif;
    font-weight: 800;
    font-size: clamp(22px, 3.5vw, 30px);
    margin: 0 0 10px;
    line-height: 1.15;
}

.header-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-bottom: 8px;
}

.meta-item {
    display: flex;
    align-items: center;
    gap: 6px;
    color: rgba(255, 255, 255, 0.6);
    font-size: 13px;
}

.meta-item i {
    color: #3eb489;
    font-size: 11px;
}

.header-games {
    color: rgba(255, 255, 255, 0.4);
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 12px;
}

.header-links {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
}

.ext-link {
    color: #3eb489;
    font-size: 13px;
    font-weight: 600;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.admin-edit-link {
    border-color: rgba(62, 180, 137, 0.5);
    color: #3eb489;
    cursor: pointer;
    font: inherit;
}

.ext-link:hover {
    text-decoration: underline;
}

.detail-tabs {
    display: flex;
    gap: 24px;
    margin-bottom: 24px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.detail-tab {
    padding: 12px 4px;
    margin-bottom: -1px;
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    color: rgba(255, 255, 255, 0.6);
    font-family: 'Roboto', sans-serif;
    font-weight: 600;
    font-size: 15px;
    cursor: pointer;
    transition: color 0.2s, border-color 0.2s;
}

.detail-tab:hover {
    color: #fff;
}

.detail-tab:focus-visible {
    outline: 2px solid #3eb489;
    outline-offset: 2px;
}

.detail-tab.active {
    color: #fff;
    border-bottom-color: #3eb489;
}

.section {
    margin-bottom: 32px;
}

.section h2 {
    color: #fff;
    font-family: 'Roboto', sans-serif;
    font-weight: 700;
    font-size: 18px;
    margin: 0 0 14px;
}

.section-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 16px;
    margin-bottom: 14px;
}

.section-heading h2 {
    margin: 0;
}

.empty-note {
    color: rgba(255, 255, 255, 0.35);
    font-size: 14px;
}

.standings-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.standing-row {
    display: flex;
    align-items: center;
    gap: 14px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 10px;
    padding: 10px 16px;
}

.placement {
    width: 44px;
    flex-shrink: 0;
    color: #3eb489;
    font-weight: 700;
    font-size: 14px;
}

.standing-name {
    flex: 1;
    color: #fff;
    font-size: 14px;
    font-weight: 500;
}

.standing-name--link {
    text-decoration: none;
    cursor: pointer;
}

.standing-name--link:hover {
    color: #3eb489;
}

.standing-prize {
    color: rgba(255, 255, 255, 0.5);
    font-size: 13px;
}

.stages-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.stage-group {
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.02);
    overflow: hidden;
}

.stage-heading {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 14px 16px;
    border: 0;
    background: transparent;
    color: #fff;
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s;
}

.stage-heading:hover {
    background: rgba(255, 255, 255, 0.04);
}

.stage-chevron {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.45);
    transition: transform 0.2s ease;
}

.stage-group.open .stage-chevron {
    transform: rotate(90deg);
}

.stage-name {
    flex: 1;
    min-width: 0;
}

.stage-count {
    color: rgba(255, 255, 255, 0.4);
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

/* With no stage header there's nothing to frame, so drop the box and let the
   round accordions sit directly under the heading. */
.stage-group--bare {
    border: 0;
    border-radius: 0;
    background: transparent;
    overflow: visible;
}

.rounds-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 4px 16px 18px;
}

.stage-group--bare .rounds-list {
    padding: 0;
}

.round-heading {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    border: 0;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.03);
    color: rgba(255, 255, 255, 0.75);
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
}

.round-heading:hover {
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
}

.round-group.open .round-heading {
    color: #fff;
}

.round-chevron {
    font-size: 10px;
    color: rgba(255, 255, 255, 0.4);
    transition: transform 0.2s ease;
}

.round-group.open .round-chevron {
    transform: rotate(90deg);
}

.round-name {
    flex: 1;
    min-width: 0;
}

.round-videos {
    color: #3eb489;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
}

.round-count {
    color: rgba(255, 255, 255, 0.35);
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.sets-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 0 10px;
}

.set-row {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 10px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 8px;
    padding: 8px 14px;
    font-size: 13px;
}

/* The last column is kept on every row of the round so scores stay lined up. */
.set-row--videos {
    grid-template-columns: 1fr auto 1fr 84px;
}

.set-watch {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 28px;
    /* Reach into the row's padding so the row is no taller than the others. */
    margin: -6px 0;
    border: 1px solid rgba(62, 180, 137, 0.5);
    border-radius: 14px;
    color: #3eb489;
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    transition: background 0.15s;
}

.set-watch i {
    font-size: 9px;
}

.set-watch:hover {
    background: rgba(62, 180, 137, 0.15);
}

.set-watch:focus-visible {
    outline: 2px solid #3eb489;
    outline-offset: 2px;
}

.set-entrant {
    color: rgba(255, 255, 255, 0.6);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.set-entrant--right {
    text-align: right;
}

.set-entrant.winner {
    color: #fff;
    font-weight: 700;
}

/* Matches .standing-name--link so linked names read the same in both sections */
.set-entrant--link {
    text-decoration: none;
    cursor: pointer;
}

.set-entrant--link:hover {
    color: #3eb489;
}

.set-score {
    color: rgba(255, 255, 255, 0.4);
    font-size: 12px;
    white-space: nowrap;
}

@media (max-width: 600px) {
    .detail-header {
        flex-direction: column;
        align-items: center;
        text-align: center;
    }
    .header-meta,
    .header-links {
        justify-content: center;
    }
    .set-row--videos {
        grid-template-columns: 1fr auto 1fr 36px;
    }
    .set-watch-label {
        display: none;
    }
}
</style>
