import * as migration_20260909_145718_initial_cms from './20260909_145718_initial_cms';
import * as migration_20260909_163849_merge_payment_categories from './20260909_163849_merge_payment_categories';
import * as migration_20260909_170323_responsive_webp_images from './20260909_170323_responsive_webp_images';
import * as migration_20260910_000000_private_cms_access from './20260910_000000_private_cms_access';
import * as migration_20260925_120000_ai_reviews_category from './20260925_120000_ai_reviews_category';
import * as migration_20260925_141228_brands from './20260925_141228_brands';
import * as migration_20261001_190448_reset_password_requested_at from './20261001_190448_reset_password_requested_at';
import * as migration_20261003_145001_network_category from './20261003_145001_network_category';
import * as migration_20261129_023500_split_vertical_categories from './20261129_023500_split_vertical_categories';
import * as migration_20261226_053000_article_published_at from './20261226_053000_article_published_at';

export const migrations = [
  {
    up: migration_20260909_145718_initial_cms.up,
    down: migration_20260909_145718_initial_cms.down,
    name: '20260909_145718_initial_cms',
  },
  {
    up: migration_20260909_163849_merge_payment_categories.up,
    down: migration_20260909_163849_merge_payment_categories.down,
    name: '20260909_163849_merge_payment_categories',
  },
  {
    up: migration_20260909_170323_responsive_webp_images.up,
    down: migration_20260909_170323_responsive_webp_images.down,
    name: '20260909_170323_responsive_webp_images',
  },
  {
    up: migration_20260910_000000_private_cms_access.up,
    down: migration_20260910_000000_private_cms_access.down,
    name: '20260910_000000_private_cms_access',
  },
  {
    up: migration_20260925_120000_ai_reviews_category.up,
    down: migration_20260925_120000_ai_reviews_category.down,
    name: '20260925_120000_ai_reviews_category',
  },
  {
    up: migration_20260925_141228_brands.up,
    down: migration_20260925_141228_brands.down,
    name: '20260925_141228_brands',
  },
  {
    up: migration_20261001_190448_reset_password_requested_at.up,
    down: migration_20261001_190448_reset_password_requested_at.down,
    name: '20261001_190448_reset_password_requested_at',
  },
  {
    up: migration_20261003_145001_network_category.up,
    down: migration_20261003_145001_network_category.down,
    name: '20261003_145001_network_category'
  },
  {
    up: migration_20261129_023500_split_vertical_categories.up,
    down: migration_20261129_023500_split_vertical_categories.down,
    name: '20261129_023500_split_vertical_categories',
  },
  {
    up: migration_20261226_053000_article_published_at.up,
    down: migration_20261226_053000_article_published_at.down,
    name: '20261226_053000_article_published_at',
  },
];
