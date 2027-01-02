<!-- @format -->
<template>
    <div class="edit-tournament-details">
        <h1>Edit Tournament</h1>
        <div v-if="isLoading" class="loading-msg">Loading...</div>
        <!-- Without the loaded values a save would blank the whole record. -->
        <div v-else-if="!original" class="error-msg">{{ errorMessage }}</div>
        <div v-else class="form">
            <div v-if="form.Image" class="tourney-img-preview">
                <img :src="form.Image" class="tourney-img" :alt="form.Name" />
            </div>

            <h3 class="section-label">Details</h3>
            <v-text-field v-model="form.Name" theme="dark" type="text" label="Name" />
            <div class="field-row">
                <v-text-field v-model="form.EventDate" theme="dark" type="date" label="Event date" />
                <v-text-field v-model="form.EndDate" theme="dark" type="date" label="End date" />
            </div>
            <v-text-field v-model="form.Location" theme="dark" type="text" label="Location" />
            <div class="field-row">
                <v-text-field v-model.number="form.Tier" theme="dark" type="number" label="Tier (1-5)" />
                <v-text-field v-model.number="form.EntrantCount" theme="dark" type="number" label="Entrant count" />
                <v-text-field v-model.number="form.PrizePool" theme="dark" type="number" label="Prize pool (USD)" />
            </div>
            <v-text-field v-model="form.Image" theme="dark" type="text" label="Image URL" />
            <v-text-field v-model="form.BracketUrl" theme="dark" type="text" label="Bracket URL" />

            <h3 class="section-label">Game</h3>
            <p class="hint">
                Tournaments ingested from Liquipedia/start.gg represent a single game. The older
                multi-game records use the Games list instead.
            </p>
            <v-select
                v-model="form.GameId"
                :items="gameOptions"
                item-title="title"
                item-value="id"
                label="Game"
                clearable
                theme="dark"
                variant="outlined"
                density="compact"
                hide-details
                class="mb-4"
            />

            <h3 class="section-label">Ingestion</h3>
            <p class="hint">
                Clearing the start.gg id and setting status back to <code>unmatched</code> lets the
                Liquipedia backfill re-import this tournament — useful when it was matched to the
                wrong event (a Last Chance Qualifier, for example).
            </p>
            <v-text-field v-model="form.LiquipediaUrl" theme="dark" type="text" label="Liquipedia URL" />
            <v-text-field v-model="form.LiquipediaPageTitle" theme="dark" type="text" label="Liquipedia page title" />
            <div class="field-row">
                <v-text-field v-model="form.StartggId" theme="dark" type="number" label="start.gg tournament id" />
                <v-text-field v-model="form.StartggEventId" theme="dark" type="number" label="start.gg event id" />
            </div>
            <v-text-field v-model="form.StartggSlug" theme="dark" type="text" label="start.gg slug" />
            <v-select
                v-model="form.SyncStatus"
                :items="syncStatuses"
                label="Sync status"
                clearable
                theme="dark"
                variant="outlined"
                density="compact"
                hide-details
                class="mb-4"
            />

            <div v-if="errorMessage" class="error-msg">{{ errorMessage }}</div>
            <div v-if="successMessage" class="success-msg">{{ successMessage }}</div>

            <v-btn class="submit-btn" rounded="pill" :loading="isSaving" @click="save()">Save Changes</v-btn>
        </div>
    </div>
</template>

<script>
import { eventbus } from '@/main';
import TournamentsService from '@/services/tournaments-service';
import GamesService from '@/services/games-service';

// Mirrors the enum on the Tournaments model.
const SYNC_STATUSES = ['discovered', 'matched', 'unmatched', 'synced', 'liquipedia-synced', 'error'];

export default {
    name: 'EditTournamentDetails',

    props: {
        tournamentId: {
            type: String,
            default: null,
        },
    },

    data() {
        return {
            isLoading: true,
            isSaving: false,
            errorMessage: null,
            successMessage: null,
            syncStatuses: SYNC_STATUSES,
            gameOptions: [],
            original: null,
            form: {
                Name: '', EventDate: '', EndDate: '', Location: '', Tier: null,
                EntrantCount: null, PrizePool: null, Image: '', BracketUrl: '',
                GameId: null, LiquipediaUrl: '', LiquipediaPageTitle: '',
                StartggId: null, StartggEventId: null, StartggSlug: '', SyncStatus: null,
            },
        };
    },

    created() {
        this.loadGames();
        if (this.tournamentId) this.fetch();
    },

    methods: {
        // <input type="date"> needs YYYY-MM-DD; the API returns ISO timestamps.
        toDateInput(value) {
            if (!value) return '';
            const d = new Date(value);
            return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
        },

        async loadGames() {
            try {
                const res = await GamesService.fetchGames();
                this.gameOptions = (res.data.games || [])
                    .map((g) => ({ id: g._id, title: g.Title }))
                    .sort((a, b) => String(a.title).localeCompare(String(b.title)));
            } catch (e) {
                // A missing game list shouldn't block editing everything else.
                this.gameOptions = [];
            }
        },

        async fetch() {
            this.isLoading = true;
            try {
                const res = await TournamentsService.getTournament({ id: this.tournamentId });
                const t = res.data.tournament || res.data || {};

                this.form = {
                    Name: t.Name || '',
                    EventDate: this.toDateInput(t.EventDate),
                    EndDate: this.toDateInput(t.EndDate),
                    Location: t.Location || '',
                    Tier: t.Tier != null ? t.Tier : null,
                    EntrantCount: t.EntrantCount != null ? t.EntrantCount : null,
                    PrizePool: t.PrizePool != null ? t.PrizePool : null,
                    Image: t.Image || t.LogoUrl || '',
                    BracketUrl: t.BracketUrl || '',
                    GameId: t.GameId ? String(t.GameId) : null,
                    LiquipediaUrl: t.LiquipediaUrl || '',
                    LiquipediaPageTitle: t.LiquipediaPageTitle || '',
                    StartggId: t.StartggId != null ? t.StartggId : null,
                    StartggEventId: t.StartggEventId != null ? t.StartggEventId : null,
                    StartggSlug: t.StartggSlug || '',
                    SyncStatus: t.SyncStatus || null,
                };
                this.original = { ...this.form };
            } catch (e) {
                this.errorMessage = 'Failed to load tournament.';
            }
            this.isLoading = false;
        },

        async save() {
            this.errorMessage = null;
            this.successMessage = null;
            this.isSaving = true;
            try {
                // Send only what was edited: the date inputs drop the time of
                // day, so sending an untouched date would reset it to midnight.
                // A cleared field goes out as '', which clears it server-side.
                const saved = { ...this.form };
                const changes = {};
                Object.keys(saved).forEach((key) => {
                    if (saved[key] !== this.original[key]) {
                        changes[key] = saved[key] == null ? '' : saved[key];
                    }
                });
                if (Object.keys(changes).length === 0) {
                    this.successMessage = 'No changes to save.';
                    this.isSaving = false;
                    return;
                }
                await TournamentsService.updateTournament({ id: this.tournamentId, ...changes });
                this.original = saved;
                this.successMessage = 'Tournament updated.';
                eventbus.$emit('tournament:updated', this.tournamentId);
            } catch (e) {
                const msg = (e && e.response && e.response.data && e.response.data.error) || (e && e.message);
                this.errorMessage = msg ? `Failed to save: ${msg}` : 'Failed to save changes.';
            }
            this.isSaving = false;
        },
    },
};
</script>

<style scoped>
.edit-tournament-details h1 {
    color: #fff;
    font-size: 24px;
    margin-bottom: 16px;
}

.edit-tournament-details .section-label {
    color: #3eb489;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin: 18px 0 4px;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.edit-tournament-details .hint {
    color: rgba(255, 255, 255, 0.45);
    font-size: 12.5px;
    line-height: 1.5;
    margin-bottom: 10px;
}

.edit-tournament-details .hint code {
    background: rgba(255, 255, 255, 0.1);
    padding: 1px 5px;
    border-radius: 3px;
    color: #3eb489;
}

.edit-tournament-details .field-row {
    display: flex;
    gap: 12px;
}

.edit-tournament-details .field-row > * {
    flex: 1;
}

.edit-tournament-details .tourney-img-preview {
    text-align: center;
    margin-bottom: 12px;
}

.edit-tournament-details .tourney-img {
    max-height: 90px;
    max-width: 100%;
    object-fit: contain;
}

.edit-tournament-details .error-msg {
    color: #ff6b6b;
    margin: 10px 0;
    font-size: 14px;
}

.edit-tournament-details .success-msg {
    color: #3eb489;
    margin: 10px 0;
    font-size: 14px;
}

.edit-tournament-details .submit-btn {
    background: #3eb489 !important;
    color: #06231a !important;
    font-weight: 700;
    margin-top: 12px;
}

.edit-tournament-details .loading-msg {
    color: rgba(255, 255, 255, 0.6);
}
</style>
