import { buildCategoryPerformance, buildAnalyticsSummary, formatAnalyticsCurrency, formatAnalyticsNumber } from '../utils/analyticsCalculations'

const round = (value) => Math.round(value * 100) / 100
const average = (values) => values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0
const percentChange = (current, previous) => previous ? round(((current - previous) / Math.abs(previous)) * 100) : null
const sortedDates = (rows) => [...new Set(rows.map((row) => row.date).filter(Boolean))].sort()
const splitPeriods = (rows) => {
  const dates = sortedDates(rows)
  const midpoint = Math.max(1, Math.ceil(dates.length / 2))
  const firstDates = new Set(dates.slice(0, midpoint))
  return { first: rows.filter((row) => firstDates.has(row.date)), second: rows.filter((row) => !firstDates.has(row.date)), firstDates: dates.slice(0, midpoint), secondDates: dates.slice(midpoint) }
}
const direction = (change, threshold = 8) => change === null ? 'stable' : change > threshold ? 'positive' : change < -threshold ? 'negative' : 'stable'
const periodLabel = (dates) => dates.length ? `${dates[0]} to ${dates[dates.length - 1]}` : 'Available period'

export const getInsightRules = () => [
  'Trend: compare the first and second halves of the available date range; changes above 8% are positive or negative, otherwise stable.',
  'Anomaly: flag a daily metric when it is more than two standard deviations from the daily mean, provided there are at least 14 daily observations.',
  'Contribution: highlight a category when its share of revenue changes by at least 5 percentage points between periods.',
]

export const buildInsights = (rows) => {
  if (rows.length < 4) return []
  const periods = splitPeriods(rows)
  const first = buildAnalyticsSummary(periods.first)
  const second = buildAnalyticsSummary(periods.second)
  const insights = []
  const revenueChange = percentChange(second.revenue, first.revenue)
  const ordersChange = percentChange(second.orders, first.orders)
  const trendType = direction(revenueChange)
  insights.push({
    id: 'revenue-trend', type: 'trend', severity: trendType === 'negative' ? 'high' : trendType === 'positive' ? 'medium' : 'low', tone: trendType,
    title: trendType === 'stable' ? 'Revenue is broadly stable' : `Revenue ${trendType === 'positive' ? 'is trending up' : 'has softened'}`,
    explanation: `Revenue changed ${revenueChange === null ? 'without a comparable baseline' : `${Math.abs(revenueChange)}% ${trendType === 'negative' ? 'lower' : trendType === 'positive' ? 'higher' : 'from the prior period'}`} in the second half of the available data.`,
    metric: 'Revenue', period: `${periodLabel(periods.firstDates)} vs ${periodLabel(periods.secondDates)}`,
    evidence: [`${formatAnalyticsCurrency(first.revenue)} first period`, `${formatAnalyticsCurrency(second.revenue)} second period`, `${formatAnalyticsNumber(first.orders)} vs ${formatAnalyticsNumber(second.orders)} orders`],
    rule: getInsightRules()[0], change: revenueChange,
  })
  const categoryFirst = buildCategoryPerformance(periods.first)
  const categorySecond = buildCategoryPerformance(periods.second)
  const categories = [...new Set([...categoryFirst, ...categorySecond].map((item) => item.id))]
  categories.forEach((categoryId) => {
    const previous = categoryFirst.find((item) => item.id === categoryId)
    const current = categorySecond.find((item) => item.id === categoryId)
    const previousShare = first.revenue ? (previous?.revenue || 0) / first.revenue * 100 : 0
    const currentShare = second.revenue ? (current?.revenue || 0) / second.revenue * 100 : 0
    const shareChange = round(currentShare - previousShare)
    if (Math.abs(shareChange) >= 5) insights.push({
      id: `category-share-${categoryId}`, type: 'contribution', severity: Math.abs(shareChange) >= 10 ? 'high' : 'medium', tone: shareChange > 0 ? 'positive' : 'negative',
      title: `${current?.name || previous?.name || 'Category'} changed its revenue mix`,
      explanation: `The category's share of total revenue ${shareChange > 0 ? 'increased' : 'decreased'} by ${Math.abs(shareChange)} percentage points. This is an observed mix change, not proof of causation.`,
      metric: 'Revenue mix', period: `${periodLabel(periods.firstDates)} vs ${periodLabel(periods.secondDates)}`,
      evidence: [`Share moved from ${round(previousShare)}% to ${round(currentShare)}%`, `${formatAnalyticsCurrency(current?.revenue || 0)} in second period`], rule: getInsightRules()[2], change: shareChange,
    })
  })
  const daily = Object.entries(rows.reduce((groups, row) => { groups[row.date] = (groups[row.date] || 0) + (Number(row.revenue) || 0); return groups }, {})).sort(([a], [b]) => a.localeCompare(b))
  if (daily.length >= 14) {
    const values = daily.map(([, value]) => value); const mean = average(values); const deviation = Math.sqrt(average(values.map((value) => (value - mean) ** 2)))
    if (deviation > 0) {
      const anomaly = daily.map(([date, value]) => ({ date, value, score: Math.abs(value - mean) / deviation })).sort((a, b) => b.score - a.score)[0]
      if (anomaly.score > 2) insights.push({ id: `anomaly-${anomaly.date}`, type: 'anomaly', severity: 'medium', tone: 'negative', title: `Revenue anomaly detected on ${anomaly.date}`, explanation: 'Daily revenue is more than two standard deviations from the available daily average. Review the underlying records before drawing a business conclusion.', metric: 'Daily revenue', period: anomaly.date, evidence: [`${formatAnalyticsCurrency(anomaly.value)} observed`, `${formatAnalyticsCurrency(mean)} daily average`, `z-score ${round(anomaly.score)}`], rule: getInsightRules()[1], change: round(anomaly.value - mean) })
    }
  }
  if (ordersChange !== null && Math.abs(ordersChange) <= 8 && Math.abs(revenueChange || 0) > 8) insights.push({ id: 'order-value-mix', type: 'diagnostic-signal', severity: 'medium', tone: revenueChange > 0 ? 'positive' : 'negative', title: 'Revenue moved differently from order volume', explanation: `Revenue changed ${Math.abs(revenueChange)}% while order count changed only ${Math.abs(ordersChange)}%. Average order value or product mix may have shifted.`, metric: 'Revenue and orders', period: `${periodLabel(periods.firstDates)} vs ${periodLabel(periods.secondDates)}`, evidence: [`AOV ${formatAnalyticsCurrency(first.averageOrderValue)} to ${formatAnalyticsCurrency(second.averageOrderValue)}`, `Orders ${formatAnalyticsNumber(first.orders)} to ${formatAnalyticsNumber(second.orders)}`], rule: 'Compare revenue and order changes; this is a signal for investigation, not a causal conclusion.', change: revenueChange })
  return insights
}

export const buildDiagnosis = (rows, selection = {}) => {
  const scoped = rows.filter((row) => (selection.categoryId === 'all' || !selection.categoryId || row.categoryId === selection.categoryId) && (selection.region === 'all' || !selection.region || row.region === selection.region) && (selection.channel === 'all' || !selection.channel || row.channel === selection.channel))
  const periods = splitPeriods(scoped)
  const first = buildAnalyticsSummary(periods.first); const second = buildAnalyticsSummary(periods.second)
  const metric = selection.metric || 'revenue'; const currentValue = second[metric] || 0; const previousValue = first[metric] || 0; const change = percentChange(currentValue, previousValue)
  const currentCategories = buildCategoryPerformance(periods.second); const previousCategories = buildCategoryPerformance(periods.first)
  const contributors = currentCategories.map((item) => { const before = previousCategories.find((candidate) => candidate.id === item.id); return { ...item, change: percentChange(item[metric] || 0, before?.[metric] || 0) || 0, before: before?.[metric] || 0 } }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 5)
  const facts = scoped.length < 4 ? ['There are not enough records to compare two periods.'] : [`${metric} changed ${change === null ? 'without a usable baseline' : `${Math.abs(change)}% ${change >= 0 ? 'higher' : 'lower'}`} between the two available periods.`, `${formatAnalyticsNumber(periods.first.length)} records are in the first period and ${formatAnalyticsNumber(periods.second.length)} in the second period.`, contributors[0] ? `${contributors[0].name} has the largest category-level change at ${round(contributors[0].change)}%.` : 'No category-level contributor was available.']
  const hypotheses = scoped.length < 4 ? ['No hypothesis is offered because the selected data is insufficient.'] : [contributors[0] ? `${contributors[0].name} may be contributing to the change through a shift in its ${metric} value.` : 'The available dimensions do not identify a clear category contributor.', Math.abs(change || 0) > 8 ? 'A product, region, channel, or order-value mix change may be involved; correlation alone does not establish causation.' : 'The movement is within the normal rule threshold and may not represent a meaningful business change.']
  return { scopedRows: scoped, metric, change, first, second, period: `${periodLabel(periods.firstDates)} vs ${periodLabel(periods.secondDates)}`, contributors, facts, hypotheses, insufficient: scoped.length < 4 || periods.second.length === 0 }
}

export const createInsightsCsv = (insights) => {
  const escape = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  return [['Title', 'Type', 'Severity', 'Metric', 'Period', 'Explanation', 'Evidence'], ...insights.map((item) => [item.title, item.type, item.severity, item.metric, item.period, item.explanation, item.evidence.join(' | ')])].map((row) => row.map(escape).join(',')).join('\n')
}
