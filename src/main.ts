import { createApp } from 'vue';

// Library styles load before the site's own, which override them.
import vuetify from '@/plugins/vuetify' // path to vuetify export
import 'quill/dist/quill.core.css' // import styles
import 'quill/dist/quill.snow.css' // for snow theme

import App from './App.vue';
import { createRouter, createWebHistory } from 'vue-router';

import routes from './routes.js';
import { waypoint, WAYPOINT_MAP } from '@/scripts/waypoint'
import Multiselect from 'vue-multiselect'
import YoutubePlayer from '@/components/media-player/youtube-player.vue'

import AuthService from '@/services/auth-service'
import { setPageTitle, setCanonicalForRoute } from '@/services/og-meta-service'

import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faDiscord } from '@fortawesome/free-brands-svg-icons'
import { faTwitter } from '@fortawesome/free-brands-svg-icons'
import { faTiktok } from '@fortawesome/free-brands-svg-icons'
import {faYoutube} from '@fortawesome/free-brands-svg-icons'
import {faInstagram} from '@fortawesome/free-brands-svg-icons'
import {faTwitch} from '@fortawesome/free-brands-svg-icons'
import { faBars } from '@fortawesome/free-solid-svg-icons'

import { createGtag } from "vue-gtag";


library.add(faTwitter,faDiscord,faTiktok,faYoutube,faInstagram,faTwitch,faBars)


const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { left: 0, top: 0 };
    }
  }
});

export { eventbus } from '@/scripts/event-bus';

// Apply static route meta + full OG tags. Dynamic pages call setOgMeta/setPageTitle themselves.
router.afterEach((to) => {
    const meta = to.meta as Record<string, any>;

    // Always keep the canonical in sync with the navigated path (strips query params & hash)
    setCanonicalForRoute(to.path);

    if (meta && meta.title) {
        // setPageTitle sets title, description, og:*, twitter:*, canonical — all in one call
        setPageTitle(meta.title as string, meta.description as string | undefined);
    }
});

// Initialize authentication service
AuthService.initializeAuth();

const app = createApp(App);

app.use(router);
app.use(vuetify);
app.use(createGtag({ tagId: "GTM-WPH3J5K" }));

app.directive('waypoint', waypoint);
app.config.globalProperties.$waypointMap = WAYPOINT_MAP;

app.component('multiselect', Multiselect)
app.component('font-awesome-icon', FontAwesomeIcon)
app.component('youtube-media', YoutubePlayer)

// Pages read the address as soon as they open, so wait until the router knows it.
router.isReady().then(() => app.mount('#root'));
