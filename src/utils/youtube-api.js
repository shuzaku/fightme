let loading = null;

// Loads YouTube's player script the first time a player needs it.
export function loadYoutubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (!loading) {
        loading = new Promise((resolve, reject) => {
            window.onYouTubeIframeAPIReady = () => resolve(window.YT);
            const script = document.createElement('script');
            script.src = 'https://www.youtube.com/iframe_api';
            script.onerror = () => {
                // Let the next player try again.
                loading = null;
                script.remove();
                reject(new Error('YouTube player script failed to load'));
            };
            document.head.appendChild(script);
        });
    }
    return loading;
}
