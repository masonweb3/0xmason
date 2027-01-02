import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectRelatedArticles } from '../src/lib/related-articles';
import type { ResourceSummary } from '../src/lib/resources';

function makeArticle(
  slug: string,
  category: ResourceSummary['category'],
  title: string,
  summary: string,
  updatedAt: string,
): ResourceSummary {
  return {
    id: 1,
    slug,
    category,
    title,
    seoTitle: title,
    summary,
    seoDescription: summary,
    status: 'ready',
    recordedAt: updatedAt.slice(0, 7),
    publishedAt: updatedAt,
    updatedAt,
    shareImage: { src: 'https://cdn.0xmason.com/site/images/social/mason.10adfd2b445d9a5f-1200w.webp' },
  };
}

test('related articles cluster by brand/topic and stay invariant to updatedAt ordering', () => {
  const articles: ResourceSummary[] = [
    makeArticle('lloyds', 'global-accounts', '英国小马 Lloyds Bank 开户教程', '英国四大行开户与账单导出', '2026-11-28T10:00:00Z'),
    makeArticle('u-onramp-routes', 'global-accounts', '不走 C2C 买 U 三条路子', 'StarryBlu 进 Coinbase 与 Neverless', '2026-11-28T09:00:00Z'),
    makeArticle('ifast', 'global-accounts', 'iFAST 英国银行开户教程', '大陆身份证开 iFAST 英国账户与地址证明', '2026-10-14T00:00:00Z'),
    makeArticle('neverless-ifast', 'global-accounts', 'Neverless 出金进 iFAST 实测', 'USDC 换欧元转入 iFAST 英国银行', '2026-10-15T00:00:00Z'),
    makeArticle('krak-uk-ifast', 'global-accounts', '英区 Krak 转 iFAST 教程', 'USDC 换英镑转入 iFAST 与地址证明', '2026-10-19T00:00:00Z'),
    makeArticle('fsm-hk', 'global-accounts', 'FSM HK 提款实测：iFAST 转英镑到众安', 'iFAST 资金经 FSM HK 提到港卡众安', '2026-11-10T00:00:00Z'),
    makeArticle('crs-faq', 'global-accounts', 'CRS 百问百答', '香港和美国券商、港卡与税务报送', '2026-10-25T00:00:00Z'),
    makeArticle('crs-overseas-accounts-tax', 'global-accounts', 'CRS 与境外所得税', '港卡、Wise、iFAST、IBKR 报送梳理', '2026-10-18T00:00:00Z'),
    makeArticle('schwab-open', 'global-accounts', '嘉信国际账户开户教程', '身份证开嘉信美股账户与 W-8BEN', '2026-11-17T00:00:00Z'),
    makeArticle('schwab-funding', 'global-accounts', '嘉信入金教程', 'Wise ACH 拉款与恒生美元入嘉信', '2026-10-25T00:00:00Z'),
    makeArticle('first-broker', 'global-accounts', '第一个美股账户开哪家：IBKR 与嘉信', '美股券商开户、入金和成本对比', '2026-11-03T00:00:00Z'),
    makeArticle('saily', 'esim', 'Saily 美国手机号实测', 'eSIM 选号、开通与接码保号', '2026-09-25T00:00:00Z'),
    makeArticle('monzo', 'banks', '英国 Monzo 开户教程', '英国数字银行收卡激活与导账单', '2026-12-03T00:00:00Z'),
    makeArticle('address-proof-2027', 'tax-docs', '2027 海外地址证明指南', 'TransferGo、LemFi 与 Monzo 免费账单过审对照', '2026-12-26T00:00:00Z'),
    makeArticle('paypal-uk', 'global-accounts', '英区 PayPal 开户教程', '护照与英国手机号绑 iFAST 提现英镑与万事达卡', '2026-12-30T00:00:00Z'),
    makeArticle('tng-buy-u', 'global-accounts', '马来西亚 TNG 开户与买 U 教程', '汇马币进 TNG 接 Cashi 不碰 C2C 换 USDT', '2026-12-30T00:00:00Z'),
    makeArticle('maya-cashi-usdt', 'global-accounts', 'Maya 钱包接 Cashi 买 USDT', '不走 C2C 比索入金 Cashi 买 U 实测', '2026-11-25T00:00:00Z'),
    makeArticle('crs-2-accounts', 'tax-docs', 'CRS 2.0 逐户报送对照', '港卡、Wise、英区 PayPal 与 IBKR W-8BEN 续签', '2027-01-01T00:00:00Z'),
  ];

  const proofRelated = selectRelatedArticles(articles[13], articles, 6).map((item) => item.slug);
  assert.ok(proofRelated.includes('monzo'));

  const paypalRelated = selectRelatedArticles(articles[14], articles, 6).map((item) => item.slug);
  assert.ok(paypalRelated.includes('ifast') || paypalRelated.includes('crs-2-accounts'));

  const tngRelated = selectRelatedArticles(articles[15], articles, 6).map((item) => item.slug);
  assert.ok(tngRelated.includes('maya-cashi-usdt'));

  const crs2Related = selectRelatedArticles(articles[17], articles, 6).map((item) => item.slug);
  assert.ok(crs2Related.includes('crs-faq') || crs2Related.includes('crs-overseas-accounts-tax'));

  const ifastRelated = selectRelatedArticles(articles[2], articles, 6).map((item) => item.slug);
  assert.ok(ifastRelated.includes('neverless-ifast'));
  assert.ok(ifastRelated.includes('krak-uk-ifast'));
  assert.ok(ifastRelated.includes('fsm-hk'));

  const crsRelated = selectRelatedArticles(articles[6], articles, 6).map((item) => item.slug);
  assert.ok(crsRelated.includes('crs-overseas-accounts-tax'));

  const schwabRelated = selectRelatedArticles(articles[8], articles, 6).map((item) => item.slug);
  assert.ok(schwabRelated.includes('schwab-funding'));
  assert.ok(schwabRelated.includes('first-broker'));

  // Reordering by updatedAt must not alter related links for an existing article.
  const reversed = [...articles].reverse();
  assert.deepEqual(
    selectRelatedArticles(articles[8], articles, 6).map((item) => item.slug),
    selectRelatedArticles(articles[8], reversed, 6).map((item) => item.slug),
  );
});

test('related articles eliminate orphan articles across a skewed 54-article catalog', () => {
  const catalog: ResourceSummary[] = [
    ...Array.from({ length: 42 }, (_, i) => makeArticle(`ga-${String(i).padStart(2, '0')}`, 'global-accounts', `账户教程 ${i}`, `银行与账户实测 ${i}`, `2026-11-${String((i % 28) + 1).padStart(2, '0')}T00:00:00Z`)),
    ...Array.from({ length: 7 }, (_, i) => makeArticle(`esim-${i}`, 'esim', `海外 eSIM 教程 ${i}`, `手机号保号与漫游 ${i}`, '2026-10-01T00:00:00Z')),
    ...Array.from({ length: 3 }, (_, i) => makeArticle(`net-${i}`, 'network', `网络工具教程 ${i}`, `代理与网关配置 ${i}`, '2026-11-01T00:00:00Z')),
    ...Array.from({ length: 2 }, (_, i) => makeArticle(`ai-${i}`, 'ai-reviews', `AI 测评 ${i}`, `大模型实测 ${i}`, '2026-11-01T00:00:00Z')),
  ];

  const inDegree = new Map<string, number>(catalog.map((article) => [article.slug, 0]));
  for (const article of catalog) {
    const picked = selectRelatedArticles(article, catalog, 6);
    assert.equal(picked.length, 6);
    assert.equal(new Set(picked.map((item) => item.slug)).size, 6);
    assert.ok(!picked.some((item) => item.slug === article.slug));
    for (const target of picked) {
      inDegree.set(target.slug, (inDegree.get(target.slug) || 0) + 1);
    }
  }

  const counts = [...inDegree.values()];
  const minIn = Math.min(...counts);
  const maxIn = Math.max(...counts);
  assert.ok(minIn >= 2, `Expected every article to receive >= 2 related links, got min=${minIn}`);
  assert.ok(maxIn <= 15, `Expected no recency link black hole, got max=${maxIn}`);
});
