<!-- @format -->
<template>
    <div class="upload-media">
        <div v-show="showProgress">
            <div
                class="upload-progress"
                role="progressbar"
                aria-label="Upload progress"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="progress"
            >
                <div class="upload-progress-fill" :style="{ width: progress + '%' }"></div>
                <span>{{ progress }}%</span>
            </div>
        </div>
        <form>
            <v-file-input
                id="file-input"
                type="file"
                accept="video/mp4"
                placeholder="Upload Video"
                @update:model-value="handleFileChange($event)"
            />
        </form>
    </div>
</template>

<script>
import axios from 'axios';

export default {
    name: 'UploadVideo',
    emits: ['upload:video'],

    data() {
        return {
            file: null,
            cloudName: 'shuzchef',
            formData: null,
            errors: [],
            progress: 0,
            showProgress: false,
            fileContents: null,
            preset: 'video_upload',
            results: null
        };
    },
    methods: {
        handleFileChange(event) {
            this.file = event;
        },

        prepareFormData() {
            this.formData = new FormData();
            this.formData.append('upload_preset', this.preset);
            this.formData.append('file', this.fileContents);
        },

        upload() {
            let reader = new FileReader();
            reader.addEventListener(
                'load',
                function() {
                    this.fileContents = reader.result;
                    this.prepareFormData();
                    let cloudinaryUploadURL = `https://api.cloudinary.com/v1_1/${this.cloudName}/upload`;
                    let requestObj = {
                        url: cloudinaryUploadURL,
                        method: 'POST',
                        data: this.formData,
                        onUploadProgress: function(progressEvent) {
                            this.progress = Math.round(
                                (progressEvent.loaded * 100.0) / progressEvent.total
                            );
                        }.bind(this)
                    };
                    this.showProgress = true;
                    axios(requestObj)
                        .then(response => {
                            this.results = response.data;
                            this.videoUrl = response.data.secure_url;
                            this.$emit('upload:video', this.videoUrl);
                        })
                        .catch(error => {
                            this.errors.push(error);
                        })
                        .finally(() => {
                            setTimeout(
                                function() {
                                    this.showProgress = false;
                                }.bind(this),
                                1000
                            );
                        });
                }.bind(this),
                false
            );
            if (this.file && this.file.name) {
                reader.readAsDataURL(this.file);
            }
        }
    }
};
</script>
<style type="text/css">
.upload-progress {
    position: relative;
    width: 140px;
    height: 35px;
    overflow: hidden;
    background: #000;
}

.upload-progress-fill {
    height: 100%;
    background: #e8c401;
}

.upload-progress span {
    position: absolute;
    inset: 0;
    color: #fff;
    font-size: 14px;
    line-height: 35px;
    text-align: center;
    text-shadow: 0 0 3px #000, 0 0 3px #000;
}

.upload-media .submit-btn {
    display: block;
    margin: 0 auto;
}

.upload-media form .v-btn {
    background-color: #1ab097 !important;
}
</style>
