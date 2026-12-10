import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAnalyticsSummary, buildCategoryPerformance, filterAnalyticsTransactions } from '../src/utils/analyticsCalculations.js'
import { createCsv } from '../src/services/exportService.js'
import { buildForecast, buildRiskSummary } from '../src/services/forecastRiskService.js'
import { datasetService, validateMappedRows } from '../src/services/datasetService.js'

const rows = [
  { id: '1', date: '2026-01-01', categoryId: 'a', category: 'Alpha', productId: 'p1', product: 'One', region: 'North', channel: 'Online', units: 2, revenue: 100, profit: 40 },
  { id: '2', date: '2026-01-02', categoryId: 'b', category: 'Beta', productId: 'p2', product: 'Two', region: 'South', channel: 'Retail', units: 3, revenue: 200, profit: 80 },
]

test('shared analytics summary and filters calculate from the same rows', () => {
  const filtered = filterAnalyticsTransactions(rows, { startDate: '2026-01-01', endDate: '2026-01-01', categoryId: 'all', region: 'all', channel: 'all' })
  assert.equal(filtered.length, 1)
  assert.deepEqual(buildAnalyticsSummary(filtered), { revenue: 100, orders: 1, units: 2, profit: 40, averageOrderValue: 100, margin: 40 })
  assert.equal(buildCategoryPerformance(rows)[0].name, 'Beta')
})

test('forecast creates actual and future rows with a baseline interval', () => {
  const history = Array.from({ length: 10 }, (_, index) => ({ ...rows[0], id: String(index), date: `2026-01-${String(index + 1).padStart(2, '0')}`, units: index + 1 }))
  const forecast = buildForecast(history, { metric: 'units', horizon: 3 })
  assert.equal(forecast.rows.filter((row) => row.kind === 'actual').length, 10)
  assert.equal(forecast.rows.filter((row) => row.kind === 'forecast').length, 3)
  assert.ok(forecast.rows.at(-1).upper >= forecast.rows.at(-1).forecast)
})

test('risk summary counts severity categories', () => {
  assert.deepEqual(buildRiskSummary([{ severity: 'high' }, { severity: 'medium' }, { severity: 'low' }, { severity: 'high' }]), { high: 2, medium: 1, low: 1, total: 4 })
})

test('CSV export escapes values and validation catches missing required fields', () => {
  assert.equal(createCsv(['Name', 'Value'], [['A, Inc.', '"quoted"']]), '"Name","Value"\n"A, Inc.","""quoted"""')
  const validation = validateMappedRows([{ date: '2026-01-01', revenue: '' }], { date: 'date', revenue: 'revenue' }, [])
  assert.ok(validation.errors.some((error) => String(error.message).toLowerCase().includes('revenue')))
})

test('dataset deletion removes only the selected imported dataset from local persistence', () => {
  const storage = new Map()
  globalThis.window = { localStorage: { getItem: (key) => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) }, dispatchEvent: () => {} }
  datasetService.confirmImport({ name: 'Keep.csv', category: 'Sales & Revenue', columns: ['date'], rows: [{ date: '2026-01-01' }] })
  const removable = datasetService.confirmImport({ name: 'Remove.csv', category: 'Sales & Revenue', columns: ['date'], rows: [{ date: '2026-01-02' }] })
  datasetService.deleteImportedDataset(removable.id)
  assert.deepEqual(datasetService.getImportedDatasets().map((dataset) => dataset.name), ['Keep.csv'])
  delete globalThis.window
})
