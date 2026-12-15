import type { CollectionConfig } from 'payload'
import { isAdmin, isStaffOrBot } from '../access'

/**
 * Admin overrides for the Zaviya TV videos shown on the site (15 Dec 2026). The channel RSS feed decides which videos exist;
 * a row here only hides, pins, tags or retitles one. A row whose video is not in the feed is never shown. lib/zaviya-tv.ts
 */
export const YoutubeVideos: CollectionConfig = {
  slug: 'youtube-videos',
  labels: { singular: 'YouTube video', plural: 'YouTube videos' },
  admin: {
    useAsTitle: 'videoId',
    group: 'Pipeline',
    defaultColumns: ['videoId', 'title', 'active', 'pinned', 'isShort', 'tags'],
    listSearchableFields: ['videoId', 'title'],
  },
  access: {
    read: isStaffOrBot,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'videoId', type: 'text', required: true, unique: true, index: true, admin: { description: 'The 11-character id after watch?v=' } },
    { name: 'title', type: 'text', admin: { description: 'Optional: replaces the YouTube title on the site' } },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { description: 'Untick to hide this video on the site' } },
    { name: 'pinned', type: 'checkbox', defaultValue: false, admin: { description: 'Pinned videos are picked first' } },
    { name: 'isShort', type: 'checkbox', defaultValue: false, admin: { description: 'Force-hide: this is a Short' } },
    { name: 'notShort', type: 'checkbox', defaultValue: false, admin: { description: 'Show even if the automatic check calls it a Short' } },
    { name: 'tags', type: 'text', admin: { description: 'Comma separated topic tags, e.g. saudi, middle-east, pakistan, history' } },
  ],
}
