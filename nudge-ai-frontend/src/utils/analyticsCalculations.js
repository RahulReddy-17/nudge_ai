const round = (value) => Math.round(value * 100) / 100
const sum = (rows, key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)
const groupBy = (rows, key) => rows.reduce((groups, row) => { const value = row[key] || 'Unspecified'; groups[value] = groups[value] || []; groups[value].push(row); return groups }, {})
const formatDate = (date) => new Date(date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export const filterAnalyticsTransactions = (transactions, filters) => transactions.filter((row) => row.date >= filters.startDate && row.date <= filters.endDate && (filters.categoryId === 'all' || row.categoryId === filters.categoryId) && (filters.region === 'all' || row.region === filters.region) && (filters.channel === 'all' || row.channel === filters.channel))

export const buildAnalyticsSummary = (rows) => {
  const revenue = sum(rows, 'revenue')
  const profit = sum(rows, 'profit')
  return { revenue: round(revenue), orders: rows.length, units: sum(rows, 'units'), profit: round(profit), averageOrderValue: rows.length ? round(revenue / rows.length) : 0, margin: revenue ? round((profit / revenue) * 100) : 0 }
}

export const buildAnalyticsTrend = (rows) => Object.entries(groupBy(rows, 'date')).sort(([a], [b]) => a.localeCompare(b)).map(([date, values]) => ({ date, label: formatDate(date), revenue: round(sum(values, 'revenue')), orders: values.length, units: sum(values, 'units'), profit: round(sum(values, 'profit')) }))

export const buildCategoryPerformance = (rows) => Object.entries(groupBy(rows, 'category')).map(([name, values]) => ({ id: values[0].categoryId, name, revenue: round(sum(values, 'revenue')), orders: values.length, units: sum(values, 'units'), profit: round(sum(values, 'profit')) })).sort((a, b) => b.revenue - a.revenue)

export const buildProductPerformance = (rows) => Object.entries(groupBy(rows, 'product')).map(([name, values]) => ({ name, category: values[0].category, categoryId: values[0].categoryId, revenue: round(sum(values, 'revenue')), orders: values.length, units: sum(values, 'units'), profit: round(sum(values, 'profit')) })).sort((a, b) => b.revenue - a.revenue)

export const sortAnalyticsRows = (rows, sortKey, direction) => [...rows].sort((a, b) => {
  const first = a[sortKey]
  const second = b[sortKey]
  if (typeof first === 'number' && typeof second === 'number') return direction === 'asc' ? first - second : second - first
  return direction === 'asc' ? String(first).localeCompare(String(second)) : String(second).localeCompare(String(first))
})

export const createAnalyticsCsv = (rows) => {
  const headers = ['Order ID', 'Date', 'Product', 'Category', 'Region', 'Channel', 'Units', 'Revenue', 'Profit', 'Status']
  const escape = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  return [headers, ...rows.map((row) => [row.orderId, row.date, row.product, row.category, row.region, row.channel, row.units, row.revenue, row.profit, row.status])].map((row) => row.map(escape).join(',')).join('\n')
}

export const formatAnalyticsCurrency = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
export const formatAnalyticsNumber = (value) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)
