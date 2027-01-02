<!-- @format -->
<template>
    <div class="sign-in-prompt">
        <h1>Log in to {{ purpose }}</h1>
        <div class="actions">
            <v-btn class="log-in" rounded="pill" @click="open('login')">Log In</v-btn>
            <v-btn rounded="pill" variant="outlined" @click="open('register')">Register</v-btn>
        </div>
    </div>
</template>

<script>
import { eventbus } from '@/main';

export default {
    name: 'SignInPrompt',

    props: {
        // Finishes the sentence "Log in to …".
        purpose: {
            type: String,
            required: true,
        },
    },

    methods: {
        open(name) {
            eventbus.$emit('open:widget', { name });
        },
    },
};
</script>

<style>
.sign-in-prompt {
    max-width: 560px;
    margin: calc(var(--app-top-bar-height, 84px) + var(--app-follows-height, 78px) + 40px) auto 60px;
    padding: 40px 20px;
    text-align: center;
    background: #1c1f2a;
    border: 1px solid #2a2f3e;
    border-radius: 12px;
}

.sign-in-prompt h1 {
    margin: 0 0 24px;
    color: #fff;
    font-size: 22px;
}

.sign-in-prompt .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    justify-content: center;
}

.sign-in-prompt .log-in.v-btn {
    color: #06231a;
    background-color: #3eb489 !important;
}
</style>
