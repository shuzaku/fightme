<!-- @format -->
<template>
    <div class="rankings-leaderboard">
        <p class="rankings-blurb">
            Glicko-2 ratings computed from tournament sets, weighted by tournament tier and
            discounted for repeat matchups. The <span class="rd-label">±</span> range shows how
            confident the rating is; it narrows the more a player competes. The list is ordered
            by <span class="rd-label">Score</span> — the rating with that uncertainty subtracted —
            not by raw rating, so a single big upset win won't outrank a longer proven track
            record until it's backed up by more results.
            <template v-if="minRatedSets > 0">
                Players need at least
                <span class="rd-label">{{ minRatedSets }}</span> rated sets to appear here.
            </template>
            Expand any row to see the breakdown.
        </p>

        <div v-if="rows.length === 0" class="rankings-empty">
            <i class="fas fa-trophy"></i>
            <p>No ratings computed for this game yet.</p>
        </div>

        <table v-else class="rankings-table">
            <thead>
                <tr>
                    <th class="col-rank">#</th>
                    <th class="col-player">Player</th>
                    <th class="col-rating">Rating</th>
                    <th class="col-score" title="Rating minus a multiple of the ± range — this is what the list is sorted by">
                        Score
                    </th>
                    <th class="col-record">Record</th>
                    <th class="col-active">Last Active</th>
                    <th class="col-expand"></th>
                </tr>
            </thead>
            <tbody>
                <template v-for="row in rows">
                    <tr
                        :key="(row.playerId || row.rank) + '-main'"
                        class="rankings-row"
                        :class="['rank-' + row.rank, { 'is-expanded': isExpanded(row) }]"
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
                            </div>
                        </td>
                        <td class="col-rating">
                            <span class="rating-value">{{ row.rating }}</span>
                            <span class="rating-rd">± {{ row.rd }}</span>
                        </td>
                        <td class="col-score">
                            <span v-if="row.conservativeRating != null" class="score-value">
                                {{ row.conservativeRating }}
                            </span>
                            <span v-else class="score-value score-value--missing">—</span>
                            <span :class="['confidence-tag', 'confidence-tag--' + confidence(row).key]">
                                {{ confidence(row).label }}
                            </span>
                        </td>
                        <td class="col-record">
                            <span class="record-wins">{{ row.wins }}</span
                            >-<span class="record-losses">{{ row.losses }}</span>
                        </td>
                        <td class="col-active">{{ row.lastActiveLabel || '—' }}</td>
                        <td class="col-expand">
                            <button
                                class="expand-btn"
                                :aria-expanded="isExpanded(row) ? 'true' : 'false'"
                                :title="isExpanded(row) ? 'Hide breakdown' : 'Show rating breakdown'"
                                @click.stop="toggle(row)"
                            >
                                <i :class="isExpanded(row) ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
                            </button>
                        </td>
                    </tr>
                    <tr
                        v-if="isExpanded(row)"
                        :key="(row.playerId || row.rank) + '-breakdown'"
                        class="breakdown-row"
                    >
                        <td colspan="7">
                            <div class="breakdown">
                                <div class="breakdown-formula">
                                    <span class="bf-label">Sort score</span>
                                    <span class="bf-eq">
                                        <span class="bf-result">{{ row.conservativeRating != null ? row.conservativeRating : '—' }}</span>
                                        <span class="bf-op">=</span>
                                        <span class="bf-term">{{ row.rating }}</span>
                                        <span class="bf-op">−</span>
                                        <span class="bf-term">{{ kFactor(row) }}</span>
                                        <span class="bf-op">×</span>
                                        <span class="bf-term">{{ row.rd }}</span>
                                    </span>
                                    <span class="bf-legend">rating − k × uncertainty</span>
                                </div>

                                <div class="breakdown-grid">
                                    <div class="bd-item">
                                        <span class="bd-key">Glicko-2 rating</span>
                                        <span class="bd-val">{{ row.rating }}</span>
                                    </div>
                                    <div class="bd-item">
                                        <span class="bd-key">Uncertainty (RD)</span>
                                        <span class="bd-val">± {{ row.rd }}</span>
                                    </div>
                                    <div class="bd-item">
                                        <span class="bd-key">Likely range</span>
                                        <span class="bd-val">{{ row.rating - row.rd }} – {{ row.rating + row.rd }}</span>
                                    </div>
                                    <div class="bd-item">
                                        <span class="bd-key">Sets rated</span>
                                        <span class="bd-val">{{ setsRated(row) }}</span>
                                    </div>
                                    <div class="bd-item">
                                        <span class="bd-key">Record</span>
                                        <span class="bd-val">{{ row.wins }}-{{ row.losses }}{{ winRate(row) }}</span>
                                    </div>
                                    <div class="bd-item">
                                        <span class="bd-key">Volatility</span>
                                        <span class="bd-val">{{ row.volatility != null ? row.volatility.toFixed(4) : '—' }}</span>
                                    </div>
                                </div>

                                <p class="breakdown-note">{{ explanation(row) }}</p>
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

export default {
    name: 'RankingsLeaderboard',

    props: {
        rows: {
            type: Array,
            default: () => [],
        },
        // Participation floor the API applied, echoed back on the response so
        // the blurb states the real number rather than hardcoding one.
        minRatedSets: {
            type: Number,
            default: 0,
        },
    },

    data() {
        return {
            expandedKeys: [],
        };
    },

    methods: {
        rowKey(row) {
            return row.playerId || 'rank-' + row.rank;
        },

        isExpanded(row) {
            return this.expandedKeys.indexOf(this.rowKey(row)) !== -1;
        },

        toggle(row) {
            const key = this.rowKey(row);
            const i = this.expandedKeys.indexOf(key);
            if (i === -1) {
                this.expandedKeys.push(key);
            } else {
                this.expandedKeys.splice(i, 1);
            }
        },

        // k is whatever the ranking service was configured with
        // (CONSERVATIVE_RATING_K), so derive it from the stored values rather
        // than hardcoding a constant the frontend can't see.
        kFactor(row) {
            if (row.conservativeRating == null || !row.rd) return '?';
            const k = (row.rating - row.conservativeRating) / row.rd;
            if (!isFinite(k)) return '?';
            return (Math.round(k * 10) / 10).toFixed(1);
        },

        // MatchesRated is the count the rating actually consumed; wins+losses is
        // the displayed record. They can differ, so prefer the explicit field.
        setsRated(row) {
            if (row.matchesRated) return row.matchesRated;
            return (row.wins || 0) + (row.losses || 0);
        },

        winRate(row) {
            const total = (row.wins || 0) + (row.losses || 0);
            if (!total) return '';
            return ` (${Math.round(((row.wins || 0) / total) * 100)}%)`;
        },

        confidence(row) {
            const rd = row.rd || 0;
            if (rd >= 150) return { key: 'provisional', label: 'Provisional' };
            if (rd >= 80) return { key: 'settling', label: 'Settling' };
            return { key: 'established', label: 'Established' };
        },

        explanation(row) {
            const sets = this.setsRated(row);
            const c = this.confidence(row).key;
            if (c === 'provisional') {
                return `Only ${sets} rated ${sets === 1 ? 'set' : 'sets'}, so the rating is still a rough estimate — the ± ${row.rd} range is wide and pulls the sort score well below the raw rating. It will firm up as this player competes more.`;
            }
            if (c === 'settling') {
                return `${sets} rated sets in. The rating is taking shape but still carries a ± ${row.rd} margin, which discounts the sort score.`;
            }
            return `${sets} rated sets — a well-established rating. The ± ${row.rd} margin is small, so the sort score sits close to the raw rating.`;
        },

        goToPlayer(row) {
            const path = playerPagePath({ id: row.playerId, name: row.name, slug: row.slug });
            if (path) {
                this.$router.push(path);
            }
        },
    },
};
</script>

<style scoped>
.rankings-leaderboard {
    width: 100%;
}

.rankings-blurb {
    color: #ffffff70;
    font-size: 13px;
    line-height: 1.5;
    max-width: 640px;
    margin: 0 0 20px;
}

.rd-label {
    color: #3eb489;
    font-weight: 700;
}

.rankings-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 60px 20px;
    text-align: center;
}

.rankings-empty i {
    font-size: 36px;
    color: rgba(62, 180, 137, 0.3);
}

.rankings-empty p {
    color: rgba(255, 255, 255, 0.4);
    font-size: 15px;
    margin: 0;
}

.rankings-table {
    width: 100%;
    border-collapse: collapse;
    background: #14161f;
    border: 1px solid #ffffff1a;
    border-radius: 8px;
    overflow: hidden;
}

.rankings-table thead th {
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

.rankings-row {
    cursor: pointer;
    transition: background 0.15s ease;
    border-bottom: 1px solid #ffffff0f;
}

.rankings-row:last-child {
    border-bottom: none;
}

.rankings-row:hover {
    background: #1c1f2b;
}

.rankings-row td {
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

.rankings-row.rank-1 .rank-badge {
    background: #3eb48930;
    color: #ffd77a;
    border: 1px solid #ffd77a80;
}

.rankings-row.rank-2 .rank-badge {
    background: #ffffff14;
    color: #d9dbe6;
    border: 1px solid #d9dbe680;
}

.rankings-row.rank-3 .rank-badge {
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

.rating-value {
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 800;
    font-size: 16px;
    color: #3eb489;
}

.rating-rd {
    color: #ffffff50;
    font-size: 12px;
    margin-left: 6px;
}

/* ── Sort score column ─────────────────────────────────────────── */
.col-score {
    white-space: nowrap;
}

.score-value {
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 800;
    font-size: 16px;
    color: #fff;
}

.score-value--missing {
    color: #ffffff40;
}

.confidence-tag {
    display: inline-block;
    margin-left: 8px;
    padding: 1px 7px;
    border-radius: 10px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    vertical-align: middle;
}

.confidence-tag--provisional {
    background: #ff6b6b26;
    color: #ff9d9d;
    border: 1px solid #ff6b6b4d;
}

.confidence-tag--settling {
    background: #e2984c26;
    color: #f0c48a;
    border: 1px solid #e2984c4d;
}

.confidence-tag--established {
    background: #3eb4891f;
    color: #7fe0bd;
    border: 1px solid #3eb48959;
}

/* ── Expand toggle ─────────────────────────────────────────────── */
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

.rankings-row.is-expanded {
    background: #1c1f2b;
}

/* ── Breakdown panel ───────────────────────────────────────────── */
.breakdown-row td {
    padding: 0;
    background: #10121a;
    border-bottom: 1px solid #ffffff1a;
}

.breakdown {
    padding: 16px 16px 18px 62px;
}

.breakdown-formula {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 14px;
}

.bf-label {
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-weight: 700;
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #ffffff70;
}

.bf-eq {
    display: inline-flex;
    align-items: baseline;
    gap: 7px;
    font-family: 'Saira Condensed', 'Roboto', sans-serif;
    font-size: 18px;
    font-weight: 800;
}

.bf-result {
    color: #3eb489;
}

.bf-term {
    color: #fff;
}

.bf-op {
    color: #ffffff60;
    font-weight: 600;
}

.bf-legend {
    color: #ffffff45;
    font-size: 11px;
    font-style: italic;
}

.breakdown-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px 20px;
    margin-bottom: 12px;
}

.bd-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.bd-key {
    color: #ffffff60;
    font-size: 11px;
    letter-spacing: 0.03em;
    text-transform: uppercase;
}

.bd-val {
    color: #fff;
    font-size: 14px;
    font-weight: 600;
}

.breakdown-note {
    color: #ffffff70;
    font-size: 12.5px;
    line-height: 1.55;
    margin: 0;
    max-width: 720px;
}

.record-wins {
    color: #3eb489;
    font-weight: 700;
}

.record-losses {
    color: #ff6b6b;
    font-weight: 700;
}

.col-active {
    color: #ffffff70;
    font-size: 13px;
    white-space: nowrap;
}

.mobile .col-active {
    display: none;
}

.mobile .rankings-table thead th.col-active {
    display: none;
}

.mobile .breakdown {
    padding: 14px;
}

.mobile .breakdown-grid {
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
}
</style>
