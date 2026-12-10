const money = (value) => Math.round(value * 100) / 100

const groupBy = (rows, key) => rows.reduce((groups, row) => {
  const group = row[key]
  groups[group] = groups[group] || []
  groups[group].push(row)
  return groups
}, {})

const sum = (rows, key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export const filterTransactions = (transactions, { startDate, endDate, categoryId = 'all' }) => transactions.filter((transaction) => transaction.date >= startDate && transaction.date <= endDate && (categoryId === 'all' || transaction.categoryId === categoryId))

const getDailyTrend = (transactions) => Object.entries(groupBy(transactions, 'date')).sort(([dateA], [dateB]) => dateA.localeCompare(dateB)).map(([date, rows]) => ({ date, label: formatDate(date), revenue: money(sum(rows, 'revenue')), orders: rows.length, units: sum(rows, 'units') }))

const getPreviousPeriod = (transactions, { startDate, endDate, categoryId }) => {
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)
  const duration = end.getTime() - start.getTime() + 86400000
  const previousStart = new Date(start.getTime() - duration).toISOString().slice(0, 10)
  const previousEnd = new Date(start.getTime() - 86400000).toISOString().slice(0, 10)
  return filterTransactions(transactions, { startDate: previousStart, endDate: previousEnd, categoryId })
}

const percentChange = (current, previous) => previous ? money(((current - previous) / previous) * 100) : null

export const buildDashboardSnapshot = (transactions, filters) => {
  const filtered = filterTransactions(transactions, filters)
  const previous = getPreviousPeriod(transactions, filters)
  const revenue = sum(filtered, 'revenue')
  const orders = filtered.length
  const units = sum(filtered, 'units')
  const profit = sum(filtered, 'profit')
  const previousRevenue = sum(previous, 'revenue')
  const previousOrders = previous.length
  const previousUnits = sum(previous, 'units')
  const previousProfit = sum(previous, 'profit')
  const categoryGroups = Object.entries(groupBy(filtered, 'category')).map(([name, rows]) => ({ name, revenue: money(sum(rows, 'revenue')), orders: rows.length, units: sum(rows, 'units'), share: revenue ? money((sum(rows, 'revenue') / revenue) * 100) : 0 })).sort((a, b) => b.revenue - a.revenue)
  const productGroups = Object.entries(groupBy(filtered, 'product')).map(([name, rows]) => ({ name, category: rows[0].category, revenue: money(sum(rows, 'revenue')), units: sum(rows, 'units') })).sort((a, b) => b.revenue - a.revenue).slice(0, 5)
  return {
    filters,
    hasData: filtered.length > 0,
    summary: { revenue: money(revenue), orders, units, profit: money(profit), averageOrderValue: orders ? money(revenue / orders) : 0, revenueChange: percentChange(revenue, previousRevenue), ordersChange: percentChange(orders, previousOrders), unitsChange: percentChange(units, previousUnits), profitChange: percentChange(profit, previousProfit) },
    trend: getDailyTrend(filtered),
    categories: categoryGroups,
    products: productGroups,
    recentActivity: [...filtered].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 8),
    filteredTransactions: filtered,
  }
}

export const createDashboardCsv = (snapshot) => {
  const rows = [
    ['Nudge.ai Executive Dashboard — Demo Data'],
    ['Date range', `${snapshot.filters.startDate} to ${snapshot.filters.endDate}`],
    ['Category', snapshot.filters.categoryId === 'all' ? 'All categories' : snapshot.filters.categoryId],
    [],
    ['Metric', 'Value'],
    ['Revenue', snapshot.summary.revenue],
    ['Orders', snapshot.summary.orders],
    ['Units sold', snapshot.summary.units],
    ['Gross profit', snapshot.summary.profit],
    ['Average order value', snapshot.summary.averageOrderValue],
    [],
    ['Recent activity'],
    ['Order ID', 'Date', 'Product', 'Category', 'Region', 'Channel', 'Units', 'Revenue', 'Status'],
    ...snapshot.recentActivity.map((row) => [row.orderId, row.date, row.product, row.category, row.region, row.channel, row.units, row.revenue, row.status]),
  ]
  return rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
}

export const formatCurrency = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
export const formatNumber = (value) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)
