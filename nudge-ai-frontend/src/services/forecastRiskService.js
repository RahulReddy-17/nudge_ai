import { buildAnalyticsSummary } from '../utils/analyticsCalculations.js'

const round = (value) => Math.round(value * 100) / 100
const average = (values) => values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0
const standardDeviation = (values) => values.length > 1 ? Math.sqrt(average(values.map((value) => (value - average(values)) ** 2))) : 0
const toDate = (value) => new Date(value + 'T00:00:00')
const formatDate = (date) => date.toISOString().slice(0, 10)
const addDays = (date, days) => { const next = toDate(date); next.setDate(next.getDate() + days); return formatDate(next) }
const metricValue = (row, metric) => metric === 'orders' ? 1 : Number(row[metric]) || 0
const groupDaily = (rows, metric) => Object.entries(rows.reduce((groups, row) => { groups[row.date] = (groups[row.date] || 0) + metricValue(row, metric); return groups }, {})).sort(([first], [second]) => first.localeCompare(second)).map(([date, value]) => ({ date, value: round(value) }))
const changePercent = (current, previous) => previous ? round(((current - previous) / Math.abs(previous)) * 100) : null

export const forecastMethod = {
  name: '7-observation moving-average baseline',
  description: 'Each future day repeats the average of the most recent seven available daily observations. The interval uses 1.96 times the standard deviation of those recent observations as a simple 95% uncertainty band.',
  limitations: ['This is a transparent baseline, not a trained ML model.', 'It does not model seasonality, promotions, holidays, pricing, or external drivers.', 'Sparse imported data may produce a less reliable baseline.'],
}

export const buildForecast = (rows, selection = {}) => {
  const metric = selection.metric || 'units'
  const segmentType = selection.segmentType || 'all'
  const segmentId = selection.segmentId || 'all'
  const horizon = Number(selection.horizon) || 14
  const scoped = rows.filter((row) => segmentType === 'all' || row[segmentType === 'category' ? 'categoryId' : 'productId'] === segmentId)
  const daily = groupDaily(scoped, metric)
  const recent = daily.slice(-7).map((item) => item.value)
  const baseline = average(recent)
  const deviation = standardDeviation(recent)
  const interval = 1.96 * deviation
  const actual = daily.slice(-30).map((item) => ({ date: item.date, label: item.date, actual: item.value, forecast: null, lower: null, upper: null, kind: 'actual' }))
  const lastDate = daily[daily.length - 1]?.date
  const future = lastDate ? Array.from({ length: horizon }, (_, index) => { const date = addDays(lastDate, index + 1); return { date, label: date, actual: null, forecast: round(baseline), lower: round(Math.max(0, baseline - interval)), upper: round(baseline + interval), kind: 'forecast' } }) : []
  return { metric, segmentType, segmentId, horizon, rows: [...actual, ...future], historicalCount: daily.length, lastActualDate: lastDate || null, baseline: round(baseline), interval: round(interval), method: forecastMethod, insufficient: daily.length < 2 || recent.length < 2 }
}

const segmentName = (rows, type, id) => rows.find((row) => row[type === 'category' ? 'categoryId' : 'productId'] === id)?.[type] || id

export const getRiskRules = () => [
  'Declining sales: compare the latest 7 available daily revenue observations with the preceding 7; flag a segment when revenue declines by at least 15% and both periods contain data.',
  'Stockout: only evaluate when the data contains a numeric inventory or on-hand field; no stockout risk is inferred from sales decline alone.',
]

export const buildRiskRegister = (rows, options = {}) => {
  const risks = []
  const latestDate = [...rows].map((row) => row.date).sort().at(-1) || null
  const types = options.segmentType === 'product' ? ['product'] : options.segmentType === 'category' ? ['category'] : ['category', 'product']
  types.forEach((type) => {
    const ids = [...new Set(rows.map((row) => row[type === 'category' ? 'categoryId' : 'productId']).filter(Boolean))]
    ids.forEach((id) => {
      const segmentRows = rows.filter((row) => row[type === 'category' ? 'categoryId' : 'productId'] === id)
      const daily = groupDaily(segmentRows, 'revenue')
      if (daily.length < 14) return
      const previous = daily.slice(-14, -7).map((item) => item.value)
      const current = daily.slice(-7).map((item) => item.value)
      if (previous.length < 7 || current.length < 7) return
      const previousValue = average(previous) * 7
      const currentValue = average(current) * 7
      const decline = changePercent(currentValue, previousValue)
      if (decline !== null && decline <= -15) risks.push({ id: `declining-${type}-${id}`, type: 'declining-sales', title: `Declining sales: ${segmentName(rows, type, id)}`, severity: decline <= -25 ? 'high' : 'medium', segment: segmentName(rows, type, id), segmentType: type, evidence: [`Revenue changed ${decline}% across the latest two 7-observation periods`, `Previous period: ${round(previousValue)}`, `Current period: ${round(currentValue)}`], detectionDate: latestDate, status: 'Open', rule: getRiskRules()[0], explanation: 'This risk reflects an observed revenue decline. It does not identify the cause and should not be interpreted as a stockout signal.' })
    })
  })
  const inventoryField = rows.some((row) => Number.isFinite(Number(row.inventory)) || Number.isFinite(Number(row.onHand)))
  if (inventoryField) {
    const lowInventory = rows.filter((row) => Number(row.inventory ?? row.onHand) <= 0)
    lowInventory.slice(0, 10).forEach((row) => risks.push({ id: `stockout-${row.id}`, type: 'potential-stockout', title: `Potential stockout: ${row.product}`, severity: 'high', segment: row.product, segmentType: 'product', evidence: [`Inventory value: ${row.inventory ?? row.onHand}`, `Latest record: ${row.date}`], detectionDate: row.date, status: 'Open', rule: getRiskRules()[1], explanation: 'An inventory field is present and indicates zero or negative available stock. This is separate from a sales trend risk.' }))
  }
  return risks.sort((first, second) => ({ high: 0, medium: 1, low: 2 }[first.severity] - { high: 0, medium: 1, low: 2 }[second.severity]))
}

export const buildRiskSummary = (risks) => ({ high: risks.filter((risk) => risk.severity === 'high').length, medium: risks.filter((risk) => risk.severity === 'medium').length, low: risks.filter((risk) => risk.severity === 'low').length, total: risks.length })

export const createForecastCsv = (forecast) => {
  const escape = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  return [['Date', 'Value type', 'Actual', 'Forecast', 'Lower interval', 'Upper interval'], ...forecast.rows.map((row) => [row.date, row.kind, row.actual, row.forecast, row.lower, row.upper])].map((row) => row.map(escape).join(',')).join('\n')
}

export const createRiskCsv = (risks) => {
  const escape = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  return [['Title', 'Type', 'Severity', 'Segment', 'Evidence', 'Detection date', 'Status'], ...risks.map((risk) => [risk.title, risk.type, risk.severity, risk.segment, risk.evidence.join(' | '), risk.detectionDate, risk.status])].map((row) => row.map(escape).join(',')).join('\n')
}

export const buildForecastSummary = (forecast) => ({ actualTotal: forecast.rows.reduce((total, row) => total + (row.actual || 0), 0), forecastTotal: forecast.rows.reduce((total, row) => total + (row.forecast || 0), 0), actualSummary: buildAnalyticsSummary(forecast.rows.filter((row) => row.actual !== null)) })
