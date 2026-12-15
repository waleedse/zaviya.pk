/** URL helpers for Zaviya TV, kept free of server imports so the client card can use them. */
export const ZAVIYA_TV_CHANNEL_ID = 'UCCzAybBVt3TIIgvBoSHJy8Q'
export const ZAVIYA_TV_CHANNEL_URL = `https://www.youtube.com/channel/${ZAVIYA_TV_CHANNEL_ID}`
export const thumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
