<!-- @format -->
<template>
    <div class="admin-imports">
        <div class="admin-header">
            <h1>Import channels</h1>
            <p>
                Videos from these YouTube channels are added every day. Clips the import isn't sure
                about wait on the
                <router-link to="/admin/import-review">review page</router-link>.
            </p>
        </div>

        <form v-if="allowed" class="panel" @submit.prevent="addChannel">
            <h2>Add a channel</h2>
            <v-text-field
                v-model="form.url"
                theme="dark"
                label="Channel or video link"
                placeholder="https://www.youtube.com/@TampaNeverSleeps"
            />
            <v-radio-group v-model="form.kind" theme="dark" inline label="The channel posts">
                <v-radio label="Tournament videos" value="tournaments" />
                <v-radio label="Replays" value="replays" />
                <v-radio label="Montages" value="montages" />
            </v-radio-group>
            <p class="hint">{{ kindHelp }}</p>
            <game-search
                :value="form.gameId"
                :placeholder="form.kind === 'replays' ? 'Game' : 'Any game (or choose just one)'"
                @update:game="form.gameId = $event ? $event.id : null"
            />
            <v-text-field
                v-if="form.kind === 'replays'"
                v-model="form.hint"
                theme="dark"
                label="How titles are written (optional)"
                placeholder="player1 (character) vs player2 (character)"
            />
            <v-btn type="submit" color="primary" :loading="adding" :disabled="!canAdd">
                Add channel
            </v-btn>
        </form>

        <p v-if="message" class="message" :class="{ error: failed }" role="status">{{ message }}</p>

        <loading v-if="loading" />
        <section v-if="suggested.length">
            <h2>Found on YouTube ({{ suggested.length }})</h2>
            <p class="hint">
                The daily search found these channels. Nothing is imported from them until you add
                them.
            </p>
            <div v-for="channel in suggested" :key="channel._id" class="panel channel">
                <div class="channel-details">
                    <h3>
                        <a :href="channelUrl(channel)" target="_blank" rel="noopener">{{
                            channel.Name
                        }}</a>
                    </h3>
                    <p>{{ describe(channel) }}</p>
                    <template v-if="channel.Found">
                        <p class="hint">
                            {{ channel.Found.Matching }} of its latest
                            {{ channel.Found.Checked }} videos fit, such as:
                        </p>
                        <ul class="reasons">
                            <li v-for="sample in channel.Found.Samples" :key="sample.VideoId">
                                <a
                                    :href="`https://www.youtube.com/watch?v=${sample.VideoId}`"
                                    target="_blank"
                                    rel="noopener"
                                    >{{ sample.Title }}</a
                                >
                            </li>
                        </ul>
                    </template>
                </div>
                <div class="buttons">
                    <v-btn
                        size="small"
                        color="primary"
                        :disabled="busy === channel._id"
                        @click="accept(channel)"
                    >
                        Add
                    </v-btn>
                    <v-btn size="small" :disabled="busy === channel._id" @click="ignore(channel)">
                        Ignore
                    </v-btn>
                </div>
            </div>
        </section>
        <p v-if="allowed && !added.length" class="empty">No channels added yet.</p>
        <h2 v-if="added.length">Added channels</h2>
        <div v-for="channel in added" :key="channel._id" class="panel channel">
            <div class="channel-details">
                <h3>
                    <a :href="channelUrl(channel)" target="_blank" rel="noopener">{{
                        channel.Name
                    }}</a>
                </h3>
                <p>{{ describe(channel) }}</p>
                <p class="hint">{{ lastRun(channel) }}</p>
                <p v-if="channel.LastError" class="message error">
                    The last import had a problem: {{ channel.LastError }}
                </p>
            </div>
            <div class="buttons">
                <v-btn size="small" :disabled="busy === channel._id" @click="toggle(channel)">
                    {{ channel.Enabled ? 'Pause' : 'Resume' }}
                </v-btn>
                <v-btn
                    size="small"
                    color="error"
                    :disabled="busy === channel._id"
                    @click="removeChannel(channel)"
                >
                    Remove
                </v-btn>
            </div>
        </div>
    </div>
</template>

<script>
import moment from 'moment';
import ImportsService from '@/services/imports-service';
import GameSearch from '@/components/games/game-search';
import Loading from '@/components/common/loading';

const KINDS = { tournaments: 'Tournament videos', replays: 'Replays', montages: 'Montages' };

const emptyForm = () => ({ url: '', kind: 'tournaments', gameId: null, hint: '' });

export default {
    name: 'AdminImportChannels',

    components: {
        'game-search': GameSearch,
        loading: Loading,
    },

    data() {
        return {
            channels: [],
            form: emptyForm(),
            loading: true,
            allowed: false, // only admins can load the list
            adding: false,
            busy: null,
            message: '',
            failed: false,
        };
    },

    computed: {
        canAdd() {
            return !!this.form.url.trim() && (this.form.kind !== 'replays' || !!this.form.gameId);
        },

        added() {
            return this.channels.filter((c) => c.Status !== 'suggested');
        },

        suggested() {
            const fits = (c) => (c.Found ? c.Found.Matching : 0);
            return this.channels
                .filter((c) => c.Status === 'suggested')
                .sort((a, b) => fits(b) - fits(a));
        },

        kindHelp() {
            if (this.form.kind === 'replays')
                return 'Players and characters are read from each title. Compilations are split into matches using the timestamps in their description.';
            if (this.form.kind === 'montages') {
                return 'A montage goes live by itself only if the channel is named after a player on the site. The rest wait for review.';
            }
            return 'Each video is split into matches using the timestamps in its description. Videos without timestamps are skipped, unless the title names the two players.';
        },
    },

    mounted() {
        this.load();
    },

    methods: {
        show(message, failed = false) {
            this.message = message;
            this.failed = failed;
        },

        // Runs one change, reporting the server's own explanation if it fails.
        async attempt(action, done) {
            this.show('');
            try {
                await action();
                if (done) this.show(done);
            } catch (error) {
                const data = (error.response && error.response.data) || {};
                this.show(data.message || error.message, true);
            }
        },

        async load() {
            await this.attempt(async () => {
                this.channels = (await ImportsService.getChannels()).data.channels;
                this.allowed = true;
            });
            this.loading = false;
        },

        async addChannel() {
            this.adding = true;
            await this.attempt(async () => {
                const { data } = await ImportsService.addChannel({
                    Url: this.form.url,
                    Kind: this.form.kind,
                    GameId: this.form.gameId,
                    Hint: this.form.kind === 'replays' ? this.form.hint : '',
                });
                this.form = emptyForm();
                this.channels = (await ImportsService.getChannels()).data.channels;
                this.show(
                    `${data.channel.Name} added. Its videos come in with the next daily import.`
                );
            });
            this.adding = false;
        },

        channelUrl: (channel) => `https://www.youtube.com/channel/${channel.YoutubeId}`,

        describe: (channel) =>
            `${KINDS[channel.Kind]}, ${channel.GameId ? channel.GameId.Title : 'any game'}`,

        async accept(channel) {
            this.busy = channel._id;
            await this.attempt(async () => {
                await ImportsService.acceptChannel(channel._id);
                channel.Status = 'added';
                channel.Enabled = true;
            }, `${channel.Name} added. Its videos come in with the next daily import.`);
            this.busy = null;
        },

        async ignore(channel) {
            this.busy = channel._id;
            await this.attempt(async () => {
                await ImportsService.deleteChannel(channel._id);
                this.channels = this.channels.filter((c) => c._id !== channel._id);
            }, `${channel.Name} won't be suggested again.`);
            this.busy = null;
        },

        async toggle(channel) {
            this.busy = channel._id;
            await this.attempt(async () => {
                await ImportsService.updateChannel(channel._id, { Enabled: !channel.Enabled });
                channel.Enabled = !channel.Enabled;
            });
            this.busy = null;
        },

        async removeChannel(channel) {
            if (
                !window.confirm(
                    `Stop importing ${channel.Name}? Videos already added stay on the site.`
                )
            )
                return;
            this.busy = channel._id;
            await this.attempt(async () => {
                await ImportsService.deleteChannel(channel._id);
                this.channels = this.channels.filter((c) => c._id !== channel._id);
            }, `${channel.Name} removed.`);
            this.busy = null;
        },

        lastRun(channel) {
            const state = channel.Enabled ? '' : 'Paused. ';
            if (!channel.LastRunAt) return `${state}Not imported yet.`;
            const { published = 0, held = 0, waiting = 0 } = channel.LastResult || {};
            const later = waiting ? `, ${waiting} waiting for tournament results` : '';
            return `${state}Last import ${moment(
                channel.LastRunAt
            ).fromNow()}: ${published} published, ${held} to review${later}.`;
        },
    },
};
</script>

<style src="../styles/admin-imports.css"></style>
