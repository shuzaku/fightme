<!-- @format -->
<template>
    <div class="creators-search">
        <multiselect
            v-if="!isLoading"
            v-model="selectedCreator"
            :options="creators"
            :multiple="false"
            :close-on-select="true"
            :clear-on-select="false"
            :preserve-search="true"
            :taggable="taggable"
            :placeholder="placeholder"
            label="name"
            @tag="addCreator($event)"
            @input="setCreator"
        >
            <template slot="selection" slot-scope="{ values, isOpen }">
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
    data() {
        return {
            creators: [],
            selectedCreator: null,
            isLoading: false,
            errorMessage: null,
        };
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

    beforeDestroy() {
        eventbus.$off('add:new-creator', this.getCreators);
    },

    methods: {
        async addCreator(newCreator) {
            const name = newCreator.trim();
            if (!name) return;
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
