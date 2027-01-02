<!-- @format -->
<template>
    <div class="edit-creator">
        <h1>Edit Creator</h1>
        <creator-search
            v-if="!creatorId"
            :taggable="false"
            placeholder="Search for a Creator"
            @update:creator="selectCreator"
        />
        <div v-else-if="isLoading" class="loading-msg">Loading...</div>
        <div v-else class="form">
            <template v-if="creator">
                <div v-if="creator.logoUrl" class="logo-preview">
                    <img :src="creator.logoUrl" class="logo-img" />
                    <v-btn size="small" @click="creator.logoUrl = ''">Remove</v-btn>
                </div>
                <v-text-field v-model="creator.name" theme="dark" type="text" label="Creator Name" />
                <v-text-field v-model="creator.logoUrl" theme="dark" type="text" label="Logo URL" />
                <v-text-field v-model="creator.youtubeUrl" theme="dark" type="text" label="YouTube Channel" />
            </template>

            <div v-if="errorMessage" class="error-msg">{{ errorMessage }}</div>
            <div v-if="successMessage" class="success-msg">{{ successMessage }}</div>

            <v-btn
                v-if="creator"
                class="submit-btn"
                rounded="pill"
                :loading="isSaving"
                @click="saveCreator()"
            >
                Save Changes
            </v-btn>
            <v-btn class="submit-btn" rounded="pill" :disabled="isSaving" @click="selectCreator(null)">
                Choose Another Creator
            </v-btn>
        </div>
    </div>
</template>

<script>
import CreatorsService from '@/services/creators-service';
import CreatorSearch from '@/components/content-creator/creator-search';

export default {
    name: 'EditCreator',

    components: {
        'creator-search': CreatorSearch,
    },

    data() {
        return {
            creatorId: null,
            creator: null,
            isLoading: false,
            isSaving: false,
            errorMessage: null,
            successMessage: null,
        };
    },

    methods: {
        selectCreator(selected) {
            this.creatorId = selected ? selected.id : null;
            this.creator = null;
            this.errorMessage = null;
            this.successMessage = null;
            if (this.creatorId) this.fetchCreator();
        },

        async fetchCreator() {
            this.isLoading = true;
            try {
                const { data } = await CreatorsService.getCreator({ id: this.creatorId });
                // A creator that no longer exists comes back empty.
                if (!data) throw new Error('Creator not found');
                this.creator = {
                    name: data.Name || '',
                    logoUrl: data.LogoUrl || '',
                    youtubeUrl: data.YoutubeUrl || '',
                };
            } catch (e) {
                this.errorMessage = 'Failed to load creator data.';
            }
            this.isLoading = false;
        },

        async saveCreator() {
            this.errorMessage = null;
            this.successMessage = null;
            if (!this.creator.name.trim()) {
                this.errorMessage = 'Please enter a name.';
                return;
            }
            this.isSaving = true;
            try {
                await CreatorsService.updateCreator({
                    id: this.creatorId,
                    Name: this.creator.name.trim(),
                    LogoUrl: this.creator.logoUrl.trim(),
                    YoutubeUrl: this.creator.youtubeUrl.trim(),
                });
                this.successMessage = 'Creator updated successfully!';
            } catch (e) {
                this.errorMessage = 'Failed to save changes.';
            }
            this.isSaving = false;
        },
    },
};
</script>

<style scoped>
.edit-creator h1 {
    color: #fff;
    margin-bottom: 20px;
}
.edit-creator .form {
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.edit-creator .logo-preview {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
}
.edit-creator .logo-img {
    max-width: 120px;
    height: auto;
}
.edit-creator .submit-btn {
    margin-top: 16px;
}
.edit-creator .error-msg {
    color: #ff5252;
    font-size: 13px;
}
.edit-creator .success-msg {
    color: #3eb489;
    font-size: 13px;
}
.edit-creator .loading-msg {
    color: #fff;
}
</style>
