import type { Page } from '@playwright/test';
import { SITE_URL } from './site';

// Stands in for YouTube's player: same methods, but it only shows its state.
const FAKE_YOUTUBE = `
window.YT = {
    PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 },
    Player: class {
        constructor(target, options) {
            this.events = options.events;
            this.time = (options.playerVars && options.playerVars.start) || 0;
            this.el = document.createElement('div');
            this.el.className = 'fake-youtube';
            this.el.style.cssText = 'width:' + options.width + 'px;height:' + options.height + 'px';
            this.cueVideoById(options.videoId);
            target.replaceWith(this.el);
            setTimeout(() => this.events.onReady({ target: this }), 20);
        }
        setState(name, data) {
            this.el.dataset.state = name;
            this.events.onStateChange({ target: this, data });
        }
        playVideo() { this.setState('playing', 1); }
        pauseVideo() { this.setState('paused', 2); }
        seekTo(seconds) { this.time = seconds; }
        getCurrentTime() { return this.time; }
        cueVideoById(id) { this.el.dataset.videoId = id; }
        loadVideoById(id) { this.cueVideoById(id); this.playVideo(); }
        mute() {}
        unMute() {}
        setSize() {}
        destroy() { this.el.remove(); }
    },
};
window.onYouTubeIframeAPIReady();
`;

const FAKE_TWITTER = `
window.twttr = { widgets: { createTweet: async (id, el) => {
    const tweet = document.createElement('div');
    tweet.className = 'fake-tweet';
    tweet.textContent = 'Tweet ' + id;
    el.appendChild(tweet);
    return tweet;
} } };
`;

// Buttons that are only an icon have no size, and can't be clicked, without this.
const FAKE_ICONS = `.mdi::before { content: ""; display: inline-block; width: 24px; height: 24px; }`;

const PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';

const encode = (value: object) =>
    btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

function fakeToken() {
    const now = Math.floor(Date.now() / 1000);
    return `${encode({ alg: 'none' })}.${encode({ sub: 'tester', iat: now, exp: now + 3600 })}.x`;
}

/** Cuts the page off from the internet and fakes the few services it needs. */
export async function replaceOutsideWorld(page: Page) {
    await page.route(
        (url) => url.origin !== SITE_URL,
        (route) => {
            const url = new URL(route.request().url());
            const script = (body: string) =>
                route.fulfill({ contentType: 'application/javascript', body });

            if (url.href === 'https://www.youtube.com/iframe_api') return script(FAKE_YOUTUBE);
            if (url.hostname === 'platform.twitter.com') return script(FAKE_TWITTER);
            if (url.hostname === 'identitytoolkit.googleapis.com') {
                const user = { localId: 'tester', email: 'tester@example.test' };
                if (url.pathname.endsWith(':signInWithPassword')) {
                    return route.fulfill({
                        json: { ...user, idToken: fakeToken(), refreshToken: 'fake', expiresIn: '3600' },
                    });
                }
                return route.fulfill({ json: { users: [{ ...user, emailVerified: true }] } });
            }
            if (url.pathname.endsWith('/materialdesignicons.min.css')) {
                return route.fulfill({ contentType: 'text/css', body: FAKE_ICONS });
            }
            if (route.request().resourceType() === 'image') {
                return route.fulfill({ contentType: 'image/svg+xml', body: PICTURE });
            }
            return route.abort();
        }
    );
    // The site asks its own server first and falls back to Firebase.
    await page.route(`${SITE_URL}/auth/login`, (route) => route.fulfill({ status: 404, body: '' }));
}
