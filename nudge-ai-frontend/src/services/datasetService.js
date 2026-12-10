const DATASET_STORAGE_KEY = 'nudge-ai-demo-datasets'
export const DATASET_CHANGE_EVENT = 'nudge-ai-dataset-change'

export const datasetCategories = ['Sales & Revenue', 'Operations', 'Marketing', 'Finance']
export const supportedBusinessFields = [
  { key: 'date', label: 'Date', required: true },
  { key: 'orderId', label: 'Order ID', required: false },
  { key: 'product', label: 'Product', required: true },
  { key: 'category', label: 'Category', required: true },
  { key: 'region', label: 'Region', required: false },
  { key: 'channel', label: 'Channel', required: false },
  { key: 'units', label: 'Units', required: true },
  { key: 'unitPrice', label: 'Unit price', required: false },
  { key: 'revenue', label: 'Revenue', required: true },
  { key: 'cost', label: 'Cost', required: false },
]

const builtInDatasets = [
  { id: 'demo-sales', name: 'Demo Sales Transactions', category: 'Sales & Revenue', rowCount: 120, columnCount: 13, status: 'Ready', source: 'Nudge.ai demo data' },
  { id: 'demo-products', name: 'Demo Product Catalog', category: 'Operations', rowCount: 12, columnCount: 5, status: 'Ready', source: 'Nudge.ai demo data' },
]

const cleanHeader = (header) => header.trim().replace(/^\uFEFF/, '')
const normalizeHeader = (header) => cleanHeader(header).toLowerCase().replace(/[^a-z0-9]/g, '')
const aliases = { orderid: 'orderId', ordernumber: 'orderId', item: 'product', productname: 'product', productcategory: 'category', sales: 'revenue', amount: 'revenue', quantity: 'units', unitprice: 'unitPrice' }

export function parseCsvText(text) {
  const rows = []
  let row = []
  let value = ''
  let quoted = false
  let malformedRows = []
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (character === '"') {
      if (quoted && text[index + 1] === '"') { value += '"'; index += 1 } else quoted = !quoted
    } else if (character === ',' && !quoted) { row.push(value); value = ''
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(value); value = ''
      if (row.some((cell) => cell.trim())) rows.push(row)
      row = []
    } else value += character
  }
  if (quoted) malformedRows.push({ row: rows.length + 1, message: 'Unclosed quoted value.' })
  if (value || row.length) { row.push(value); if (row.some((cell) => cell.trim())) rows.push(row) }
  if (!rows.length) return { headers: [], rows: [], malformedRows: [{ row: 1, message: 'The file is empty.' }] }
  const headers = rows[0].map(cleanHeader)
  if (headers.some((header) => !header)) malformedRows.push({ row: 1, message: 'Every column must have a header.' })
  const data = rows.slice(1).map((cells, index) => {
    if (cells.length !== headers.length) { malformedRows.push({ row: index + 2, message: `Expected ${headers.length} columns but found ${cells.length}.` }); return null }
    return headers.reduce((record, header, columnIndex) => ({ ...record, [header]: cells[columnIndex].trim() }), {})
  }).filter(Boolean)
  return { headers, rows: data, malformedRows }
}

export function suggestMapping(headers) {
  return supportedBusinessFields.reduce((mapping, field) => {
    const match = headers.find((header) => aliases[normalizeHeader(header)] === field.key || normalizeHeader(header) === field.key.toLowerCase())
    return { ...mapping, [field.key]: match || '' }
  }, {})
}

const numberValue = (value) => value === '' ? null : Number(String(value).replace(/[$,]/g, ''))
const validDate = (value) => Boolean(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())

export function validateMappedRows(rows, mapping, malformedRows) {
  const errors = [...malformedRows]
  supportedBusinessFields.filter((field) => field.required).forEach((field) => { if (!mapping[field.key]) errors.push({ row: 'Header', field: field.label, message: `${field.label} must be mapped.` }) })
  const normalizedRows = rows.map((row, index) => {
    const rowNumber = index + 2
    const get = (key) => mapping[key] ? row[mapping[key]]?.trim() : ''
    const normalized = { date: get('date'), orderId: get('orderId') || `IMPORTED-${rowNumber}`, product: get('product'), category: get('category'), region: get('region') || 'Unspecified', channel: get('channel') || 'Imported', units: numberValue(get('units')), unitPrice: numberValue(get('unitPrice')), revenue: numberValue(get('revenue')), cost: numberValue(get('cost')), status: 'Imported' }
    const rowErrors = []
    supportedBusinessFields.filter((field) => field.required).forEach((field) => { if (normalized[field.key] === '' || normalized[field.key] === null) rowErrors.push(`${field.label} is missing.`) })
    if (normalized.date && !validDate(normalized.date)) rowErrors.push('Date is invalid.')
    ;['units', 'unitPrice', 'revenue', 'cost'].forEach((field) => { if (get(field) && normalized[field] === null || get(field) && Number.isNaN(normalized[field])) rowErrors.push(`${field} must be a valid number.`) })
    if (rowErrors.length) errors.push({ row: rowNumber, message: rowErrors.join(' ') })
    return { ...normalized, profit: normalized.revenue !== null ? Math.round((normalized.revenue - (normalized.cost ?? normalized.revenue * 0.6)) * 100) / 100 : 0, categoryId: normalized.category.toLowerCase().replace(/[^a-z0-9]+/g, '-') }
  })
  return { errors, normalizedRows: normalizedRows.filter((_, index) => !errors.some((error) => error.row === index + 2)) }
}

const readStoredDatasets = () => {
  try { return JSON.parse(window.localStorage.getItem(DATASET_STORAGE_KEY) || '[]') } catch { return [] }
}

const asNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const normalizeImportedTransaction = (row, index) => ({
  ...row,
  id: row.id || `imported-${index + 1}`,
  orderId: row.orderId || `IMPORTED-${index + 1}`,
  date: String(row.date || '').slice(0, 10),
  category: row.category || 'Uncategorized',
  categoryId: row.categoryId || String(row.category || 'uncategorized').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  product: row.product || 'Unnamed product',
  units: asNumber(row.units),
  unitPrice: asNumber(row.unitPrice),
  revenue: asNumber(row.revenue),
  cost: asNumber(row.cost),
  profit: asNumber(row.profit),
  region: row.region || 'Unspecified',
  channel: row.channel || 'Imported',
  status: row.status || 'Imported',
})

export const datasetService = {
  getDatasetCatalog: () => [...builtInDatasets.map((dataset) => ({ ...dataset, isImported: false })), ...readStoredDatasets().map((dataset) => ({ ...Object.fromEntries(Object.entries(dataset).filter(([key]) => key !== 'rows')), isImported: true }))],
  getImportedDatasets: readStoredDatasets,
  getImportedTransactions: () => readStoredDatasets().flatMap((dataset) => dataset.rows || []).map(normalizeImportedTransaction).filter((row) => row.date && row.revenue >= 0),
  confirmImport({ name, category, columns, rows }) {
    const dataset = { id: `dataset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, category, columns, rows, rowCount: rows.length, columnCount: columns.length, status: 'Imported', importedAt: new Date().toISOString() }
    window.localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify([...readStoredDatasets(), dataset]))
    window.dispatchEvent(new CustomEvent(DATASET_CHANGE_EVENT, { detail: { type: 'imported', datasetId: dataset.id } }))
    return dataset
  },

  deleteImportedDataset(datasetId) {
    const stored = readStoredDatasets()
    const dataset = stored.find((item) => item.id === datasetId)
    if (!dataset) throw new Error('This imported dataset could not be found.')
    window.localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify(stored.filter((item) => item.id !== datasetId)))
    window.dispatchEvent(new CustomEvent(DATASET_CHANGE_EVENT, { detail: { type: 'deleted', datasetId } }))
    return dataset
  },
}
