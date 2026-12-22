<!-- @format -->
<template>
    <div class="tournaments-browse">
        <div class="browse-header">
            <h1>Tournaments</h1>
            <p>Browse fighting game tournaments — filter by game, tier, date, and location.</p>
        </div>

        <div class="filter-bar">
            <div class="filter-bar-head">
                <span class="filter-bar-title">
                    <i class="fas fa-sliders-h"></i>Filters
                    <span v-if="activeFilterCount" class="filter-count">{{ activeFilterCount }}</span>
                </span>
                <button v-if="hasActiveFilters" class="clear-btn" @click="clearFilters">
                    <i class="fas fa-times"></i>Clear all
                </button>
            </div>

            <div class="filter-grid">
                <div class="filter-field filter-field--game">
                    <span class="field-label">Game</span>
                    <game-search
                        v-model="filters.game"
                        multiple
                        placeholder="Any game"
                        @update:game="onGameSelected"
                    />
                </div>

                <div id="tier-filter-anchor" class="filter-field filter-field--tier select-anchor">
                    <span class="field-label">Tier</span>
                    <v-select
                        v-model="filters.tier"
                        :items="tierOptions"
                        item-text="label"
                        item-value="value"
                        placeholder="Any tier"
                        multiple
                        chips
                        small-chips
                        deletable-chips
                        clearable
                        dark
                        outlined
                        dense
                        hide-details
                        attach="#tier-filter-anchor"
                        :menu-props="selectMenuProps"
                    >
                        <template #selection="{ item, index }">
                            <v-chip v-if="index < 2" small close @click:close="removeTier(item.value)">
                                {{ item.label }}
                            </v-chip>
                            <span v-else-if="index === 2" class="selection-overflow">
                                +{{ filters.tier.length - 2 }}
                            </span>
                        </template>
                    </v-select>
                </div>

                <div id="status-filter-anchor" class="filter-field filter-field--status select-anchor">
                    <span class="field-label">Status</span>
                    <v-select
                        v-model="filters.statuses"
                        :items="statusOptions"
                        item-text="label"
                        item-value="value"
                        placeholder="Any status"
                        multiple
                        chips
                        small-chips
                        deletable-chips
                        clearable
                        dark
                        outlined
                        dense
                        hide-details
                        attach="#status-filter-anchor"
                        :menu-props="selectMenuProps"
                    />
                </div>

                <div class="filter-field filter-field--search">
                    <span class="field-label">Name</span>
                    <v-text-field
                        v-model="filters.search"
                        placeholder="Search tournaments"
                        clearable
                        dark
                        outlined
                        dense
                        hide-details
                    >
                        <template #prepend-inner>
                            <i class="fas fa-search field-icon"></i>
                        </template>
                    </v-text-field>
                </div>

                <div class="filter-field filter-field--location">
                    <span class="field-label">Location</span>
                    <v-text-field
                        v-model="filters.location"
                        placeholder="City or country"
                        clearable
                        dark
                        outlined
                        dense
                        hide-details
                    >
                        <template #prepend-inner>
                            <i class="fas fa-map-marker-alt field-icon"></i>
                        </template>
                    </v-text-field>
                </div>

                <div class="filter-field filter-field--date">
                    <span class="field-label">From</span>
                    <v-text-field
                        v-model="filters.dateFrom"
                        type="date"
                        dark
                        outlined
                        dense
                        hide-details
                        :class="['date-field', { 'date-field--empty': !filters.dateFrom }]"
                    />
                </div>

                <div class="filter-field filter-field--date">
                    <span class="field-label">To</span>
                    <v-text-field
                        v-model="filters.dateTo"
                        type="date"
                        dark
                        outlined
                        dense
                        hide-details
                        :class="['date-field', { 'date-field--empty': !filters.dateTo }]"
                    />
                </div>
            </div>

            <div class="filter-toggles">
                <span class="field-label">Data</span>
                <div class="toggle-row">
                    <button
                        v-for="toggle in dataToggles"
                        :key="toggle.key"
                        type="button"
                        :class="['toggle-chip', { 'is-on': filters[toggle.key] }]"
                        :aria-pressed="filters[toggle.key] ? 'true' : 'false'"
                        :title="toggle.hint"
                        @click="toggleData(toggle.key)"
                    >
                        <i :class="toggle.icon" aria-hidden="true"></i>{{ toggle.label }}
                    </button>
                </div>
            </div>
        </div>

        <div class="results-meta" v-if="!isLoading">
            <span v-if="total > 0">{{ total | commaDelimited }} tournament{{ total === 1 ? '' : 's' }}</span>
            <span v-else>No tournaments found</span>
        </div>

        <!-- Loading skeleton -->
        <div v-if="isLoading && tournaments.length === 0" class="browse-grid">
            <div v-for="n in 8" :key="n" class="skeleton-card"></div>
        </div>

        <!-- Empty state -->
        <div v-else-if="!isLoading && tournaments.length === 0" class="browse-empty">
            <i class="fas fa-trophy"></i>
            <h3>No tournaments found</h3>
            <p>Try adjusting or clearing your filters.</p>
            <button v-if="hasActiveFilters" class="empty-reset-btn" @click="clearFilters">
                Clear Filters
            </button>
        </div>

        <!-- Results grid -->
        <div v-else class="browse-grid">
            <tournament-browse-card
                v-for="t in tournaments"
                :key="t.id"
                :tournament="t"
            />
        </div>

        <div v-if="!isLoading && tournaments.length < total" class="load-more-wrap">
            <button class="load-more-btn" :disabled="isLoadingMore" @click="loadMore">
                <span v-if="isLoadingMore"><i class="fas fa-circle-notch fa-spin"></i> Loading…</span>
                <span v-else>Load more</span>
            </button>
        </div>
    </div>
</template>

<script>
import TournamentsService from '@/services/tournaments-service';
import GameSearch from '@/components/games/game-search';
import TournamentBrowseCard from '@/components/tournament/tournament-browse-card.vue';
import { setPageTitle } from '@/services/og-meta-service';
import { setLastBrowseQuery } from '@/utils/tournaments-browse-state';

const PAGE_SIZE = 24;
let debounceTimer = null;

// `IsFinished` is never set by the auto-ingestion pipeline (MicroServices/
// tournament-ingestion-service) and defaults to false, so thousands of
// already-completed tournaments were showing as "Upcoming". EventDate is
// reliable for every tournament regardless of source, so derive
// finished-state from that instead — "before today" per date, in UTC to
// match how EventDate gets stored (bare `sdate=YYYY-MM-DD` values parse as
// UTC midnight both here and in the ingestion pipeline).
function todayDateString() {
    return new Date().toISOString().slice(0, 10);
}

function addDaysToDateString(dateStr, days) {
    const d = new Date(`${dateStr}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

function isPastEventDate(eventDate) {
    if (!eventDate) return false;
    return new Date(eventDate).toISOString().slice(0, 10) < todayDateString();
}

const EMPTY_FILTERS = {
    game: [],
    tier: [],
    statuses: [],
    search: '',
    location: '',
    dateFrom: '',
    dateTo: '',
    hydrated: false,
    hasBracket: false,
    hasPlacements: false,
};

// The three data-completeness toggles, in the order they appear. Keys match
// both the filter state and the query params the endpoint expects.
const DATA_TOGGLES = [
    {
        key: 'hydrated',
        label: 'Hydrated',
        icon: 'fas fa-database',
        hint: 'Tournaments the ingestion pipeline has pulled data for',
    },
    {
        key: 'hasBracket',
        label: 'Has bracket',
        icon: 'fas fa-sitemap',
        hint: 'Tournaments whose bracket matches we have ingested',
    },
    {
        key: 'hasPlacements',
        label: 'Has placements',
        icon: 'fas fa-medal',
        hint: 'Tournaments with final standings recorded',
    },
];

// Filters live in the URL query so they survive navigating into a tournament
// and back, and so a filtered view can be linked or refreshed.
function parseFiltersFromQuery(query) {
    const q = query || {};
    const list = (v) => (v ? String(v).split(',').filter(Boolean) : []);
    const str = (v) => (v == null ? '' : String(v));
    const flag = (v) => v === '1' || v === 'true';
    return {
        game: list(q.game),
        tier: list(q.tier).map(Number).filter((n) => !isNaN(n)),
        statuses: list(q.status),
        search: str(q.search),
        location: str(q.location),
        dateFrom: str(q.dateFrom),
        dateTo: str(q.dateTo),
        hydrated: flag(q.hydrated),
        hasBracket: flag(q.bracket),
        hasPlacements: flag(q.placements),
    };
}

function buildQueryFromFilters(f) {
    const q = {};
    if (f.game.length) q.game = f.game.join(',');
    if (f.tier.length) q.tier = f.tier.join(',');
    if (f.statuses.length) q.status = f.statuses.join(',');
    if (f.search) q.search = f.search;
    if (f.location) q.location = f.location;
    if (f.dateFrom) q.dateFrom = f.dateFrom;
    if (f.dateTo) q.dateTo = f.dateTo;
    if (f.hydrated) q.hydrated = '1';
    if (f.hasBracket) q.bracket = '1';
    if (f.hasPlacements) q.placements = '1';
    return q;
}

// Order-independent comparison — $route.query key order follows the URL,
// which won't necessarily match the order buildQueryFromFilters emits.
function sameQuery(a, b) {
    const ka = Object.keys(a || {}).sort();
    const kb = Object.keys(b || {}).sort();
    if (ka.length !== kb.length) return false;
    return ka.every((k, i) => kb[i] === k && String(a[k]) === String(b[k]));
}

export default {
    name: 'TournamentsBrowse',

    components: {
        'game-search': GameSearch,
        'tournament-browse-card': TournamentBrowseCard,
    },

    filters: {
        commaDelimited(value) {
            if (value == null) return '';
            return Number(value).toLocaleString();
        },
    },

    data() {
        return {
            // Seeded from the URL so returning to a filtered view (browser
            // back, a shared link, or a refresh) restores what was set.
            filters: parseFiltersFromQuery(this.$route.query),
            tierOptions: [1, 2, 3, 4, 5].map((n) => ({ value: n, label: `Tier ${n}` })),
            dataToggles: DATA_TOGGLES,
            selectMenuProps: {
                offsetY: true,
                contentClass: 'tournaments-browse-select-menu',
            },
            // Deliberately just Upcoming/Completed, not an "All" option —
            // none selected already means "no filter" (i.e. all), and with
            // both selected the two would cancel out to the same thing.
            statusOptions: [
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'completed', label: 'Completed' },
            ],
            tournaments: [],
            total: 0,
            page: 1,
            isLoading: true,
            isLoadingMore: false,
        };
    },

    computed: {
        activeFilterCount() {
            const f = this.filters;
            return [
                f.game.length,
                f.tier.length,
                f.statuses.length,
                f.search,
                f.location,
                f.dateFrom,
                f.dateTo,
                f.hydrated,
                f.hasBracket,
                f.hasPlacements,
            ].filter(Boolean).length;
        },

        hasActiveFilters() {
            return this.activeFilterCount > 0;
        },
    },

    watch: {
        filters: {
            deep: true,
            handler() {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.syncFiltersToUrl();
                    this.page = 1;
                    this.tournaments = [];
                    this.isLoading = true;
                    this.fetchTournaments();
                }, 300);
            },
        },

        // Browser back/forward between two filtered views swaps the query
        // without remounting this component, so pull the filters back in.
        '$route.query': function (query) {
            const next = parseFiltersFromQuery(query);
            if (sameQuery(buildQueryFromFilters(this.filters), buildQueryFromFilters(next))) {
                return;
            }
            this.filters = next;
        },
    },

    mounted() {
        setPageTitle(
            'Tournaments',
            'Browse fighting game tournaments — filter by game, tier, date, and location.'
        );
        setLastBrowseQuery(buildQueryFromFilters(this.filters));
        this.fetchTournaments();
    },

    beforeDestroy() {
        clearTimeout(debounceTimer);
    },

    methods: {
        removeTier(value) {
            this.filters.tier = this.filters.tier.filter((t) => t !== value);
        },

        onGameSelected(games) {
            this.filters.game = (games || []).map((g) => g.id);
        },

        // `replace` rather than `push` — typing in the search box shouldn't
        // bury the previous page under a stack of history entries, and the
        // updated URL is still what browser-back returns to.
        syncFiltersToUrl() {
            const query = buildQueryFromFilters(this.filters);
            setLastBrowseQuery(query);
            if (sameQuery(query, this.$route.query)) return;
            this.$router.replace({ path: '/tournaments', query }).catch(() => {});
        },

        buildFilterParams() {
            const f = this.filters;
            const params = {
                page: this.page,
                limit: PAGE_SIZE,
                sort: 'EventDate desc',
            };
            if (f.game.length) params.game = f.game.join(',');
            if (f.tier.length) params.tier = f.tier.join(',');
            if (f.search) params.search = f.search;
            if (f.location) params.location = f.location;

            // Status (Upcoming/Completed) is EventDate-derived, not the
            // unreliable IsFinished field — map it onto the same dateFrom/
            // dateTo range params the From/To fields use, taking the more
            // restrictive bound if the user set both. With neither or both
            // statuses selected there's nothing to narrow, so leave dates as-is.
            let dateFrom = f.dateFrom || null;
            let dateTo = f.dateTo || null;
            const wantsUpcoming = f.statuses.includes('upcoming');
            const wantsCompleted = f.statuses.includes('completed');
            if (wantsUpcoming && !wantsCompleted) {
                const today = todayDateString();
                dateFrom = dateFrom && dateFrom > today ? dateFrom : today;
            } else if (wantsCompleted && !wantsUpcoming) {
                const yesterday = addDaysToDateString(todayDateString(), -1);
                dateTo = dateTo && dateTo < yesterday ? dateTo : yesterday;
            }

            if (dateFrom) params.dateFrom = dateFrom;
            if (dateTo) params.dateTo = dateTo;

            // Only sent when on; an explicit false would read as "no filter"
            // server-side anyway, and leaving them out keeps the URL short.
            if (f.hydrated) params.hydrated = true;
            if (f.hasBracket) params.hasBracket = true;
            if (f.hasPlacements) params.hasPlacements = true;

            return params;
        },

        async fetchTournaments() {
            try {
                const res = await TournamentsService.searchTournaments(this.buildFilterParams());
                const data = res.data || {};
                const hydrated = (data.tournaments || []).map(this.hydrateTournament);
                this.tournaments = this.page === 1 ? hydrated : this.tournaments.concat(hydrated);
                this.total = data.total || 0;
            } catch (e) {
                console.error(e);
            }
            this.isLoading = false;
            this.isLoadingMore = false;
        },

        async loadMore() {
            if (this.isLoadingMore) return;
            this.isLoadingMore = true;
            this.page += 1;
            await this.fetchTournaments();
        },

        hydrateTournament(t) {
            // Manually-entered / backfilled tournaments carry the curated Games
            // array; most auto-ingested ones (see MicroServices/tournament-ingestion-service)
            // only reliably have the single GameId until that array's been
            // backfilled — fall back to it so those still show a game/logo.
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
                isFinished: isPastEventDate(t.EventDate),
                entrantCount: t.EntrantCount,
                gameNames,
                eventDateLabel: t.EventDate
                    ? new Date(t.EventDate).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                      })
                    : null,
            };
        },

        toggleData(key) {
            this.filters = { ...this.filters, [key]: !this.filters[key] };
        },

        clearFilters() {
            this.filters = { ...EMPTY_FILTERS, game: [], tier: [], statuses: [] };
        },
    },
};
</script>

<style scoped>
.tournaments-browse {
    padding-top: calc(var(--app-top-bar-height, 84px) + var(--app-follows-bar-height, 72px) + 32px);
    max-width: calc(1200px + 2 * clamp(16px, 3vw, 48px));
    margin: 0 auto;
    padding-left: clamp(16px, 3vw, 48px);
    padding-right: clamp(16px, 3vw, 48px);
    padding-bottom: 80px;
    box-sizing: border-box;
    width: 100%;
}

.browse-header {
    margin-bottom: 24px;
}

.browse-header h1 {
    font-family: 'Roboto', sans-serif;
    font-weight: 800;
    font-size: clamp(26px, 4vw, 38px);
    color: #fff;
    margin: 0 0 4px;
}

.browse-header p {
    font-family: 'Roboto', sans-serif;
    font-size: 15px;
    color: rgba(255, 255, 255, 0.45);
    margin: 0;
}

.filter-bar {
    background: linear-gradient(135deg, rgba(25, 27, 36, 0.95) 0%, rgba(36, 40, 50, 0.98) 100%);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    padding: 16px 18px 18px;
    margin-bottom: 20px;
    overflow: visible;
}

.filter-bar-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 12px;
    margin-bottom: 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}

.filter-bar-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: 'Roboto', sans-serif;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.5);
}

.filter-bar-title i {
    color: #3eb489;
    font-size: 11px;
}

.filter-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: rgba(62, 180, 137, 0.18);
    color: #3eb489;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0;
}

/* Twelve columns so the two rows share one set of gridlines — Game/Name,
   Tier/Location and Status/(From+To) line up edge to edge instead of the
   ragged two-flex-row layout this replaced. */
.filter-grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 14px 12px;
    align-items: start;
}

.filter-field--game { grid-column: span 4; }
.filter-field--tier { grid-column: span 4; }
.filter-field--status { grid-column: span 4; }
.filter-field--search { grid-column: span 4; }
.filter-field--location { grid-column: span 4; }
.filter-field--date { grid-column: span 2; }

@media (max-width: 900px) {
    .filter-field--game { grid-column: span 12; }
    .filter-field--tier,
    .filter-field--status { grid-column: span 6; }
    .filter-field--search { grid-column: span 12; }
    .filter-field--location { grid-column: span 6; }
    .filter-field--date { grid-column: span 3; }
}

@media (max-width: 560px) {
    .filter-field--tier,
    .filter-field--status,
    .filter-field--location { grid-column: span 12; }
    .filter-field--date { grid-column: span 6; }
}

.filter-toggles {
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 255, 255, 0.07);
}

.toggle-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.toggle-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 14px;
    border-radius: 20px;
    background: rgba(0, 0, 0, 0.22);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.6);
    font-family: 'Roboto', sans-serif;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.toggle-chip i {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.3);
    transition: color 0.18s ease;
}

.toggle-chip:hover {
    border-color: rgba(255, 255, 255, 0.22);
    color: rgba(255, 255, 255, 0.85);
}

.toggle-chip.is-on {
    background: rgba(62, 180, 137, 0.14);
    border-color: rgba(62, 180, 137, 0.45);
    color: #8fe3c4;
}

.toggle-chip.is-on i,
.toggle-chip:hover i {
    color: #3eb489;
}

.field-label {
    display: block;
    margin-bottom: 6px;
    font-family: 'Roboto', sans-serif;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.4);
}

/* Tier/Status v-select menus attach directly to their own field
   (#tier-filter-anchor / #status-filter-anchor) rather than "body" or a
   shared container — this app has no <v-app> root for Vuetify's overlay
   system to size against, so an explicit attach point is required, and
   attaching to a wrapper that spans more than just the field itself made
   the menu stretch to that wrapper's full width/position instead of sitting
   under the actual input. */
.select-anchor {
    position: relative;
}

.clear-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(62, 180, 137, 0.1);
    border: 1px solid rgba(62, 180, 137, 0.28);
    border-radius: 20px;
    color: #3eb489;
    font-family: 'Roboto', sans-serif;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    padding: 5px 14px;
    transition: background-color 0.18s ease, border-color 0.18s ease;
}

.clear-btn i {
    font-size: 10px;
}

.clear-btn:hover {
    background: rgba(62, 180, 137, 0.2);
    border-color: rgba(62, 180, 137, 0.5);
}

.results-meta {
    color: rgba(255, 255, 255, 0.4);
    font-size: 13px;
    margin-bottom: 14px;
}

.browse-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 18px;
}

.skeleton-card {
    aspect-ratio: 3 / 4;
    border-radius: 16px;
    background: linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.04) 100%);
    background-size: 200% 100%;
    animation: tb-shimmer 1.5s infinite;
}

@keyframes tb-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
}

.browse-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 80px 20px;
    text-align: center;
}

.browse-empty i {
    font-size: 44px;
    color: rgba(62, 180, 137, 0.3);
}

.browse-empty h3 {
    font-family: 'Roboto', sans-serif;
    font-weight: 700;
    font-size: 20px;
    color: rgba(255, 255, 255, 0.6);
    margin: 0;
}

.browse-empty p {
    font-family: 'Roboto', sans-serif;
    font-size: 15px;
    color: rgba(255, 255, 255, 0.35);
    margin: 0;
}

.empty-reset-btn {
    display: inline-block;
    padding: 10px 24px;
    border-radius: 24px;
    background: rgba(62, 180, 137, 0.1);
    border: 1px solid rgba(62, 180, 137, 0.3);
    color: #3eb489;
    font-family: 'Roboto', sans-serif;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    margin-top: 6px;
}

.empty-reset-btn:hover {
    background: rgba(62, 180, 137, 0.18);
}

.load-more-wrap {
    display: flex;
    justify-content: center;
    margin-top: 32px;
}

.load-more-btn {
    padding: 10px 28px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    font-family: 'Roboto', sans-serif;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    transition: all 0.2s ease;
}

.load-more-btn:hover:not(:disabled) {
    border-color: #3eb489;
    color: #3eb489;
}

.load-more-btn:disabled {
    opacity: 0.6;
    cursor: default;
}

/* ---- Shared control chrome -------------------------------------------
   Vuetify's outlined inputs and vue-multiselect style themselves very
   differently out of the box (different heights, radii, border colors and
   a lavender focus ring from the default primary theme). These rules pull
   both onto one set of tokens so a row of filters reads as one control
   strip rather than three unrelated widgets. */
.filter-bar >>> .v-input__slot {
    background: rgba(0, 0, 0, 0.22);
    border-radius: 10px;
    min-height: 42px !important;
}

.filter-bar >>> .v-input--dense .v-input__slot {
    padding: 0 12px !important;
}

.filter-bar >>> .v-text-field--outlined fieldset {
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 10px;
    transition: border-color 0.18s ease;
}

.filter-bar >>> .v-text-field--outlined:hover fieldset {
    border-color: rgba(255, 255, 255, 0.2);
}

.filter-bar >>> .v-input--is-focused fieldset {
    border: 1px solid #3eb489 !important;
}

.filter-bar >>> .v-input input,
.filter-bar >>> .v-select__selection {
    color: #fff;
    font-family: 'Roboto', sans-serif;
    font-size: 14px;
    caret-color: #3eb489 !important;
}

.filter-bar >>> .v-input input::placeholder,
.filter-bar >>> .v-select__selections input::placeholder {
    color: rgba(255, 255, 255, 0.32);
    opacity: 1;
}

.filter-bar >>> .v-input__icon .v-icon {
    color: rgba(255, 255, 255, 0.4);
    font-size: 18px;
}

.filter-bar >>> .v-input--is-focused .v-input__append-inner .v-icon {
    color: #3eb489;
}

.field-icon {
    color: rgba(255, 255, 255, 0.35);
    font-size: 12px;
    margin-right: 8px;
    line-height: 24px;
}

.filter-bar >>> .v-input--is-focused .field-icon {
    color: #3eb489;
}

.filter-bar >>> .v-text-field--outlined .v-input__prepend-inner {
    margin-top: 0;
    align-self: center;
    padding-right: 0;
}

/* Multi-select chips: Vuetify's default grey pills disappear against the
   field; tint them with the site accent and keep them from growing the
   field past the 42px shared height. */
.filter-bar >>> .v-chip.v-size--small {
    height: 22px;
    background: rgba(62, 180, 137, 0.16) !important;
    border: 1px solid rgba(62, 180, 137, 0.3);
    color: #8fe3c4;
    font-size: 11px;
    font-weight: 600;
    margin: 2px 4px 2px 0;
}

.filter-bar >>> .v-chip.v-size--small {
    padding: 0 9px;
}

/* Vuetify's deletable chip reserves ~48px for the close affordance, which
   left a wide dead tail on every chip and crowded the field — size it to
   the 22px chip instead. */
.filter-bar >>> .v-chip.v-size--small .v-chip__close.v-icon {
    color: rgba(143, 227, 196, 0.75);
    font-size: 13px;
    width: 13px;
    min-width: 13px;
    margin: 0 0 0 6px;
}

.filter-bar >>> .v-chip.v-size--small .v-chip__close.v-icon:hover {
    color: #fff;
}

.filter-bar >>> .v-select.v-input--dense .v-select__selections {
    padding: 4px 0;
    flex-wrap: nowrap;
    overflow: hidden;
}

.filter-bar >>> .v-select.v-input--dense .v-select__selections > .v-chip {
    flex: 0 0 auto;
}

.filter-bar >>> .v-select.v-input--dense .v-select__selections > input {
    width: 0;
    min-width: 0;
    padding: 0;
}

.selection-overflow {
    color: rgba(255, 255, 255, 0.45);
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    align-self: center;
}

/* The native date control renders a light-themed calendar glyph and a
   larger font than the other inputs — match it to the rest. */
.date-field >>> input[type='date'] {
    font-size: 13px;
    color: #fff;
}

.date-field >>> input[type='date']::-webkit-calendar-picker-indicator {
    filter: invert(1);
    opacity: 0.4;
    cursor: pointer;
}

.date-field >>> input[type='date']::-webkit-calendar-picker-indicator:hover {
    opacity: 0.8;
}

/* An empty date input has no :placeholder-shown equivalent, so the empty
   state is flagged from the model instead — without this the unset
   "mm/dd/yyyy" reads as a filled-in value next to the dimmed placeholders. */
.date-field--empty >>> input[type='date']::-webkit-datetime-edit {
    color: rgba(255, 255, 255, 0.32);
}

.date-field:not(.date-field--empty) >>> input[type='date']::-webkit-datetime-edit-text,
.date-field:not(.date-field--empty) >>> input[type='date']::-webkit-datetime-edit-month-field,
.date-field:not(.date-field--empty) >>> input[type='date']::-webkit-datetime-edit-day-field,
.date-field:not(.date-field--empty) >>> input[type='date']::-webkit-datetime-edit-year-field {
    color: rgba(255, 255, 255, 0.9);
}

.date-field--empty >>> input[type='date']::-webkit-datetime-edit-text,
.date-field--empty >>> input[type='date']::-webkit-datetime-edit-month-field,
.date-field--empty >>> input[type='date']::-webkit-datetime-edit-day-field,
.date-field--empty >>> input[type='date']::-webkit-datetime-edit-year-field {
    color: rgba(255, 255, 255, 0.32);
}

/* ---- Game multiselect ------------------------------------------------ */
.tournaments-browse .filter-field .game-search >>> .multiselect,
.tournaments-browse .filter-field .game-search >>> .multiselect__tags {
    min-height: 42px;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__tags {
    display: flex;
    align-items: center;
    background: rgba(0, 0, 0, 0.22);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 10px;
    padding: 0 40px 0 12px;
    transition: border-color 0.18s ease;
}

.tournaments-browse .filter-field .game-search >>> .multiselect:hover .multiselect__tags {
    border-color: rgba(255, 255, 255, 0.2);
}

.tournaments-browse .filter-field .game-search >>> .multiselect--active .multiselect__tags {
    border-color: #3eb489;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__input,
.tournaments-browse .filter-field .game-search >>> .multiselect__single,
.tournaments-browse .filter-field .game-search >>> .multiselect__placeholder {
    background: transparent;
    color: #fff;
    font-family: 'Roboto', sans-serif;
    font-size: 14px;
    line-height: 20px;
    padding: 0;
    margin: 0;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__placeholder {
    color: rgba(255, 255, 255, 0.32);
}

.tournaments-browse .filter-field .game-search >>> .multiselect__single {
    color: #8fe3c4;
    font-weight: 600;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__spinner {
    background: transparent;
    right: 2px;
    height: 38px;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__spinner:before,
.tournaments-browse .filter-field .game-search >>> .multiselect__spinner:after {
    border-top-color: #3eb489;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__select {
    height: 40px;
    width: 36px;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__select:before {
    border-top-color: rgba(255, 255, 255, 0.4);
}

.tournaments-browse .filter-field .game-search >>> .multiselect__content-wrapper {
    background: #1c1f2a;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 0 0 10px 10px;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__option {
    background: #1c1f2a;
    color: #e7e9f0;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__option--highlight {
    background: rgba(62, 180, 137, 0.18);
    color: #fff;
}

.tournaments-browse .filter-field .game-search >>> .multiselect__option--selected {
    background: rgba(62, 180, 137, 0.1);
    color: #8fe3c4;
    font-weight: 600;
}
</style>

<style>
.tournaments-browse-select-menu {
    z-index: 10001 !important;
}

/* Now that the Tier/Status menus render inline instead of attached to
   <body>, they pick up the app's real (dark) theme context instead of
   Vuetify's default light one — which was accidentally why the items were
   readable before (dark text on the light default). Force explicit colors
   here rather than relying on theme inheritance, since v-menu content isn't
   reachable by this file's `scoped` styles either way. */
.tournaments-browse-select-menu {
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45) !important;
    margin-top: 4px;
}

.tournaments-browse-select-menu .v-select-list,
.tournaments-browse-select-menu .v-list {
    background: #1c1f2a !important;
    border-radius: 10px;
}

.tournaments-browse-select-menu .v-list-item,
.tournaments-browse-select-menu .v-list-item__title {
    color: rgba(255, 255, 255, 0.87) !important;
}

.tournaments-browse-select-menu .v-list-item:hover,
.tournaments-browse-select-menu .v-list-item--highlighted {
    background: rgba(62, 180, 137, 0.15) !important;
}

.tournaments-browse-select-menu .v-list-item--active,
.tournaments-browse-select-menu .v-list-item--active .v-icon {
    color: #3eb489 !important;
}

.tournaments-browse-select-menu .v-list-item--active {
    background: rgba(62, 180, 137, 0.1) !important;
}

.tournaments-browse-select-menu .v-icon {
    color: rgba(255, 255, 255, 0.6) !important;
}
</style>
