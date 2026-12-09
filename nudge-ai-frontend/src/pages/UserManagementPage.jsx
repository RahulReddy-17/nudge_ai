import { useState } from 'react'
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Paper, Select, Snackbar, Stack as MuiStack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
const Stack = ({ alignItems, justifyContent, sx, ...props }) => <MuiStack {...props} sx={{ ...sx, ...(alignItems ? { alignItems } : {}), ...(justifyContent ? { justifyContent } : {}) }} />
import { Check, Edit3, Plus, UserRound, UserRoundX } from 'lucide-react'

const initialUsers = [
  { id: 'user-owner', name: 'Ava Morgan', email: 'owner@nudge.ai', role: 'Owner', status: 'Active' },
  { id: 'user-employee', name: 'Eli Parker', email: 'employee@nudge.ai', role: 'Employee', status: 'Active' },
  { id: 'user-analyst', name: 'Maya Shah', email: 'maya@nudge.ai', role: 'Employee', status: 'Inactive' },
]

const blankUser = { name: '', email: '', role: 'Employee', status: 'Active' }

export default function UserManagementPage() {
  const [users, setUsers] = useState(initialUsers)
  const [form, setForm] = useState(blankUser)
  const [editingId, setEditingId] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [validation, setValidation] = useState({})
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState({ open: false, severity: 'success', message: '' })

  const openAdd = () => { setEditingId(null); setForm(blankUser); setValidation({}); setDialogOpen(true) }
  const openEdit = (user) => { setEditingId(user.id); setForm({ name: user.name, email: user.email, role: user.role, status: user.status }); setValidation({}); setDialogOpen(true) }
  const closeDialog = () => { if (!saving) setDialogOpen(false) }

  const saveUser = async (event) => {
    event.preventDefault()
    const nextValidation = {}
    if (!form.name.trim()) nextValidation.name = 'Name is required.'
    if (!form.email.trim()) nextValidation.email = 'Email is required.'
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) nextValidation.email = 'Enter a valid email.'
    setValidation(nextValidation)
    if (Object.keys(nextValidation).length) return
    setSaving(true)
    await new Promise((resolve) => window.setTimeout(resolve, 350))
    setUsers((currentUsers) => editingId ? currentUsers.map((user) => user.id === editingId ? { ...user, ...form, name: form.name.trim(), email: form.email.trim().toLowerCase() } : user) : [...currentUsers, { ...form, id: `user-${Date.now()}`, name: form.name.trim(), email: form.email.trim().toLowerCase() }])
    setSaving(false)
    setDialogOpen(false)
    setFeedback({ open: true, severity: 'success', message: editingId ? 'User details updated.' : 'User added to the workspace.' })
  }

  const toggleStatus = async (user) => {
    setSaving(true)
    await new Promise((resolve) => window.setTimeout(resolve, 250))
    setUsers((currentUsers) => currentUsers.map((item) => item.id === user.id ? { ...item, status: item.status === 'Active' ? 'Inactive' : 'Active' } : item))
    setSaving(false)
    setFeedback({ open: true, severity: 'success', message: `${user.name} is now ${user.status === 'Active' ? 'inactive' : 'active'}.` })
  }

  return <Box><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} gap={2} sx={{ mb: 4 }}><Box><Typography sx={{ color: 'primary.main', fontSize: '0.72rem', fontWeight: 750, letterSpacing: '0.14em', textTransform: 'uppercase', mb: 1 }}>Workspace</Typography><Typography variant="h1" sx={{ mb: 1 }}>User & Access Management</Typography><Typography sx={{ color: 'text.secondary', maxWidth: 650 }}>Manage who can access this Nudge.ai workspace. Changes are stored as local prototype state.</Typography></Box><Button variant="contained" startIcon={<Plus size={17} />} onClick={openAdd}>Add user</Button></Stack><Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}><Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="h2">Workspace members</Typography><Typography sx={{ mt: 0.5, color: 'text.secondary', fontSize: '0.82rem' }}>{users.length} mock users · Owner controls</Typography></Box>{users.length === 0 ? <Box sx={{ p: 7, textAlign: 'center' }}><UserRound size={28} color="#B9602C" /><Typography variant="h2" sx={{ mt: 1 }}>No users yet</Typography><Typography sx={{ color: 'text.secondary', mb: 2 }}>Add a user to get started.</Typography><Button onClick={openAdd} variant="outlined">Add first user</Button></Box> : <Box sx={{ overflowX: 'auto' }}><Table aria-label="Workspace users"><TableHead><TableRow><TableCell>Name</TableCell><TableCell>Role</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>{users.map((user) => <TableRow key={user.id} hover><TableCell><Typography sx={{ fontWeight: 650, fontSize: '0.86rem' }}>{user.name}</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.76rem' }}>{user.email}</Typography></TableCell><TableCell><Chip label={user.role} size="small" sx={{ bgcolor: user.role === 'Owner' ? '#F0E1D2' : '#F4F0EA', color: user.role === 'Owner' ? 'primary.dark' : 'text.secondary', fontWeight: 650 }} /></TableCell><TableCell><Chip icon={<Check size={13} />} label={user.status} size="small" color={user.status === 'Active' ? 'success' : 'default'} variant={user.status === 'Active' ? 'filled' : 'outlined'} /></TableCell><TableCell align="right"><Button size="small" startIcon={<Edit3 size={14} />} onClick={() => openEdit(user)}>Edit</Button><Button size="small" color="inherit" startIcon={<UserRoundX size={14} />} onClick={() => toggleStatus(user)} disabled={saving}>{user.status === 'Active' ? 'Deactivate' : 'Activate'}</Button></TableCell></TableRow>)}</TableBody></Table></Box>}</Paper><Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm"><Box component="form" onSubmit={saveUser} noValidate><DialogTitle>{editingId ? 'Edit user details' : 'Add a user'}</DialogTitle><DialogContent><Stack spacing={2.2} sx={{ pt: 1 }}><TextField label="Full name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} error={Boolean(validation.name)} helperText={validation.name} autoFocus fullWidth /><TextField label="Email address" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} error={Boolean(validation.email)} helperText={validation.email} fullWidth /><FormControl fullWidth><InputLabel id="role-label">Role</InputLabel><Select labelId="role-label" label="Role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><MenuItem value="Owner">Owner</MenuItem><MenuItem value="Employee">Employee</MenuItem></Select></FormControl><FormControl fullWidth><InputLabel id="status-label">Account status</InputLabel><Select labelId="status-label" label="Account status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><MenuItem value="Active">Active</MenuItem><MenuItem value="Inactive">Inactive</MenuItem></Select></FormControl></Stack></DialogContent><DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={closeDialog} disabled={saving}>Cancel</Button><Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add user'}</Button></DialogActions></Box></Dialog><Snackbar open={feedback.open} autoHideDuration={3500} onClose={() => setFeedback({ ...feedback, open: false })} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}><Alert severity={feedback.severity} onClose={() => setFeedback({ ...feedback, open: false })}>{feedback.message}</Alert></Snackbar></Box>
}
