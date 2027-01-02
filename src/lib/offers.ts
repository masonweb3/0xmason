import { assetUrl } from './cdn';

// Homepage quick-reference data. Product terms change often: verify against live site articles before editing.
// Checked 2026-12:
// - Wise (大陆身份证开户、0 月费、9 币种收款、无实体/虚拟卡): /resources/global-accounts/wise (updated 2026-12-02)
// - Monzo (护照 + 英国号与住址、0 货转、FSCS £120,000、可能要求英国地址证明): /resources/banks/monzo (updated 2026-12-04)
// - Lloyds (Classic £0 月费、FSCS £120,000、PDF 账单可作英国地址证明): /resources/banks/lloyds (updated 2026-11-29)
// - iFAST Global Bank (大陆身份证 + 国内账单、11 币种、支付宝扫码 1.5% 返现已于 2026-11-30 结束、拒审不可重申): /resources/global-accounts/ifast + 2026-12 实测复核
// - eSIM keep-alive costs verified against /resources/esim/{saily,lebara,lyca,tello,xesim,dito-maya,hk-sim}.
export type OfferStatusTone = 'normal' | 'warn';

export type Offer = {
  slug: string;
  name: string;
  brand?: string;
  monogram?: string;
  card?: string;
  cardAlt?: string;
  requirement: string;
  warn?: boolean;
  figure: string;
  figureNote: string;
  promo?: string;
  perk: string;
  code?: string;
  verifiedAt: string;
  statusBadge?: string;
  statusTone?: OfferStatusTone;
  statusNote?: string;
};

export type EsimGuide = {
  slug: string;
  title: string;
  note: string;
  keepAlive: string;
  verifiedAt: string;
  brands: readonly string[];
};

export type PillarGroup = {
  id: string;
  title: string;
  categorySlug: string;
  items: readonly { slug: string; title: string; note: string }[];
};

export const pillarGroups: readonly PillarGroup[] = [
  {
    id: 'banking-routes',
    title: '银行与开户总纲',
    categorySlug: 'banks',
    items: [
      { slug: 'infra-order', title: '海外基建开户顺序总纲', note: '从零起步的证件、手机号与账户先后顺序' },
      { slug: 'hk-banking-2027', title: '香港银行开户实测总攻略', note: '汇丰、恒生、众安与中银香港赴港开户流程' },
      { slug: 'first-hk-card', title: '第一张港卡选哪家', note: '恒生零月费、汇丰管理费与众安返现对比' },
      { slug: 'lloyds', title: '英国四大行小马 Lloyds', note: '0 月费开户、收信激活与英国地址证明账单' },
      { slug: 'worldfirst', title: '万里汇 WorldFirst 个人户', note: '同名多币种收款与跨境结汇实测' },
    ],
  },
  {
    id: 'brokers-funding',
    title: '港美股券商与入金',
    categorySlug: 'brokers',
    items: [
      { slug: 'schwab-open', title: '嘉信理财国际版开户教程', note: '大陆身份证线上申请、零佣金与首笔入金' },
      { slug: 'ibkr-funding', title: '盈透证券 IBKR 入金路线', note: '港卡、Wise 与多币种账户低损耗汇款实测' },
      { slug: 'first-broker', title: '第一家港美股券商怎么选', note: '嘉信、盈透与持牌券商开户门槛和费率横评' },
      { slug: 'chief-securities', title: '香港致富证券线上开户', note: '大陆身份证申请、众安 eDDA 入金与费率实测' },
      { slug: 'qdii-vs-us-stocks', title: 'QDII 基金对比美股直投', note: '纳指长期定投溢价、管理费与成本差异测算' },
    ],
  },
  {
    id: 'payments-tax',
    title: '跨境支付与税务合规',
    categorySlug: 'tax-docs',
    items: [
      { slug: 'address-proof-2027', title: '2027 海外地址证明获取总表', note: '各平台过审账单对照、TransferGo 与防拒实测' },
      { slug: 'u-onoff-kit', title: '不走 C2C 的合规出入金全套', note: '多币种跳板账户搭配表与真实汇损记录' },
      { slug: 'u-card-compare', title: '主流 U 卡开卡与实扣横评', note: '开卡门槛、外币损耗与海外订阅账单对比' },
      { slug: 'alipayhk', title: 'AlipayHK 开通与绑卡教程', note: '内地实名认证、港卡充值与港区服务付款' },
      { slug: 'crs-2-accounts', title: 'CRS 2.0 逐户报送与续签', note: '港卡、Wise 均额线、券商口径与 W-8BEN 续签' },
    ],
  },
];

export const offers: Offer[] = [
  {
    slug: 'wise',
    name: 'Wise',
    monogram: 'W',
    cardAlt: 'Wise 个人户开户教程封面',
    requirement: '大陆身份证 + 86 手机',
    figure: '0 月费',
    figureNote: '9 币种本地收款账户',
    perk: '支持港币与美元本地收款，可提现回支付宝与微信（大陆户无卡）',
    verifiedAt: '2026-12',
    statusBadge: '可线上开户',
    statusTone: 'normal',
  },
  {
    slug: 'monzo',
    name: '英国 Monzo',
    monogram: 'M',
    cardAlt: '英国数字银行 Monzo 开户教程封面',
    requirement: '护照 + 英国号与住址',
    warn: true,
    figure: '0 货转',
    figureNote: '外币消费免货币转换费',
    perk: '英国持牌数字银行，FSCS 保障 £120,000，支持海妖进出与攒英国信用',
    verifiedAt: '2026-12',
    statusBadge: '常需英国地址证明',
    statusTone: 'warn',
  },
  {
    slug: 'lloyds',
    name: '英国 Lloyds（小马）',
    monogram: 'L',
    cardAlt: '英国四大行 Lloyds Classic 开户教程封面',
    requirement: '护照 + 英国号与收信地址',
    warn: true,
    figure: '£0 月费',
    figureNote: 'Classic 户无最低存款',
    perk: '英国四大行实体户，FSCS 保障 £120,000，PDF 月结单可用于地址证明',
    verifiedAt: '2026-12',
    statusBadge: '可作英国地址证明',
    statusTone: 'normal',
  },
  {
    slug: 'ifast',
    name: 'iFAST Global Bank',
    monogram: 'iF',
    cardAlt: '英国 iFAST Global Bank 开户教程封面',
    requirement: '大陆身份证 + 国内账单',
    figure: '11 币种',
    figureNote: '英国持牌银行，远程可开',
    perk: '无需英国地址，可接英区海妖英镑并互转 Wise 与 FSM HK',
    verifiedAt: '2026-12',
    statusBadge: '返现已停 · 审核收紧',
    statusTone: 'warn',
    statusNote: '1.5% 扫码返现已于 11-30 结束，审核约 1 到 4 周且拒审不可重申',
  },
];

export const saily = {
  slug: 'saily',
  title: 'Saily 美国手机号',
  note: '开通、Apple Pay 扣款、号段查询与接码实测。',
  price: '$6.99',
  priceNote: '首年年付（用码立减 $5）',
  keepAlive: '次年 $11.99/年 · 免费收短信免手动保号',
  verifiedAt: '2026-12',
  code: '0XMASON',
};

export const brandNames: Record<string, string> = {
  saily: 'Saily', tello: 'Tello', lyca: 'Lyca', xesim: 'Xesim', dito: 'DITO', maya: 'Maya', csl: 'CSL', '3hk': '3HK', clubsim: 'Club Sim', lebara: 'Lebara', o2: 'O2',
};

export const esimGuides: EsimGuide[] = [
  {
    slug: 'lebara',
    title: 'Lebara 英国手机号',
    note: '英国 07 实体号，国内开卡、激活、关续费与 90 天短信保号。',
    keepAlive: '保号：90 天 1 条短信 · 约 £1.96/年',
    verifiedAt: '2026-12',
    brands: ['lebara'],
  },
  {
    slug: 'lyca',
    title: 'Lyca 英国手机号',
    note: '英国 07 实体号跑 EE 网，国内扫码开通、关续费与 120 天保号。',
    keepAlive: '保号：120 天 1 次计费 · 不到 £2/年',
    verifiedAt: '2026-12',
    brands: ['lyca'],
  },
  {
    slug: 'tello',
    title: 'Tello 美国手机号',
    note: '跑 T-Mobile 网的美国实体号，Wi-Fi 通话收码与国内开漫游全流程。',
    keepAlive: '保号：$5 / 30 天 · 支持 Wi-Fi 通话免费收短信',
    verifiedAt: '2026-12',
    brands: ['tello'],
  },
  {
    slug: 'xesim',
    title: 'Xesim X2 Pro',
    note: '国行 iPhone 写入 eSIM，支持香港 CSL、英国 Lebara、德国 O2。',
    keepAlive: '实体写卡器 · 结账码 MASON 享 9 折（$32.4）',
    verifiedAt: '2026-12',
    brands: ['xesim', 'csl', 'lebara', 'o2'],
  },
  {
    slug: 'dito-maya',
    title: 'DITO eSIM + Maya',
    note: '菲律宾原生号充值保号，护照开 Maya 持牌数字银行与存款证明。',
    keepAlive: '保号：每年充 ₱5（约 ¥0.6）顺延 365 天',
    verifiedAt: '2026-12',
    brands: ['dito', 'maya'],
  },
  {
    slug: 'hk-sim',
    title: '香港手机卡横评',
    note: 'CSL、3HK DIY、Clubsim 的费用、漫游和续期条件对比。',
    keepAlive: '保号：Clubsim HK$15/年 · CSL HK$20/年 · 3HK HK$200/年',
    verifiedAt: '2026-12',
    brands: ['csl', '3hk', 'clubsim'],
  },
];

// Staggered three-column logo wall beside the eSIM list.
export const esimWall = [['saily', '3hk', 'o2'], ['dito', 'maya', 'lebara', 'tello'], ['xesim', 'clubsim', 'csl', 'lyca']];

// Hero chips, one per brand kind. The brands themselves come from the CMS (品牌).
export const heroGroups = [
  { kind: 'card', title: 'U 卡', unit: '张' },
  { kind: 'account', title: '全球账户', unit: '家' },
  { kind: 'esim', title: 'eSIM', unit: '家' },
] as const;

export const marquee = [
  ['Wise', '全球账户'], ['Monzo', '英国银行'], ['Lloyds', '英国银行'], ['iFAST', '英国银行'], ['澳门蚂蚁银行', '账户'], ['众安银行', '账户'],
  ['Saily', 'eSIM'], ['Lebara', 'eSIM'], ['Tello', 'eSIM'], ['Xesim', 'eSIM'], ['DITO', 'eSIM'], ['CSL', 'eSIM'], ['ChatGPT', '订阅'], ['Claude', '订阅'],
] as const;

export const brandIcon = (key: string) => assetUrl(`images/brands/${key.startsWith('app-') ? key : `app-${key}`}.png`);
export const cardImage = (key: string) => assetUrl(`images/cards/${key}.png`);
