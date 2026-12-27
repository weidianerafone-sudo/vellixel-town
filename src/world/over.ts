/** Kinds of railway that share a tile with other things. */
export const isSpan = (key: string) => /^rail\.[1-4]\.span$/.test(key);
export const isTube = (key: string) => /^rail\.[1-4]\.tube$/.test(key);
/** Has no footprint of its own: it runs above or below whatever stands there. */
export const isOver = (key: string) => key.startsWith("rail.") && key.length > 6;
