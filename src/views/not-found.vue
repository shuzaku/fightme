<!-- @format -->
<template>
    <div class="not-found">
        <img
            class="not-found-logo"
            src="https://res.cloudinary.com/shuzchef/image/upload/v1759458070/cjee1o9a0mtpnmcudhfl.png"
            alt=""
        />
        <h1>Page not found</h1>
        <p>This page doesn't exist or has moved. Try searching for what you wanted.</p>
        <general-search />
        <nav aria-label="Popular pages">
            <router-link to="/">Home</router-link>
            <router-link to="/tournaments">Tournaments</router-link>
            <router-link to="/players">Players</router-link>
        </nav>
    </div>
</template>

<script>
import GeneralSearch from '@/components/common/general-search';

export default {
    name: 'NotFound',

    components: {
        'general-search': GeneralSearch,
    },

    // The server answers every address with the same page, so tell search
    // engines not to list the ones that don't exist.
    mounted() {
        this.robotsTag = document.createElement('meta');
        this.robotsTag.name = 'robots';
        this.robotsTag.content = 'noindex';
        document.head.appendChild(this.robotsTag);
    },

    beforeDestroy() {
        this.robotsTag.remove();
    },
};
</script>

<style>
.not-found {
    max-width: 560px;
    margin: 0 auto;
    padding: 200px 20px 80px; /* clears the fixed top bars */
    color: #fff;
    text-align: center;
}

.not-found .not-found-logo {
    width: 110px;
}

.not-found h1 {
    margin: 16px 0 8px;
    font-size: 36px;
    line-height: 1.2;
}

.not-found p {
    margin-bottom: 24px;
    color: #b8b8c4;
}

.not-found .general-search {
    max-width: 420px;
    margin: 0 auto;
}

.not-found nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 24px;
    margin-top: 24px;
}

.not-found nav a {
    padding: 8px 0;
    color: #3eb489;
}
</style>
