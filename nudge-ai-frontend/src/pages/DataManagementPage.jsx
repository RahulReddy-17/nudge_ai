import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputLabel, Menu, MenuItem, Paper, Select, Stack as MuiStack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
const Stack = ({ alignItems, justifyContent, sx, ...props }) => <MuiStack {...props} sx={{ ...sx, ...(alignItems ? { alignItems } : {}), ...(justifyContent ? { justifyContent } : {}) }} />
import { CheckCircle2, ChevronRight, CloudUpload, Download, FileSpreadsheet, Info, MoreHorizontal, Trash2, XCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { DATASET_CHANGE_EVENT, datasetCategories, datasetService, parseCsvText, suggestMapping, supportedBusinessFields, validateMappedRows } from '../services/datasetService'
import { createCsv, downloadCsv } from '../services/exportService'

function DatasetTable({ datasets, owner, onDelete }) {
  if (!datasets.length) return <Box sx={{ p: 5, textAlign: 'center' }}><FileSpreadsheet size={28} color="#B9602C" /><Typography variant="h2" sx={{ mt: 1 }}>No datasets yet</Typography><Typography sx={{ color: 'text.secondary' }}>Import a CSV to make business data available in the prototype.</Typography></Box>
  return <Box sx={{ overflowX: 'auto' }}><Table size="small"><TableHead><TableRow><TableCell>Dataset</TableCell><TableCell>Category</TableCell><TableCell align="right">Rows</TableCell><TableCell align="right">Columns</TableCell><TableCell>Status</TableCell>{owner && <TableCell align="right">Actions</TableCell>}</TableRow></TableHead><TableBody>{datasets.map((dataset) => <TableRow key={dataset.id} hover><TableCell><Typography sx={{ fontWeight: 650, fontSize: '0.86rem' }}>{dataset.name}</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.74rem' }}>{dataset.source || 'Imported locally'}</Typography></TableCell><TableCell>{dataset.category}</TableCell><TableCell align="right">{dataset.rowCount.toLocaleString()}</TableCell><TableCell align="right">{dataset.columnCount}</TableCell><TableCell><Chip size="small" icon={<CheckCircle2 size={13} />} label={dataset.status} color="success" variant="outlined" /></TableCell>{owner && <TableCell align="right">{dataset.isImported ? <IconButton size="small" onClick={(event) => onDelete(event, dataset)} aria-label={`Actions for ${dataset.name}`}><MoreHorizontal size={18} /></IconButton> : <Typography sx={{ color: 'text.secondary', fontSize: '.74rem', pr: 1 }}>Built-in</Typography>}</TableCell>}</TableRow>)}</TableBody></Table></Box>
}

export default function DataManagementPage() {
  const { user } = useAuth()
  const owner = user?.role === 'Owner'
  const inputRef = useRef(null)
  const [datasets, setDatasets] = useState(() => datasetService.getDatasetCatalog())
  const [file, setFile] = useState(null)
  const [parsed, setParsed] = useState(null)
  const [mapping, setMapping] = useState({})
  const [category, setCategory] = useState(datasetCategories[0])
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [menuAnchor, setMenuAnchor] = useState(null)
  const [datasetToDelete, setDatasetToDelete] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const validation = useMemo(() => parsed ? validateMappedRows(parsed.rows, mapping, parsed.malformedRows) : null, [parsed, mapping])

  useEffect(() => {
    const refreshCatalog = () => setDatasets(datasetService.getDatasetCatalog())
    window.addEventListener(DATASET_CHANGE_EVENT, refreshCatalog)
    return () => window.removeEventListener(DATASET_CHANGE_EVENT, refreshCatalog)
  }, [])

  const selectFile = async (nextFile) => {
    setError('')
    setFeedback('')
    if (!nextFile) return
    if (!nextFile.name.toLowerCase().endsWith('.csv')) { setError('Only CSV files can be imported.'); return }
    try {
      const nextParsed = parseCsvText(await nextFile.text())
      setFile(nextFile)
      setParsed(nextParsed)
      setMapping(suggestMapping(nextParsed.headers))
    } catch { setError('This file could not be read locally. Try another CSV file.') }
  }
  const clearPendingFile = (message = 'Pending file cleared. No imported dataset was changed.') => {
    setFile(null); setParsed(null); setMapping({}); setError(''); setFeedback(message)
    if (inputRef.current) inputRef.current.value = ''
  }
  const cancelImport = () => clearPendingFile('Import cancelled. No data was changed.')
  const confirmImport = () => {
    if (!validation || validation.errors.length || !validation.normalizedRows.length) { setError('Resolve the validation issues before confirming this import.'); return }
    const saved = datasetService.confirmImport({ name: file.name, category, columns: parsed.headers, rows: validation.normalizedRows })
    setDatasets(datasetService.getDatasetCatalog())
    setFeedback(saved.name + ' was imported locally with ' + saved.rowCount + ' valid rows.')
    setFile(null); setParsed(null); setMapping({})
    if (inputRef.current) inputRef.current.value = ''
  }
  const openDatasetMenu = (event, dataset) => { setMenuAnchor(event.currentTarget); setDatasetToDelete(dataset) }
  const closeDatasetMenu = () => setMenuAnchor(null)
  const requestDelete = () => { closeDatasetMenu(); setDeleteDialogOpen(true) }
  const confirmDelete = () => {
    if (!datasetToDelete) return
    setDeleting(true)
    try {
      const deleted = datasetService.deleteImportedDataset(datasetToDelete.id)
      setDatasets(datasetService.getDatasetCatalog())
      setFeedback(`${deleted.name} was deleted from this browser's local prototype data.`)
      setDeleteDialogOpen(false); setDatasetToDelete(null)
    } catch (deleteError) {
      setError(deleteError.message || 'The dataset could not be deleted.')
    } finally { setDeleting(false) }
  }
  const exportInventory = () => {
    const csv = createCsv(['Dataset', 'Category', 'Rows', 'Columns', 'Status'], datasets.map((dataset) => [dataset.name, dataset.category, dataset.rowCount, dataset.columnCount, dataset.status]))
    downloadCsv(csv, 'nudge-dataset-inventory.csv')
  }
  const previewRows = parsed?.rows.slice(0, 5) || []

  return <Box><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} gap={2} sx={{ mb: 3.5 }}><Box><Typography sx={{ color: 'primary.main', fontSize: '0.72rem', fontWeight: 750, letterSpacing: '0.14em', textTransform: 'uppercase', mb: 1 }}>Foundation</Typography><Typography variant="h1" sx={{ mb: 1 }}>Data Import & Management</Typography><Typography sx={{ color: 'text.secondary', maxWidth: 680 }}>Review available datasets and bring new business data into the local Nudge.ai prototype.</Typography></Box><Button variant="outlined" startIcon={<Download size={16} />} onClick={exportInventory}>Export inventory</Button></Stack><Alert severity={owner ? 'info' : 'warning'} icon={owner ? <Info size={20} /> : <XCircle size={20} />} sx={{ mb: 3 }}>{owner ? 'Owner access: CSV files are parsed and stored locally in this browser only. No file is uploaded to a server.' : 'Employee view: you can review dataset metadata and import history, but only Owners can import or confirm new data.'}</Alert><Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', mb: 3 }}><Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="h2">Available datasets</Typography><Typography sx={{ mt: 0.5, color: 'text.secondary', fontSize: '0.82rem' }}>Dataset metadata and local import statuses</Typography></Box><DatasetTable datasets={datasets} owner={owner} onDelete={openDatasetMenu} /></Paper>{owner && <><Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 }, mb: 3 }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={1} sx={{ mb: 2 }}><Box><Typography variant="h2">Import a CSV dataset</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.82rem', mt: 0.5 }}>Parse, map, validate, then confirm the import locally.</Typography></Box><Chip label="Browser-only prototype" size="small" sx={{ bgcolor: '#F0E5D8', color: 'primary.dark', fontWeight: 650 }} /></Stack><Box onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); selectFile(event.dataTransfer.files[0]) }} onClick={() => inputRef.current?.click()} sx={{ position: 'relative', p: { xs: 3, sm: 5 }, textAlign: 'center', border: '1px dashed', borderColor: dragging ? 'primary.main' : 'divider', bgcolor: dragging ? '#FBF0E7' : '#FFFCF7', borderRadius: 1.5, cursor: 'pointer' }}><input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => selectFile(event.target.files?.[0])} /><CloudUpload size={30} color="#B9602C" /><Typography sx={{ mt: 1.5, fontWeight: 700 }}>{file ? file.name : 'Drop a CSV file here or browse'}</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.78rem', mt: 0.5 }}>CSV only · parsed locally in your browser</Typography>{file && <Button variant="text" color="inherit" size="small" startIcon={<XCircle size={15} />} onClick={(event) => { event.stopPropagation(); clearPendingFile() }} sx={{ mt: 1.25 }}>Remove file</Button>}</Box>{error && <Alert severity="error" sx={{ mt: 2 }} icon={<XCircle size={20} />}>{error}</Alert>}{feedback && <Alert severity="success" sx={{ mt: 2 }} icon={<CheckCircle2 size={20} />}>{feedback}</Alert>}</Paper>{parsed && <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 }, mb: 3 }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1} sx={{ mb: 2 }}><Box><Typography variant="h2">Review import</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.82rem', mt: 0.5 }}>{parsed.rows.length} parsed rows · {parsed.headers.length} columns · {file?.name}</Typography></Box><FormControl size="small" sx={{ minWidth: 190 }}><InputLabel id="dataset-category-label">Dataset category</InputLabel><Select labelId="dataset-category-label" label="Dataset category" value={category} onChange={(event) => setCategory(event.target.value)}>{datasetCategories.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Stack><Typography sx={{ fontWeight: 700, fontSize: '0.82rem', mb: 1 }}>Column mapping</Typography><Stack direction="row" flexWrap="wrap" gap={1.2} sx={{ mb: 2.5 }}>{supportedBusinessFields.map((field) => <FormControl key={field.key} size="small" sx={{ minWidth: 170 }}><InputLabel id={field.key + '-mapping-label'}>{field.label}{field.required ? ' *' : ''}</InputLabel><Select labelId={field.key + '-mapping-label'} label={field.label + (field.required ? ' *' : '')} value={mapping[field.key] || ''} onChange={(event) => setMapping((current) => ({ ...current, [field.key]: event.target.value }))}><MenuItem value="">Not mapped</MenuItem>{parsed.headers.map((header) => <MenuItem key={header} value={header}>{header}</MenuItem>)}</Select></FormControl>)}</Stack>{validation?.errors.length > 0 && <Alert severity="error" sx={{ mb: 2 }}><Typography sx={{ fontWeight: 700, mb: 0.5 }}>{validation.errors.length} validation issue{validation.errors.length === 1 ? '' : 's'} found</Typography><Box component="ul" sx={{ pl: 2.5, my: 0, maxHeight: 150, overflow: 'auto' }}>{validation.errors.slice(0, 12).map((item, index) => <li key={item.row + '-' + index}>Row {item.row}: {item.field ? item.field + ' - ' : ''}{item.message}</li>)}{validation.errors.length > 12 && <li>Plus {validation.errors.length - 12} more issue(s).</li>}</Box></Alert>}{validation && !validation.errors.length && <Alert severity="success" sx={{ mb: 2 }}>All {validation.normalizedRows.length} rows are valid and ready to import.</Alert>}<Typography sx={{ fontWeight: 700, fontSize: '0.82rem', mb: 1 }}>Column names</Typography><Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mb: 2.5 }}>{parsed.headers.map((header) => <Chip key={header} label={header} size="small" variant="outlined" />)}</Stack><Typography sx={{ fontWeight: 700, fontSize: '0.82rem', mb: 1 }}>Preview</Typography><Box sx={{ overflowX: 'auto', mb: 2.5 }}><Table size="small"><TableHead><TableRow>{parsed.headers.map((header) => <TableCell key={header}>{header}</TableCell>)}</TableRow></TableHead><TableBody>{previewRows.map((row, index) => <TableRow key={index}>{parsed.headers.map((header) => <TableCell key={header}>{row[header] || '-'}</TableCell>)}</TableRow>)}</TableBody></Table></Box><Stack direction="row" justifyContent="flex-end" gap={1}><Button color="inherit" startIcon={<Trash2 size={16} />} onClick={cancelImport}>Cancel</Button><Button variant="contained" startIcon={<ChevronRight size={16} />} onClick={confirmImport} disabled={!validation || validation.errors.length > 0 || !validation.normalizedRows.length}>Confirm import</Button></Stack></Paper>}</>}{!owner && <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}><Typography variant="h2" sx={{ mb: 1 }}>Import history</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.86rem' }}>Only local import records are shown here. File contents and import controls are restricted to Owners.</Typography></Paper>}<Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeDatasetMenu}><MenuItem onClick={requestDelete} sx={{ color: 'error.main', gap: 1 }}><Trash2 size={16} /> Delete dataset</MenuItem></Menu><Dialog open={deleteDialogOpen} onClose={() => !deleting && (setDeleteDialogOpen(false), setDatasetToDelete(null))} fullWidth maxWidth="sm"><DialogTitle>Delete dataset?</DialogTitle><DialogContent><Typography sx={{ lineHeight: 1.7 }}>You are about to remove <strong>{datasetToDelete?.name}</strong> from this browser’s local Nudge.ai prototype data. Its imported rows will no longer contribute to the dashboard, analytics, insights, forecasts, risks, or assistant responses. This cannot be undone from the interface.</Typography></DialogContent><DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={() => { setDeleteDialogOpen(false); setDatasetToDelete(null) }} disabled={deleting}>Cancel</Button><Button onClick={confirmDelete} variant="contained" color="error" startIcon={<Trash2 size={16} />} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete dataset'}</Button></DialogActions></Dialog></Box>
}
