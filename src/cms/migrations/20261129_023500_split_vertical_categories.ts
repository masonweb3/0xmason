import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Splits the overloaded `global-accounts` category (42 articles) into five focused vertical
// categories (`banks`, `u-cards`, `brokers`, `global-accounts`, `tax-docs`) for stronger
// topical authority and crawl efficiency. Existing `/resources/global-accounts/<slug>` URLs
// permanently redirect (308) to their new category via the article route lookup.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cms"."categories" ALTER COLUMN "slug" SET DATA TYPE text;
  DROP TYPE "cms"."enum_categories_slug";
  CREATE TYPE "cms"."enum_categories_slug" AS ENUM(
    'global-accounts', 'banks', 'u-cards', 'brokers', 'tax-docs', 'esim', 'ai-reviews', 'network'
  );
  ALTER TABLE "cms"."categories" ALTER COLUMN "slug" SET DATA TYPE "cms"."enum_categories_slug"
    USING "slug"::"cms"."enum_categories_slug";

  INSERT INTO "cms"."categories" ("title", "slug", "summary", "description", "sort_order")
    VALUES
      ('海外银行开户', 'banks', '香港、澳门、英国银行开户与风控解锁',
       '香港汇丰、恒生、众安，澳门蚂蚁银行以及英国 Lloyds 个人账户的开户条件、行前清单、账单导出与风控解锁实测。', 0),
      ('U 卡与支付', 'u-cards', '虚拟卡开卡实测、返现对比与 AI 订阅付款',
       'Gate、MEXC、Bybit EU 等加密 U 卡，以及 AlipayHK、ChatGPT 菲区、土区 Apple ID 与流媒体订阅的实扣账单和费率实测。', 1),
      ('港美股券商', 'brokers', '嘉信、IBKR 与港美股开户、入金和成本对比',
       '嘉信国际、盈透 IBKR、复星国际证券、BIT 证券与 BiyaPay 的开户流程、零手续费入金路线，以及 QDII 与美股户长期成本实测。', 2),
      ('税务与海外资料', 'tax-docs', 'CRS 规则、境外所得税与地址证明',
       'CRS 共同申报准则、港美股与海外账户税务报送规则梳理，以及免费获取海外地址证明的实操路径。', 4)
    ON CONFLICT ("slug") DO NOTHING;

  UPDATE "cms"."categories"
    SET "title" = '全球账户与出入金',
        "summary" = 'iFAST、Wise、Neverless、Kraken 收款与出入金实测',
        "description" = '英国 iFAST、Starryblu、dtcpay、Neverless、Kraken、FSM HK 与 Maya 的开户实录，以及不走 C2C 买 U、U 出金回港卡与支付宝的实测路线。',
        "sort_order" = 3,
        "updated_at" = now()
    WHERE "slug" = 'global-accounts';

  UPDATE "cms"."categories" SET "sort_order" = 5, "updated_at" = now() WHERE "slug" = 'esim';
  UPDATE "cms"."categories" SET "sort_order" = 6, "updated_at" = now() WHERE "slug" = 'ai-reviews';
  UPDATE "cms"."categories" SET "sort_order" = 7, "updated_at" = now() WHERE "slug" = 'network';

  UPDATE "cms"."articles" AS article SET "category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'banks'
      AND article.slug IN (
        'hong-kong-banking', 'first-hk-card', 'hangseng',
        'hk-card-risk-controls', 'hk-national-day-checklist', 'antbank-macao', 'lloyds'
      );
  UPDATE "cms"."_articles_v" AS version SET "version_category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'banks'
      AND version.version_slug IN (
        'hong-kong-banking', 'first-hk-card', 'hangseng',
        'hk-card-risk-controls', 'hk-national-day-checklist', 'antbank-macao', 'lloyds'
      );

  UPDATE "cms"."articles" AS article SET "category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'u-cards'
      AND article.slug IN (
        'gate-card', 'mexc-card', 'mexc-black-gold-card', 'bybit-eu', 'u-card-compare',
        'first-kit', 'alipayhk', 'chatgpt-ph', 'turkey-apple-id',
        'spotify-netflix-carpool', 'overseas-monthly-budget'
      );
  UPDATE "cms"."_articles_v" AS version SET "version_category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'u-cards'
      AND version.version_slug IN (
        'gate-card', 'mexc-card', 'mexc-black-gold-card', 'bybit-eu', 'u-card-compare',
        'first-kit', 'alipayhk', 'chatgpt-ph', 'turkey-apple-id',
        'spotify-netflix-carpool', 'overseas-monthly-budget'
      );

  UPDATE "cms"."articles" AS article SET "category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'brokers'
      AND article.slug IN (
        'first-broker', 'schwab-open', 'schwab-funding',
        'fosun-securities', 'bit', 'biyapay', 'qdii-vs-us-stocks'
      );
  UPDATE "cms"."_articles_v" AS version SET "version_category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'brokers'
      AND version.version_slug IN (
        'first-broker', 'schwab-open', 'schwab-funding',
        'fosun-securities', 'bit', 'biyapay', 'qdii-vs-us-stocks'
      );

  UPDATE "cms"."articles" AS article SET "category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'tax-docs'
      AND article.slug IN ('crs-faq', 'crs-overseas-accounts-tax', 'overseas-address-proof');
  UPDATE "cms"."_articles_v" AS version SET "version_category_id" = target.id
    FROM "cms"."categories" AS target
    WHERE target.slug = 'tax-docs'
      AND version.version_slug IN ('crs-faq', 'crs-overseas-accounts-tax', 'overseas-address-proof');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  UPDATE "cms"."articles" AS article SET "category_id" = target.id
    FROM "cms"."categories" AS current, "cms"."categories" AS target
    WHERE target.slug = 'global-accounts'
      AND article.category_id = current.id
      AND current.slug IN ('banks', 'u-cards', 'brokers', 'tax-docs');
  UPDATE "cms"."_articles_v" AS version SET "version_category_id" = target.id
    FROM "cms"."categories" AS current, "cms"."categories" AS target
    WHERE target.slug = 'global-accounts'
      AND version.version_category_id = current.id
      AND current.slug IN ('banks', 'u-cards', 'brokers', 'tax-docs');

  DELETE FROM "cms"."categories" WHERE "slug" IN ('banks', 'u-cards', 'brokers', 'tax-docs');

  UPDATE "cms"."categories"
    SET "title" = '账户与支付',
        "summary" = 'U 卡、港澳银行开户与 AI 订阅付款',
        "sort_order" = 0,
        "updated_at" = now()
    WHERE "slug" = 'global-accounts';
  UPDATE "cms"."categories" SET "sort_order" = 1, "updated_at" = now() WHERE "slug" = 'esim';
  UPDATE "cms"."categories" SET "sort_order" = 2, "updated_at" = now() WHERE "slug" = 'ai-reviews';
  UPDATE "cms"."categories" SET "sort_order" = 3, "updated_at" = now() WHERE "slug" = 'network';

  ALTER TABLE "cms"."categories" ALTER COLUMN "slug" SET DATA TYPE text;
  DROP TYPE "cms"."enum_categories_slug";
  CREATE TYPE "cms"."enum_categories_slug" AS ENUM('global-accounts', 'esim', 'ai-reviews', 'network');
  ALTER TABLE "cms"."categories" ALTER COLUMN "slug" SET DATA TYPE "cms"."enum_categories_slug"
    USING "slug"::"cms"."enum_categories_slug";`)
}
