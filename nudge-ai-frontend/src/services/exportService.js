const csvCell = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"'

export const createCsv = (headers, rows) => [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')

export const downloadTextFile = (content, filename, mimeType = 'text/plain;charset=utf-8;') => {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export const downloadCsv = (content, filename) => downloadTextFile(content, filename, 'text/csv;charset=utf-8;')
