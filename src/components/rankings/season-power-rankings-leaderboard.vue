<!-- @format -->
<template>
    <div class="season-rankings-leaderboard">
        <div class="season-rankings-header">
            <p class="season-rankings-blurb">
                A PGR/LumiRank-style season power ranking, not a live rating — every player's
                whole {{ selectedSeason }} season is scored fresh from who they beat (and who
                they lost to), how strong those events were, and how often they showed up.
                #1 is rescaled to a score of 100. This is a separate system from the live
                Glicko-2 Rankings above; the two won't always agree, and that's expected.
            </p>
            <div v-if="seasons.length > 0" class="season-select-wrap">
                <label for="season-select" class="season-select-label">Season</label>
                <select
                    id="season-select"
                    class="season-select"
                    :value="selectedSeason"
                    @change="$emit('change-season', Number($event.target.value))"
                >
                    <option v-for="year in seasons" :key="year" :value="year">
                        {{ year }}{{ computedSeasons.includes(year) ? '' : ' (no data)' }}
                    </option>
                </select>
            </div>
        </div>

        <div v-if="rows.length === 0" class="season-rankings-empty">
            <i class="fas fa-crown"></i>
            <p>No season power ranking computed for {{ selectedSeason }} yet.</p>
        </div>

        <table v-else class="season-rankings-table">
            <thead>
                <tr>
                    <th class="col-rank">#</th>
                    <th class="col-player">Player</th>
                    <th class="col-score">Score</th>
                    <th class="col-attended">Events</th>
                    <th class="col-expand"></th>
                </tr>
            </thead>
            <tbody>
                <template v-for="row in rows">
                <tr
                    :key="(row.playerId || row.rank) + '-main'"
                    class="season-rankings-row"
                    :class="['rank-' + row.rank, { 'season-rankings-row--unlinked': row.unlinked, 'is-expanded': isExpanded(row) }]"
                    @click="goToPlayer(row)"
                >
                    <td class="col-rank">
                        <span class="rank-badge">{{ row.rank }}</span>
                    </td>
                    <td class="col-player">
                        <div class="player-cell">
                            <img
                                v-if="row.imageUrl"
                                class="player-avatar"
                                :src="row.imageUrl"
                                :alt="row.name"
                            />
                            <div v-else class="player-avatar player-avatar--placeholder">
                                <i class="fas fa-user"></i>
                            </div>
                            <span class="player-name">{{ row.name }}</span>
                            <span
                                v-if="row.unlinked"
                                class="unlinked-flag"
                                title="Not yet linked to a Fighters-Edge player profile — tracked across this season via their start.gg account instead."
                            >
                                <i class="fas fa-link-slash"></i>
                            </span>
                            <button
                                v-if="row.unlinked && isAdmin && row.startggPlayerId"
                                class="link-btn"
                                title="Assign this start.gg account to a Fighters-Edge player"
                                @click.stop="toggleLinker(row)"
                            >
                                {{ isLinking(row) ? 'Cancel' : 'Link' }}
                            </button>
                        </div>
                    </td>
                    <td class="col-score">
                        <span class="score-value">{{ row.score }}</span>
                        <span v-if="row.notConverged" class="score-flag" title="This season's solve did not fully converge — treat the score with a little extra caution.">
                            <i class="fas fa-triangle-exclamation"></i>
                        </span>
                    </td>
                    <td class="col-attended">{{ row.tournamentsAttended }}</td>
                    <td class="col-expand">
                        <button
                            v-if="row.breakdown"
                            class="expand-btn"
                            :aria-expanded="isExpanded(row) ? 'true' : 'false'"
                            :title="isExpanded(row) ? 'Hide breakdown' : 'Show score breakdown'"
                            @click.stop="toggle(row)"
                        >
                            <i :class="isExpanded(row) ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
                        </button>
                    </td>
                </tr>

                <tr
                    v-if="isLinking(row)"
                    :key="(row.playerId || row.rank) + '-linker'"
                    class="linker-row"
                >
                    <td colspan="5">
                        <div class="linker" @click.stop>
                            <div class="linker-head">
                                <span class="linker-title">
                                    Assign <strong>{{ row.name }}</strong>
                                    <span class="linker-sub">start.gg #{{ row.startggPlayerId }}</span>
                                </span>
                            </div>

                            <player-search
                                :key="'ps-' + row.startggPlayerId"
                                :allow-add="false"
                                @update:player="onPickPlayer(row, $event)"
                            />

                            <div v-if="linkError" class="linker-msg linker-msg--error">{{ linkError }}</div>
                            <div v-else-if="linkResult" class="linker-msg linker-msg--ok">{{ linkResult }}</div>
                            <div v-else class="linker-note">
                                Writes the profile onto every tournament entry for this start.gg account —
                                across all games and seasons, since one account is one person. The rankings
                                show the name after the next ranking run.
                            </div>

                            <button
                                class="linker-submit"
                                :disabled="!pendingPlayer || linking"
                                @click="confirmLink(row)"
                            >
                                {{ linking ? 'Linking…' : pendingPlayer ? 'Link to ' + pendingPlayer.name : 'Pick a player' }}
                            </button>
                        </div>
                    </td>
                </tr>

                <tr
                    v-if="isExpanded(row) && row.breakdown"
                    :key="(row.playerId || row.rank) + '-breakdown'"
                    class="breakdown-row"
                >
                    <td colspan="5">
                        <div class="breakdown">
                            <div class="bd-chain">
                                <div class="bd-step">
                                    <span class="bd-step-label">Season average</span>
                                    <span class="bd-step-value">{{ fmt(row.breakdown.rawSeasonScore) }}</span>
                                    <span class="bd-step-note">weighted across {{ row.breakdown.events.length }} event{{ row.breakdown.events.length === 1 ? '' : 's' }}</span>
                                </div>
                                <div class="bd-arrow">→</div>
                                <div class="bd-step" :class="{ 'bd-step--penalised': row.breakdown.attendanceFactor < 1 }">
                                    <span class="bd-step-label">After attendance</span>
                                    <span class="bd-step-value">{{ fmt(row.breakdown.attendanceAdjustedScore) }}</span>
                                    <span class="bd-step-note">
                                        ×{{ fmt(row.breakdown.attendanceFactor, 2) }}
                                        ({{ row.breakdown.events.length }} of {{ row.breakdown.typicalAttendance }} typical)
                                    </span>
                                </div>
                                <div class="bd-arrow">→</div>
                                <div class="bd-step bd-step--final">
                                    <span class="bd-step-label">Final score</span>
                                    <span class="bd-step-value">{{ row.score }}</span>
                                    <span class="bd-step-note">rescaled so #1 = 100</span>
                                </div>
                            </div>

                            <p v-if="row.breakdown.attendanceFactor < 1" class="bd-callout">
                                Having results from {{ row.breakdown.events.length }} of a typical
                                {{ row.breakdown.typicalAttendance }} pulls this score
                                {{ fmt(Math.abs(row.breakdown.rawSeasonScore - row.breakdown.attendanceAdjustedScore)) }}
                                toward the neutral {{ fmt(row.breakdown.neutralScore, 0) }}. Results alone would place them higher.
                            </p>

                            <table class="bd-events">
                                <thead>
                                    <tr>
                                        <th>Event</th>
                                        <th>Tier</th>
                                        <th>Field</th>
                                        <th>Record</th>
                                        <th>Performance</th>
                                        <th>Weight</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="(ev, i) in row.breakdown.events" :key="i">
                                        <td class="bd-ev-name">
                                            {{ ev.tournamentName || 'Unknown event' }}
                                            <span v-if="ev.underperformed" class="bd-tag" title="Well below this player's standing, so it counts for less — a bad day at a small event shouldn't sink a strong season.">
                                                discounted
                                            </span>
                                        </td>
                                        <td>{{ ev.tier != null ? 'T' + ev.tier : '—' }}<span class="bd-sub"> ×{{ fmt(ev.tierWeight, 1) }}</span></td>
                                        <td>{{ ev.qualifiedAttendees }}<span class="bd-sub"> ×{{ fmt(ev.fieldFactor, 2) }}</span></td>
                                        <td>
                                            <span class="bd-w">{{ ev.wins }}</span>-<span class="bd-l">{{ ev.losses }}</span>
                                            <span v-if="ev.outplacements" class="bd-sub"> +{{ ev.outplacements }} placement</span>
                                        </td>
                                        <td>{{ fmt(ev.performanceScore) }}</td>
                                        <td class="bd-weight">{{ fmt(ev.eventWeight, 2) }}</td>
                                    </tr>
                                </tbody>
                            </table>

                            <p class="bd-footnote">
                                Each event scores as the average strength of who you beat (and lost to), then events are
                                averaged together by weight — tier × field size, reduced for a showing well below your level.
                                Opponent strength is itself a season score, so this is solved iteratively until it settles.
                            </p>
                        </div>
                    </td>
                </tr>
                </template>
            </tbody>
        </table>
    </div>
</template>

<script>
import { playerPagePath } from '@/utils/game-character-routes';
import EntrantLinksService from '@/services/entrant-links-service';
import PlayerSearch from '@/components/players/player-search';

export default {
    name: 'SeasonPowerRankingsLeaderboard',

    components: {
        'player-search': PlayerSearch,
    },

    props: {
        account: {
            type: Object,
            default: null,
        },
        rows: {
            type: Array,
            default: () => [],
        },
        seasons: {
            type: Array,
            default: () => [],
        },
        computedSeasons: {
            type: Array,
            default: () => [],
        },
        selectedSeason: {
            type: Number,
            default: null,
        },
    },

    data() {
        return {
            expandedKeys: [],
            linkingKey: null,
            pendingPlayer: null,
            linking: false,
            linkError: null,
            linkResult: null,
        };
    },

    computed: {
        isAdmin() {
            return Boolean(this.account) && String(this.account.role || '').toLowerCase() === 'admin';
        },
    },

    methods: {
        isLinking(row) {
            return this.linkingKey === this.rowKey(row);
        },

        toggleLinker(row) {
            const key = this.rowKey(row);
            this.linkingKey = this.linkingKey === key ? null : key;
            this.pendingPlayer = null;
            this.linkError = null;
            this.linkResult = null;
        },

        onPickPlayer(row, player) {
            // player-search emits its own shape — the multiselect is configured
            // label="playerName" track-by="id", so the display field is
            // `playerName`, not `name`. Normalise here rather than reaching for
            // the right key at each use site.
            if (!player || !player.id) {
                this.pendingPlayer = null;
            } else {
                this.pendingPlayer = {
                    id: player.id,
                    name: player.playerName || player.name || 'this player',
                };
            }
            this.linkError = null;
            this.linkResult = null;
        },

        async confirmLink(row) {
            if (!this.pendingPlayer || !row.startggPlayerId) return;
            this.linking = true;
            this.linkError = null;
            this.linkResult = null;
            try {
                const res = await EntrantLinksService.linkToPlayer(
                    row.startggPlayerId,
                    this.pendingPlayer.id
                );
                const data = res.data || {};
                this.linkResult = data.message || 'Linked.';
                // Reflect it immediately so the row stops reading as anonymous,
                // even though the ranking itself only changes on the next run.
                this.$emit('linked', {
                    startggPlayerId: row.startggPlayerId,
                    player: data.player || this.pendingPlayer,
                });
            } catch (e) {
                const r = e.response && e.response.data;
                this.linkError = (r && (r.error || r.message)) || e.message || 'Failed to link.';
            }
            this.linking = false;
        },

        rowKey(row) {
            return row.playerId || row.identityKey || 'rank-' + row.rank;
        },

        isExpanded(row) {
            return this.expandedKeys.indexOf(this.rowKey(row)) !== -1;
        },

        toggle(row) {
            const key = this.rowKey(row);
            const i = this.expandedKeys.indexOf(key);
            if (i === -1) this.expandedKeys.push(key);
            else this.expandedKeys.splice(i, 1);
        },

        fmt(n, dp) {
            if (n == null || isNaN(n)) return '—';
            const places = dp == null ? 1 : dp;
            return Number(n).toFixed(places);
        },

        goToPlayer(row) {
            if (row.unlinked) return; // no Fighters-Edge player profile to navigate to
            const path = playerPagePath({ id: row.playerId, name: row.name, slug: row.slug });
            if (path) {
                this.$router.push(path);
            }
        },
    },
};
</script>

<style scoped>
/* ── Linking an anonymous start.gg identity ─────────────────────── */
.link-btn {
    margin-left: 8px;
    padding: 1px 9px;
    border-radius: 10px;
    background: #3eb4891f;
    border: 1px solid #3eb48959;
    color: #7fe0bd;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
}

.link-btn:hover {
    background: #3eb48938;
    border-color: #3eb489;
}

.linker-row td {
    padding: 0;
    background: #10121a;
    border-bottom: 1px solid #ffffff1a;
}

.linker {
    padding: 16px;
    max-width: 640px;
}

.linker-head {
    margin-bottom: 10px;
}

.linker-title {
    color: #fff;
    font-size: 14px;
}

.linker-sub {
    margin-left: 8px;
    color: #ffffff55;
    font-size: 11.5px;
}

.linker-note {
    margin-top: 10px;
    color: #ffffff60;
    font-size: 11.5px;
    line-height: 1.5;
}

.linker-msg {
    margin-top: 10px;
    padding: 8px 11px;
    border-radius: 4px;
    font-size: 12.5px;
    line-height: 1.45;
}

.linker-msg--ok {
    background: #3eb4891a;
    border-left: 3px solid #3eb489;
    color: #7fe0bd;
}

.linker-msg--error {
    background: #ff6b6b1a;
    border-left: 3px solid #ff6b6b;
    color: #ff9d9d;
}

.linker-submit {
    margin-top: 12px;
    padding: 8px 18px;
    border: none;
    border-radius: 20px;
    background: #3eb489;
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease;
}

.linker-submit:hover:not(:disabled) {
    background: #2d8a6a;
}

.linker-submit:disabled {
    background: #ffffff14;
    color: #ffffff45;
    cursor: not-allowed;
}

/* ── Breakdown ──────────────────────────────────────────────────── */
.col-expand {
    width: 40px;
    text-align: right;
}

.expand-btn {
    background: none;
    border: none;
    color: #ffffff70;
    cursor: pointer;
    padding: 4px 6px;
    font-size: 12px;
    line-height: 1;
    transition: color 0.15s ease;
}

.expand-btn:hover {
    color: #3eb489;
}

.season-rankings-row.is-expanded {
    background: #1c1f2b;
}

.breakdown-row td {
    padding: 0;
    background: #10121a;
    border-bottom: 1px solid #ffffff1a;
}

.breakdown {
    padding: 16px 16px 18px;
}

/* the raw -> attendance -> final chain */
.bd-chain {
    display: flex;
    align-items: stretch;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 14px;
}

.bd-step {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 14px;
    border-radius: 4px;
    background: #ffffff08;
    border-left: 3px solid #ffffff26;
    min-width: 150px;
}

.bd-step--penalised {
    border-left-color: #e2984c;
}

.bd-step--final {
    border-left-color: #3eb489;
}

.bd-step-label {
    font-size: 10px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #ffffff60;
}

.bd-step-value {
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 800;
    font-size: 20px;
    color: #fff;
}

.bd-step--final .bd-step-value {
    color: #3eb489;
}

.bd-step-note {
    font-size: 11px;
    color: #ffffff60;
}

.bd-arrow {
    align-self: center;
    color: #ffffff40;
    font-size: 16px;
}

.bd-callout {
    margin: 0 0 14px;
    padding: 9px 12px;
    border-radius: 4px;
    background: #e2984c1a;
    border-left: 3px solid #e2984c;
    color: #f0c48a;
    font-size: 12.5px;
    line-height: 1.5;
    max-width: 760px;
}

.bd-events {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
}

.bd-events th {
    text-align: left;
    font-size: 10px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #ffffff55;
    padding: 4px 10px 6px 0;
    border-bottom: 1px solid #ffffff14;
    font-weight: 700;
}

.bd-events td {
    padding: 6px 10px 6px 0;
    font-size: 12.5px;
    color: #ffffffcc;
    border-bottom: 1px solid #ffffff0a;
    vertical-align: top;
}

.bd-ev-name {
    color: #fff;
    font-weight: 600;
}

.bd-sub {
    color: #ffffff50;
    font-size: 11px;
}

.bd-w {
    color: #3eb489;
    font-weight: 700;
}

.bd-l {
    color: #ff6b6b;
    font-weight: 700;
}

.bd-weight {
    font-weight: 700;
    color: #fff;
}

.bd-tag {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 6px;
    border-radius: 9px;
    background: #e2984c26;
    color: #f0c48a;
    border: 1px solid #e2984c4d;
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}

.bd-footnote {
    margin: 0;
    color: #ffffff55;
    font-size: 11.5px;
    line-height: 1.55;
    max-width: 760px;
}

.mobile .bd-chain {
    flex-direction: column;
}

.mobile .bd-arrow {
    display: none;
}

.season-rankings-leaderboard {
    width: 100%;
}

.season-rankings-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 20px;
}

.season-rankings-blurb {
    color: #ffffff70;
    font-size: 13px;
    line-height: 1.5;
    max-width: 640px;
    margin: 0;
}

.season-select-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
}

.season-select-label {
    color: #ffffff70;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: 700;
}

.season-select {
    background: #14161f;
    border: 1px solid #ffffff1a;
    color: #fff;
    border-radius: 6px;
    padding: 6px 10px;
    font-size: 14px;
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 700;
}

.season-rankings-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 60px 20px;
    text-align: center;
}

.season-rankings-empty i {
    font-size: 36px;
    color: rgba(255, 215, 122, 0.3);
}

.season-rankings-empty p {
    color: rgba(255, 255, 255, 0.4);
    font-size: 15px;
    margin: 0;
}

.season-rankings-table {
    width: 100%;
    border-collapse: collapse;
    background: #14161f;
    border: 1px solid #ffffff1a;
    border-radius: 8px;
    overflow: hidden;
}

.season-rankings-table thead th {
    text-align: left;
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 700;
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #ffffff70;
    padding: 12px 16px;
    border-bottom: 1px solid #ffffff1a;
    background: #1c1f2b;
}

.season-rankings-row {
    cursor: pointer;
    transition: background 0.15s ease;
    border-bottom: 1px solid #ffffff0f;
}

.season-rankings-row:last-child {
    border-bottom: none;
}

.season-rankings-row:hover {
    background: #1c1f2b;
}

.season-rankings-row--unlinked {
    cursor: default;
}

.season-rankings-row--unlinked:hover {
    background: transparent;
}

.unlinked-flag {
    color: #ffffff40;
    font-size: 11px;
    margin-left: 6px;
}

.season-rankings-row td {
    padding: 10px 16px;
    color: #fff;
    font-size: 14px;
    vertical-align: middle;
}

.col-rank {
    width: 48px;
}

.rank-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    height: 26px;
    padding: 0 6px;
    border-radius: 4px;
    background: #ffffff14;
    color: #ffffffcc;
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 800;
    font-size: 13px;
}

.season-rankings-row.rank-1 .rank-badge {
    background: #ffd77a30;
    color: #ffd77a;
    border: 1px solid #ffd77a80;
}

.season-rankings-row.rank-2 .rank-badge {
    background: #ffffff14;
    color: #d9dbe6;
    border: 1px solid #d9dbe680;
}

.season-rankings-row.rank-3 .rank-badge {
    background: #ffffff14;
    color: #d99a66;
    border: 1px solid #d99a6680;
}

.player-cell {
    display: flex;
    align-items: center;
    gap: 10px;
}

.player-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
    background: #333;
    border: 1px solid #ffffff20;
    flex-shrink: 0;
}

.player-avatar--placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff40;
    font-size: 13px;
}

.player-name {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.score-value {
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 800;
    font-size: 16px;
    color: #ffd77a;
}

.score-flag {
    margin-left: 8px;
    color: #ff6b6b;
    font-size: 12px;
}

.col-attended {
    color: #ffffff70;
    font-size: 13px;
    white-space: nowrap;
}

.mobile .col-attended {
    display: none;
}

.mobile .season-rankings-table thead th.col-attended {
    display: none;
}
</style>
