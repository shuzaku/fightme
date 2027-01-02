type Handler = (...args: any[]) => unknown;

const handlers = new Map<string, Handler[]>();

/**
 * Site-wide events. Keeps the method names of the Vue instance it replaced,
 * because Vue 3 instances no longer have `$on` and `$off`.
 */
export const eventbus = {
    $on(event: string, handler: Handler): void {
        handlers.set(event, [...(handlers.get(event) || []), handler]);
    },

    // The handler is required: leaving it out used to remove every component's listeners.
    $off(event: string, handler: Handler): void {
        const list = handlers.get(event) || [];
        const index = list.lastIndexOf(handler);
        if (index !== -1) handlers.set(event, list.filter((_, i) => i !== index));
    },

    $emit(event: string, ...args: any[]): void {
        // One failing listener must not stop the others.
        for (const handler of handlers.get(event) || []) {
            try {
                handler(...args);
            } catch (error) {
                console.error(`Error in "${event}" listener:`, error);
            }
        }
    },
};
