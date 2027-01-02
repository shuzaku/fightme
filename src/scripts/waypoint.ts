import type { Directive } from 'vue';

export const WAYPOINT_MAP = { GOING_IN: 'in', GOING_OUT: 'out' } as const;

interface Waypoint {
    active: boolean;
    callback: (change: { el: HTMLElement; going: 'in' | 'out'; direction?: string }) => void;
    options?: IntersectionObserverInit;
}

interface Watched {
    observer?: IntersectionObserver;
    value: Waypoint;
}

const watched = new WeakMap<HTMLElement, Watched>();

/** Which way the page moved since the last change. Undefined the first time. */
function directionOf(now: DOMRect, before?: DOMRect) {
    if (!before) return undefined;
    if (now.top < before.top) return 'top';
    if (now.left > before.left) return 'right';
    if (now.top > before.top) return 'bottom';
    if (now.left < before.left) return 'left';
    return undefined;
}

function watch(el: HTMLElement, value: Waypoint) {
    const state: Watched = { value };
    watched.set(el, state);
    if (!value.active) return;

    let before: DOMRect | undefined;
    state.observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            const going = entry.isIntersecting ? WAYPOINT_MAP.GOING_IN : WAYPOINT_MAP.GOING_OUT;
            const direction = directionOf(entry.boundingClientRect, before);
            before = entry.boundingClientRect;
            state.value.callback({ el, going, direction });
        }
    }, value.options);
    state.observer.observe(el);
}

/** v-waypoint="{ active, callback, options }" calls back when the element scrolls in or out of view. */
export const waypoint: Directive<HTMLElement, Waypoint> = {
    mounted: (el, { value }) => watch(el, value),
    updated(el, { value }) {
        const state = watched.get(el);
        if (state && state.value.active === value.active && state.value.options === value.options) {
            state.value = value;
            return;
        }
        state?.observer?.disconnect();
        watch(el, value);
    },
    unmounted: (el) => watched.get(el)?.observer?.disconnect(),
};
