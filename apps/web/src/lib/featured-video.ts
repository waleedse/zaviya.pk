/**
 * The Zaviya TV video promoted on the site's busiest pages (sidebar on
 * articles and daily tools, inline on results pages). Swap the entry when
 * a new video goes live; set FEATURED_VIDEO to null to hide the card.
 * Clicking opens YouTube itself so the view counts on the channel.
 */
export type FeaturedVideo = {
  id: string
  title: string
  duration: string
  channel: string
}

export const FEATURED_VIDEO: FeaturedVideo | null = {
  id: 'QT9qzBVLfR0',
  title: 'Darya-e-Sindh Ka Sona Kahan Se Aata Hai?',
  duration: '13:25',
  channel: 'Zaviya TV',
}

export function featuredVideoUrl(v: FeaturedVideo, placement: string) {
  return `https://www.youtube.com/watch?v=${v.id}&utm_source=zaviya.pk&utm_medium=${encodeURIComponent(placement)}`
}
