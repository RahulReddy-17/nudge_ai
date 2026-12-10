const categoryCatalog = [
  { id: 'electronics', name: 'Electronics', products: [{ id: 'wireless-hub', name: 'Wireless Hub', price: 148 }, { id: 'desk-monitor', name: 'Desk Monitor', price: 289 }, { id: 'smart-speaker', name: 'Smart Speaker', price: 96 }] },
  { id: 'home', name: 'Home & Living', products: [{ id: 'air-purifier', name: 'Air Purifier', price: 182 }, { id: 'desk-lamp', name: 'Desk Lamp', price: 74 }, { id: 'storage-set', name: 'Storage Set', price: 58 }] },
  { id: 'office', name: 'Office Supplies', products: [{ id: 'paper-pack', name: 'Premium Paper Pack', price: 32 }, { id: 'planner-kit', name: 'Planner Kit', price: 46 }, { id: 'desk-organizer', name: 'Desk Organizer', price: 39 }] },
  { id: 'wellness', name: 'Wellness', products: [{ id: 'focus-headset', name: 'Focus Headset', price: 119 }, { id: 'standing-mat', name: 'Standing Mat', price: 88 }, { id: 'hydration-kit', name: 'Hydration Kit', price: 42 }] },
]
import { datasetService } from './datasetService'

const regions = ['North', 'South', 'East', 'West']
const channels = ['Online', 'Retail', 'Partner']
const statuses = ['Completed', 'Completed', 'Completed', 'Processing']
const pad = (value) => String(value).padStart(2, '0')

const dateFromIndex = (index) => {
  const date = new Date(2026, 0, index + 1)
  return `2026-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const createTransactions = () => Array.from({ length: 120 }, (_, index) => {
  const category = categoryCatalog[index % categoryCatalog.length]
  const product = category.products[(index * 2 + Math.floor(index / 7)) % category.products.length]
  const units = 1 + ((index * 3) % 5)
  const discountRate = [0, 0.05, 0.1][index % 3]
  const revenue = Math.round(product.price * units * (1 - discountRate) * 100) / 100
  const cost = Math.round(revenue * (0.58 + (index % 4) * 0.025) * 100) / 100
  return {
    id: `order-${String(index + 1).padStart(4, '0')}`,
    orderId: `N-${String(26001 + index)}`,
    date: dateFromIndex(index),
    productId: product.id,
    product: product.name,
    categoryId: category.id,
    category: category.name,
    region: regions[(index + Math.floor(index / 9)) % regions.length],
    channel: channels[(index * 2) % channels.length],
    units,
    unitPrice: product.price,
    discountRate,
    revenue,
    cost,
    profit: Math.round((revenue - cost) * 100) / 100,
    status: statuses[index % statuses.length],
  }
})

export const mockBusinessData = {
  transactions: createTransactions(),
  categories: categoryCatalog.map(({ id, name }) => ({ id, name })),
  regions,
  channels,
  dateRange: { min: '2026-01-01', max: '2026-04-30' },
}

export const mockBusinessDataService = {
  async getTransactions() {
    await new Promise((resolve) => window.setTimeout(resolve, 300))
    return [...mockBusinessData.transactions, ...datasetService.getImportedTransactions()]
  },
  getCategories() {
    const importedCategories = datasetService.getImportedTransactions().map((transaction) => ({ id: transaction.categoryId, name: transaction.category }))
    return [...mockBusinessData.categories, ...importedCategories].filter((category, index, all) => all.findIndex((item) => item.id === category.id) === index)
  },
  getDateRange() {
    const dates = [...mockBusinessData.transactions, ...datasetService.getImportedTransactions()].map((transaction) => transaction.date).sort()
    return { min: dates[0] || mockBusinessData.dateRange.min, max: dates[dates.length - 1] || mockBusinessData.dateRange.max }
  },
}
