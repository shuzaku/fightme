<!-- @format -->
<template>
    <div class="creators-search">
        <multiselect
            v-if="!isLoading"
            ref="select"
            v-model="selectedCreator"
            :options="rankedCreators"
            :multiple="false"
            :close-on-select="true"
            :clear-on-select="false"
            :preserve-search="true"
            :taggable="taggable"
            tag-position="bottom"
            tag-placeholder="Press enter to add"
            :placeholder="placeholder"
            label="name"
            @tag="addCreator($event)"
            @update:model-value="setCreator"
            @search-change="setSearch"
        >
            <template #option="{ option }">
                <span v-if="option.isTag">Add "{{ option.label.trim() }}" as a new creator</span>
                <span v-else>{{ option.name }}</span>
            </template>
            <template #selection="{ values, isOpen }">
                <span v-if="values.length &amp;&amp; !isOpen" class="multiselect__single">
                    Select Creator
                </span>
            </template>
        </multiselect>
        <div v-if="errorMessage" class="creators-search-error">{{ errorMessage }}</div>
    </div>
</template>

<script>
import CreatorsService from '@/services/creators-service';
import { eventbus } from '@/main';

const normalize = (name) => String(name || '').trim().toLowerCase();

export default {
    name: 'CreatorsSearch',
    props: {
        creator: {
            type: Number,
            default: null,
        },
        value: {
            type: String,
            default: null,
        },
        taggable: {
            type: Boolean,
            default: true,
        },
        placeholder: {
            type: String,
            default: 'Search or add a Creator',
        },
    },

    emits: ['update:creator'],
    data() {
        return {
            creators: [],
            selectedCreator: null,
            isLoading: false,
            errorMessage: null,
            search: '',
        };
    },

    computed: {
        // Enter picks the first match, so the closest name goes first.
        rankedCreators() {
            const search = normalize(this.search);
            if (!search) return this.creators;
            const exact = [];
            const starting = [];
            const others = [];
            this.creators.forEach((creator) => {
                const name = normalize(creator.name);
                if (name === search) exact.push(creator);
                else if (name.startsWith(search)) starting.push(creator);
                else others.push(creator);
            });
            return [...exact, ...starting, ...others];
        },
    },

    watch: {
        // Keeps the box in step with the form, such as when it clears after saving.
        value() {
            this.showValue();
        },
    },

    mounted() {
        this.getCreators();
    },

    created() {
        eventbus.$on('add:new-creator', this.getCreators);
    },

    beforeUnmount() {
        eventbus.$off('add:new-creator', this.getCreators);
    },

    methods: {
        async addCreator(newCreator) {
            const name = newCreator.trim();
            if (!name) return;
            const existing = this.creators.find((c) => normalize(c.name) === normalize(name));
            if (existing) {
                this.selectedCreator = existing;
                this.setCreator();
                return;
            }
            this.errorMessage = null;
            this.isLoading = true;
            try {
                const response = await CreatorsService.addCreator({ Name: name });
                this.selectedCreator = { id: response.data.id, name };
                this.setCreator();
                // Every creator search reloads its list, this one included.
                eventbus.$emit('add:new-creator');
            } catch (e) {
                this.errorMessage = 'Failed to add creator. Please try again.';
                this.isLoading = false;
            }
        },

        async getCreators() {
            this.isLoading = true;
            this.search = '';
            const response = await CreatorsService.fetchCreators();
            this.creators = response.data.creators.map((creator) => {
                return {
                    id: creator._id,
                    name: creator.Name,
                    logo: creator.LogoUrl,
                    youtubeId: creator.YoutubeId,
                    youtubeChannel: creator.YoutubeUrl,
                };
            });

            if (this.value) this.showValue();

            this.isLoading = false;
        },

        // As the list narrows, the highlight can be left on the last row, which adds
        // a new creator. Every search starts from the first match instead.
        setSearch(search) {
            this.search = search;
            this.$nextTick(() => {
                if (this.$refs.select) this.$refs.select.pointer = 0;
            });
        },

        showValue() {
            const current = this.selectedCreator;
            if (current && current.id === this.value) return;
            this.selectedCreator = this.creators.find((creator) => creator.id === this.value) || null;
        },

        setCreator() {
            this.errorMessage = null;
            this.$emit('update:creator', this.selectedCreator);
        },
    },
};
</script>

<style scoped>
.creators-search-error {
    color: #ff5252;
    font-size: 13px;
}
</style>
