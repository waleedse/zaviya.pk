import * as migration_20261011_162439_initial from './20261011_162439_initial';
import * as migration_20261011_191032_r2_object_key from './20261011_191032_r2_object_key';
import * as migration_20261011_210826_media_alt_nullable from './20261011_210826_media_alt_nullable';
import * as migration_20261012_200348_add_ai_category from './20261012_200348_add_ai_category';
import * as migration_20261015_220642_front_page_plan from './20261015_220642_front_page_plan';
import * as migration_20261103_192624_mobile_prices from './20261103_192624_mobile_prices';
import * as migration_20261104_043222_results_vacations_closures from './20261104_043222_results_vacations_closures';
import * as migration_20261105_064505_appliance_prices from './20261105_064505_appliance_prices';
import * as migration_20261105_222249_price_engine from './20261105_222249_price_engine';
import * as migration_20261111_201829_youtube_social_posts from './20261111_201829_youtube_social_posts';
import * as migration_20261122_030000_search_rekey from './20261122_030000_search_rekey';
import * as migration_20261126_120000_product_pages from './20261126_120000_product_pages';
import * as migration_20261202_220000_results_watch from './20261202_220000_results_watch';
import * as migration_20261205_130000_offers_title_trgm from './20261205_130000_offers_title_trgm';
import * as migration_20261212_200000_seo_gone from './20261212_200000_seo_gone';
import * as migration_20261215_120000_youtube_videos from './20261215_120000_youtube_videos';
import * as migration_20261222_040000_official_rates from './20261222_040000_official_rates';
import * as migration_20261122_010000_search_rules_version from './20261122_010000_search_rules_version';
import * as migration_20261121_230000_search_recategorize from './20261121_230000_search_recategorize';
import * as migration_20261121_210000_search_category from './20261121_210000_search_category';
import * as migration_20261121_180000_search_hosts from './20261121_180000_search_hosts';
import * as migration_20261121_120000_product_search from './20261121_120000_product_search';
import * as migration_20261115_190000_store_offers from './20261115_190000_store_offers';

export const migrations = [
  {
    up: migration_20261011_162439_initial.up,
    down: migration_20261011_162439_initial.down,
    name: '20261011_162439_initial',
  },
  {
    up: migration_20261011_191032_r2_object_key.up,
    down: migration_20261011_191032_r2_object_key.down,
    name: '20261011_191032_r2_object_key',
  },
  {
    up: migration_20261011_210826_media_alt_nullable.up,
    down: migration_20261011_210826_media_alt_nullable.down,
    name: '20261011_210826_media_alt_nullable',
  },
  {
    up: migration_20261012_200348_add_ai_category.up,
    down: migration_20261012_200348_add_ai_category.down,
    name: '20261012_200348_add_ai_category',
  },
  {
    up: migration_20261015_220642_front_page_plan.up,
    down: migration_20261015_220642_front_page_plan.down,
    name: '20261015_220642_front_page_plan',
  },
  {
    up: migration_20261103_192624_mobile_prices.up,
    down: migration_20261103_192624_mobile_prices.down,
    name: '20261103_192624_mobile_prices',
  },
  {
    up: migration_20261104_043222_results_vacations_closures.up,
    down: migration_20261104_043222_results_vacations_closures.down,
    name: '20261104_043222_results_vacations_closures',
  },
  {
    up: migration_20261105_064505_appliance_prices.up,
    down: migration_20261105_064505_appliance_prices.down,
    name: '20261105_064505_appliance_prices',
  },
  {
    up: migration_20261105_222249_price_engine.up,
    down: migration_20261105_222249_price_engine.down,
    name: '20261105_222249_price_engine',
  },
  {
    up: migration_20261111_201829_youtube_social_posts.up,
    down: migration_20261111_201829_youtube_social_posts.down,
    name: '20261111_201829_youtube_social_posts'
  },
  {
    up: migration_20261115_190000_store_offers.up,
    down: migration_20261115_190000_store_offers.down,
    name: '20261115_190000_store_offers',
  },
  {
    up: migration_20261121_120000_product_search.up,
    down: migration_20261121_120000_product_search.down,
    name: '20261121_120000_product_search',
  },
  {
    up: migration_20261121_180000_search_hosts.up,
    down: migration_20261121_180000_search_hosts.down,
    name: '20261121_180000_search_hosts',
  },
  {
    up: migration_20261121_210000_search_category.up,
    down: migration_20261121_210000_search_category.down,
    name: '20261121_210000_search_category',
  },
  {
    up: migration_20261121_230000_search_recategorize.up,
    down: migration_20261121_230000_search_recategorize.down,
    name: '20261121_230000_search_recategorize',
  },
  {
    up: migration_20261122_010000_search_rules_version.up,
    down: migration_20261122_010000_search_rules_version.down,
    name: '20261122_010000_search_rules_version',
  },
  {
    up: migration_20261122_030000_search_rekey.up,
    down: migration_20261122_030000_search_rekey.down,
    name: '20261122_030000_search_rekey',
  },
  {
    up: migration_20261126_120000_product_pages.up,
    down: migration_20261126_120000_product_pages.down,
    name: '20261126_120000_product_pages',
  },
  {
    up: migration_20261202_220000_results_watch.up,
    down: migration_20261202_220000_results_watch.down,
    name: '20261202_220000_results_watch',
  },
  {
    up: migration_20261205_130000_offers_title_trgm.up,
    down: migration_20261205_130000_offers_title_trgm.down,
    name: '20261205_130000_offers_title_trgm',
  },
  {
    up: migration_20261212_200000_seo_gone.up,
    down: migration_20261212_200000_seo_gone.down,
    name: '20261212_200000_seo_gone',
  },
  {
    up: migration_20261215_120000_youtube_videos.up,
    down: migration_20261215_120000_youtube_videos.down,
    name: '20261215_120000_youtube_videos',
  },
  {
    up: migration_20261222_040000_official_rates.up,
    down: migration_20261222_040000_official_rates.down,
    name: '20261222_040000_official_rates',
  },
];
