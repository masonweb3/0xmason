import type { CollectionConfig } from 'payload';
import { isAdmin } from '../access';
import { refreshPublicContent } from '../content-cache';

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: '分类', plural: '分类' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'sortOrder'], group: '内容' },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: () => false },
  hooks: { afterChange: [refreshPublicContent] },
  fields: [
    { name: 'title', label: '分类名称', type: 'text', required: true },
    { name: 'slug', label: '分类路径', type: 'select', required: true, unique: true, options: [
      { label: '海外银行开户', value: 'banks' },
      { label: 'U 卡与支付', value: 'u-cards' },
      { label: '港美股券商', value: 'brokers' },
      { label: '全球账户与出入金', value: 'global-accounts' },
      { label: '税务与海外资料', value: 'tax-docs' },
      { label: 'eSIM 保号', value: 'esim' },
      { label: 'AI 测评', value: 'ai-reviews' },
      { label: '网络工具', value: 'network' },
    ] },
    { name: 'summary', label: '标题关键词', type: 'text', required: true, admin: { description: '接在分类名后作为搜索标题，例如「账户与支付：银行卡、全球账户与 AI 订阅」' } },
    { name: 'description', label: '目录简介', type: 'textarea', required: true },
    { name: 'sortOrder', label: '排序', type: 'number', required: true, defaultValue: 0 },
  ],
};
