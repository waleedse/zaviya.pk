import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { sql } from '@payloadcms/db-postgres'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Articles } from './collections/Articles'
import { Categories } from './collections/Categories'
import { Tags } from './collections/Tags'
import { Authors } from './collections/Authors'
import { Pages } from './collections/Pages'
import { DataPages } from './collections/DataPages'
import { DataPoints } from './collections/DataPoints'
import { Sources } from './collections/Sources'
import { SourceItems } from './collections/SourceItems'
import { StoryClusters } from './collections/StoryClusters'
import { ReviewQueue } from './collections/ReviewQueue'
import { SocialPosts } from './collections/SocialPosts'
import { AuditLog } from './collections/AuditLog'
import { PromptVersions } from './collections/PromptVersions'
import { MetricsDaily } from './collections/MetricsDaily'
import { PushSubscriptions } from './collections/PushSubscriptions'
import { PhoneBrands } from './collections/PhoneBrands'
import { Phones } from './collections/Phones'
import { Appliances } from './collections/Appliances'
import { StoreOffers } from './collections/StoreOffers'
import { PriceDemand } from './collections/PriceDemand'
import { YoutubeVideos } from './collections/YoutubeVideos'
import { OfficialRates } from './collections/OfficialRates'
import { ResultBoards } from './collections/ResultBoards'
import { ResultExams } from './collections/ResultExams'
import { VacationNotices } from './collections/VacationNotices'
import { SchoolClosures } from './collections/SchoolClosures'
import { Settings } from './globals/Settings'
import { FrontPage } from './globals/FrontPage'
import { pipelineEndpointsExport } from './endpoints/pipeline'
import { ANALYTICS_DDL } from './lib/analytics'
import { NEWSLETTER_DDL } from './lib/newsletter'
import { ensureBootstrapCategories } from './lib/category-bootstrap'
import { ensureBootstrapSources } from './lib/source-bootstrap'
import { ensureResultsSeed } from './lib/results-seed'
import { LEARNING_DDL } from './lib/learning'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const r2Enabled =
  Boolean(process.env.R2_ACCOUNT_ID) &&
  Boolean(process.env.R2_ACCESS_KEY_ID) &&
  Boolean(process.env.R2_SECRET_ACCESS_KEY) &&
  Boolean(process.env.R2_BUCKET)

const plugins = r2Enabled
  ? [
      s3Storage({
        collections: { media: true },
        bucket: process.env.R2_BUCKET!,
        config: {
          credentials: {
            accessKeyId: process.env.R2_ACCESS_KEY_ID!,
            secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
          },
          region: 'auto',
          endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        },
      }),
    ]
  : []

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      title: 'Zaviya Admin',
    },
    components: {
      beforeDashboard: ['/components/admin/ControlRoom#ControlRoom', '/components/admin/SearchStatus#SearchStatus'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    Articles,
    Categories,
    Tags,
    Authors,
    Pages,
    DataPages,
    DataPoints,
    Sources,
    SourceItems,
    StoryClusters,
    ReviewQueue,
    SocialPosts,
    AuditLog,
    PromptVersions,
    MetricsDaily,
    PushSubscriptions,
    PhoneBrands,
    Phones,
    Appliances,
    StoreOffers,
    PriceDemand,
    ResultBoards,
    ResultExams,
    VacationNotices,
    SchoolClosures,
    YoutubeVideos,
    OfficialRates,
  ],
  globals: [Settings, FrontPage],
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'اردو', code: 'ur', rtl: true },
    ],
    defaultLocale: 'en',
    fallback: false,
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
      // ZAV-169: fail fast instead of queueing forever. A request waits at most 15 s for a free connection,
      // and no single statement may run longer than 2 minutes (it would hold a pool slot while the API hangs).
      // `next build` pre-renders pages against the live DB while the worker and video service are busy: it may wait longer.
      connectionTimeoutMillis: process.env.NEXT_PHASE === 'phase-production-build' ? 120_000 : 15_000,
      idleTimeoutMillis: 30_000,
      statement_timeout: 120_000,
    },
    // Keep false: onInit owns the pgvector `embedding` column; Drizzle push
    // would otherwise prompt to drop it and hang the non-interactive server.
    push: process.env.PAYLOAD_DATABASE_PUSH === 'true',
    // Production applies pending migrations on boot (not during `next build`, whose parallel
    // page workers would race each other). After changing a collection:
    //   pnpm --filter @zaviya/web payload migrate:create <name>
    prodMigrations: process.env.NEXT_PHASE === 'phase-production-build' ? undefined : migrations,
  }),
  sharp,
  plugins,
  endpoints: pipelineEndpointsExport,
  onInit: async (payload) => {
    try {
      const drizzle = payload.db.drizzle
      await drizzle.execute(sql`CREATE EXTENSION IF NOT EXISTS vector`)
      await drizzle.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`)

      await drizzle.execute(sql`
        DO $$ BEGIN
          ALTER TABLE source_items ADD COLUMN embedding vector(768);
        EXCEPTION
          WHEN duplicate_column THEN NULL;
        END $$
      `)

      // Which embedding model made each vector: only same-model vectors are compared (cluster-match). Rows that
      // predate the tag (NULL) came from Cloudflare bge; cluster-match reads NULL as that model (idempotent, additive, no migration).
      await drizzle.execute(sql`ALTER TABLE source_items ADD COLUMN IF NOT EXISTS embedding_model text`)

      await drizzle.execute(sql`ALTER TYPE enum_sources_type ADD VALUE IF NOT EXISTS 'instagram'`)
      // ZAV-201: new category slugs are added to the select enum here (additive, idempotent), no migration
      await drizzle.execute(sql`ALTER TYPE enum_categories_slug ADD VALUE IF NOT EXISTS 'sports'`)
      for (const stmt of [...ANALYTICS_DDL, ...LEARNING_DDL, ...NEWSLETTER_DDL]) await drizzle.execute(stmt)

      try {
        const made = await ensureBootstrapCategories(payload)
        if (made.length) payload.logger.info({ made }, 'bootstrap categories created')
      } catch (err) {
        payload.logger.error({ err }, 'bootstrap categories failed (retried on next boot)')
      }

      try {
        const made = await ensureBootstrapSources(payload)
        if (made.length) payload.logger.info({ made }, 'bootstrap sources created')
      } catch (err) {
        payload.logger.error({ err }, 'bootstrap sources failed (retried on next boot)')
      }

      try {
        const made = await ensureResultsSeed(payload)
        if (made.length) payload.logger.info({ made }, 'results/vacation seed created')
      } catch (err) {
        payload.logger.error({ err }, 'results seed failed (retried on next boot)')
      }

      await drizzle.execute(sql`
        CREATE INDEX IF NOT EXISTS source_items_embedding_hnsw_idx
        ON source_items USING hnsw (embedding vector_cosine_ops)
      `)

      await drizzle.execute(sql`
        CREATE INDEX IF NOT EXISTS articles_locales_title_trgm_idx
        ON articles_locales USING gin (title gin_trgm_ops)
      `)
    } catch (err) {
      payload.logger.error({ err }, 'onInit vector/trgm setup failed (may retry on next boot)')
    }
  },
})
