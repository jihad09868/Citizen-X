// Keeps track of which screens/profiles have been loaded to prevent duplicate loading animations
const loadedCache = new Set<string>();

export const hasBeenLoaded = (key: string) => loadedCache.has(key);
export const markAsLoaded = (key: string) => loadedCache.add(key);

export const clearCache = () => loadedCache.clear();
