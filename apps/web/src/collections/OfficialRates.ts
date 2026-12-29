import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { adminOnlyDelete, botCanCreateUpdateNotDelete, publicRead } from '../access'
import { revalidateOfficialRates } from '../hooks/revalidate'
import { OFFICIAL_LISTS, officialRateProblems } from '../lib/official-rates'
import { PUNJAB_DAY_LIST, punjabRowsProblems } from '../lib/punjab-rates'

/** Rate lists set by a city administration, one row per city, kind and printed day (22 Dec 2026). Shown on /prices/rate-list/<city>. */
export const OfficialRates: CollectionConfig = {
  slug: 'official-rates',
  labels: { singular: 'Official rate list', plural: 'Official rate lists' },
  admin: { useAsTitle: 'label', group: 'Data', defaultColumns: ['label', 'listDate', 'issuer'] },
  access: { read: publicRead, create: botCanCreateUpdateNotDelete, update: botCanCreateUpdateNotDelete, delete: adminOnlyDelete },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (data?.items !== undefined) {
          const problems = (data.list ?? originalDoc?.list) === PUNJAB_DAY_LIST ? punjabRowsProblems(data.items) : officialRateProblems(data.items)
          if (problems.length) throw new APIError(`Rate list refused: ${problems.slice(0, 5).join('; ')}`, 400)
        }
        if (data?.city && data.list && data.listDate) data.label = `${data.city}-${data.list}-${String(data.listDate).slice(0, 10)}`
        return data
      },
    ],
    afterChange: [revalidateOfficialRates],
  },
  fields: [
    { name: 'label', type: 'text', unique: true, index: true, admin: { readOnly: true } },
    { name: 'city', type: 'text', required: true, index: true, admin: { description: 'City slug, e.g. karachi' } },
    { name: 'list', type: 'text', required: true, validate: (v: unknown) => v === PUNJAB_DAY_LIST || (OFFICIAL_LISTS as readonly unknown[]).includes(v) || `One of: ${OFFICIAL_LISTS.join(', ')}` },
    { name: 'listDate', type: 'date', required: true, index: true, admin: { description: 'The day printed on the list (saved as noon UTC)' } },
    { name: 'issuer', type: 'text', required: true, admin: { description: 'e.g. Commissioner Karachi' } },
    { name: 'sourceUrl', type: 'text', required: true, admin: { description: 'The official page or picture the numbers were read from' } },
    { name: 'items', type: 'json', required: true, admin: { description: '[{ name, nameUr, market, second, bachat, mandi, unit }] in rupees; the saved Punjab table keeps [{ division, district, prices }]' } },
  ],
}
