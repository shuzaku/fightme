import axios, { AxiosRequestConfig } from 'axios'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '@/services/firebase'

/**
 * Resolves the API base URL to use for requests.
 * Exported so non-axios callers (e.g. `<video src>` builders that need an
 * absolute URL) can pick up the same fallback logic instead of reading
 * `import.meta.env.VUE_APP_API_URL` directly — that value is baked in at build
 * time and is `http://localhost:...` in the repo's `.env`, which would
 * otherwise leak into production bundles.
 */
export function resolveApiBaseURL(): string {
    const envUrl = import.meta.env.VUE_APP_API_URL
    const host = typeof window !== 'undefined' ? window.location.hostname : ''

    const isLiveSite =
        host === 'fighters-edge.com' ||
        host === 'www.fighters-edge.com'

    // Misconfigured production build (VUE_APP_API_URL was localhost at build time).
    if (
        isLiveSite &&
        envUrl &&
        /localhost|127\.0\.0\.1/.test(envUrl)
    ) {
        return `${window.location.origin}/api`
    }

    if (envUrl) {
        return envUrl
    }

    // Hosted app without env: assume API is reverse-proxied under /api on the same origin.
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `${window.location.origin}/api`
    }

    return 'https://fighters-edge.com/api'
}

// Firebase restores a saved login asynchronously, so `currentUser` is null for
// a moment on page load. Resolves once that has settled.
let authReady: Promise<void> | null = null

function waitForAuth(): Promise<void> {
    if (!authReady) {
        authReady = new Promise((resolve) => {
            const unsubscribe = onAuthStateChanged(auth, () => {
                unsubscribe()
                resolve()
            })
        })
    }
    return authReady
}

// Reads the server only answers in full for a signed-in user. Other reads are public
// and go out without a token, so they never wait on the login check.
const PRIVATE_READS = /^\/?(accounts\/|video-validate|matchLog|notes|noteQuery|gameplans|player-link-requests|import-channels|import-review)/

function needsToken(config: AxiosRequestConfig): boolean {
    return (config.method || 'get').toLowerCase() !== 'get' || PRIVATE_READS.test(config.url || '')
}

async function getToken(forceRefresh = false): Promise<string | null> {
    await waitForAuth()
    const user = auth.currentUser
    return user ? user.getIdToken(forceRefresh) : null
}

export default () => {
    const instance = axios.create({
        baseURL: resolveApiBaseURL(),
    })

    instance.interceptors.request.use(async (config) => {
        if (needsToken(config)) {
            const token = await getToken()
            if (token) {
                config.headers.Authorization = `Bearer ${token}`
            }
        }
        return config
    })

    instance.interceptors.response.use(
        (response) => response,
        async (error) => {
            const { response, config } = error
            const data = (response && response.data) || {}

            // The token may be stale: expired, or issued before the user
            // verified their email. Try once more with a fresh one. Plain axios
            // skips these interceptors, so this can't loop.
            if (response && (response.status === 401 || data.code === 'email_unverified')) {
                const token = await getToken(true).catch(() => null)
                if (token) {
                    return axios({
                        ...config,
                        headers: { ...config.headers, Authorization: `Bearer ${token}` },
                    }).catch(explainDenial)
                }
            }
            return explainDenial(error)
        }
    );

    return instance;
}

// Forms show `error.message`, so make it something a person can act on.
function explainDenial(error: any) {
    const { response } = error
    if (response && response.status === 401) {
        error.message = 'Please sign in to do that.'
    } else if (response && [403, 429].includes(response.status) && response.data && response.data.message) {
        error.message = response.data.message
    }
    return Promise.reject(error)
}
