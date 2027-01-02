import Vue from 'vue';

// Library styles load before the site's own, which override them.
import vuetify from '@/plugins/vuetify' // path to vuetify export
import 'quill/dist/quill.core.css' // import styles
import 'quill/dist/quill.snow.css' // for snow theme
import 'quill/dist/quill.bubble.css' // for bubble theme

import App from './App.vue';
import VueRouter from 'vue-router';

import routes from './routes.js';
import VueWaypoint from 'vue-waypoint'
import Multiselect from 'vue-multiselect'
import VueYouTubeEmbed from 'vue-youtube-embed'
import VueClipboard from 'vue-clipboard2'
import axios from 'axios'
import VueAxios from 'vue-axios'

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

import VTooltip from 'v-tooltip'
import VueQuillEditor from 'vue-quill-editor'
import VueGtag from "vue-gtag";


library.add(faTwitter,faDiscord,faTiktok,faYoutube,faInstagram,faTwitch,faBars)




Vue.use(VueQuillEditor, /* { default global options } */)
Vue.use(VueWaypoint)
Vue.use(VueRouter);
Vue.use(VTooltip)
Vue.component('multiselect', Multiselect)
Vue.component('font-awesome-icon', FontAwesomeIcon)
Vue.use(VueYouTubeEmbed, { global: true, componentId: "youtube-media" })
Vue.use(VueClipboard)
Vue.use(VueAxios, axios)


Vue.config.productionTip = false;

const router = new VueRouter({
  mode: 'history',
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { x: 0, y: 0 };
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

// Configuration VueAnalytics
Vue.use(VueGtag, {
  config: { id: "GTM-WPH3J5K" }
});


new Vue({
  router,
  vuetify,
  components: { App },
  render: h => h(App)
}).$mount('#app');