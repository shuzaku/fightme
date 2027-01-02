<!-- @format -->
<template>
    <div>
        <!-- Twitter fills this element, so nothing else goes inside it. -->
        <div ref="tweet"></div>
        <p v-if="hasFailed">Whoops! We couldn't access this Tweet.</p>
    </div>
</template>

<script>
let loading = null;

function loadTwitterWidgets() {
    if (window.twttr && window.twttr.widgets) return Promise.resolve(window.twttr);
    if (!loading) {
        loading = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://platform.twitter.com/widgets.js';
            script.onload = () => resolve(window.twttr);
            script.onerror = () => {
                loading = null;
                script.remove();
                reject(new Error('Twitter script failed to load'));
            };
            document.head.appendChild(script);
        });
    }
    return loading;
}

export default {
    name: 'TweetEmbed',

    props: {
        id: {
            type: String,
            required: true,
        },
    },

    data() {
        return {
            hasFailed: false,
        };
    },

    watch: {
        id: 'showTweet',
    },

    mounted() {
        this.showTweet();
    },

    methods: {
        async showTweet() {
            const id = this.id;
            const holder = document.createElement('div');
            this.hasFailed = false;
            this.$refs.tweet.replaceChildren(holder);

            let embedded;
            try {
                const twttr = await loadTwitterWidgets();
                embedded = await twttr.widgets.createTweet(id, holder);
            } catch {
                embedded = null;
            }
            // A newer tweet has its own holder; only the latest may report failure.
            if (id === this.id) this.hasFailed = !embedded;
        },
    },
};
</script>
