import { useState } from 'react'
import { Alert, Box, Button, CircularProgress, Divider, Paper, Stack as MuiStack, TextField, Typography } from '@mui/material'
const Stack = ({ alignItems, justifyContent, sx, ...props }) => <MuiStack {...props} sx={{ ...sx, ...(alignItems ? { alignItems } : {}), ...(justifyContent ? { justifyContent } : {}) }} />
import { ArrowRight, BrainCircuit, KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const demoUsers = [{ label: 'Owner demo', email: 'owner@nudge.ai', icon: ShieldCheck }, { label: 'Employee demo', email: 'employee@nudge.ai', icon: UserRound }]

export default function LoginPage() {
  const { isAuthenticated, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [validation, setValidation] = useState({})

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextValidation = {}
    if (!form.email.trim()) nextValidation.email = 'Email is required.'
    if (!form.password) nextValidation.password = 'Password is required.'
    setValidation(nextValidation)
    setError('')
    if (Object.keys(nextValidation).length) return
    try {
      await login(form)
      navigate(location.state?.from || '/dashboard', { replace: true })
    } catch (loginError) {
      setError(loginError.message)
    }
  }

  const fillDemo = (email) => {
    setForm({ email, password: 'demo123' })
    setValidation({})
    setError('')
  }

  return <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { md: 'minmax(380px, 0.85fr) 1.15fr' }, bgcolor: 'background.default' }}><Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', justifyContent: 'space-between', p: 7, bgcolor: 'primary.dark', color: 'primary.contrastText' }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}><Box sx={{ width: 32, height: 32, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,0.16)', borderRadius: 1.2 }}><BrainCircuit size={19} /></Box><Typography sx={{ fontWeight: 750, fontSize: '1.2rem' }}>nudge<span style={{ color: '#E8B18A' }}>.ai</span></Typography></Box><Box><Typography sx={{ maxWidth: 480, fontSize: 'clamp(2.2rem, 4vw, 4.2rem)', lineHeight: 1.02, fontWeight: 650, letterSpacing: '-0.055em', mb: 2.5 }}>Make better decisions, sooner.</Typography><Typography sx={{ color: 'rgba(255,252,247,0.72)', maxWidth: 430, lineHeight: 1.7 }}>A calm, focused workspace for understanding performance and finding the signal in your business data.</Typography></Box><Typography sx={{ color: 'rgba(255,252,247,0.55)', fontSize: '0.78rem' }}>Nudge.ai · Business intelligence prototype</Typography></Box><Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 2.5, sm: 5 } }}><Paper elevation={0} sx={{ width: '100%', maxWidth: 430, p: { xs: 3, sm: 5 }, border: '1px solid', borderColor: 'divider' }}><Box sx={{ display: { md: 'none' }, alignItems: 'center', gap: 1, mb: 5 }}><Box sx={{ width: 29, height: 29, display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 1 }}><BrainCircuit size={17} /></Box><Typography sx={{ fontWeight: 750 }}>nudge<span style={{ color: '#B9602C' }}>.ai</span></Typography></Box><Typography sx={{ color: 'primary.main', fontSize: '0.72rem', fontWeight: 750, letterSpacing: '0.14em', textTransform: 'uppercase', mb: 1 }}>Welcome back</Typography><Typography variant="h1" sx={{ fontSize: '2rem', mb: 1 }}>Sign in to Nudge.ai</Typography><Typography sx={{ color: 'text.secondary', fontSize: '0.9rem', mb: 3.5 }}>Use a demo account to explore the prototype.</Typography>{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}<Box component="form" onSubmit={submit} noValidate><Stack spacing={2}><TextField label="Email address" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} error={Boolean(validation.email)} helperText={validation.email} autoComplete="email" fullWidth /><TextField label="Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} error={Boolean(validation.password)} helperText={validation.password || 'Demo password: demo123'} autoComplete="current-password" fullWidth /><Button type="submit" variant="contained" size="large" disabled={loading} endIcon={loading ? <CircularProgress size={16} color="inherit" /> : <ArrowRight size={17} />} sx={{ mt: 1, py: 1.3 }}>{loading ? 'Signing in…' : 'Sign in'}</Button></Stack></Box><Divider sx={{ my: 3 }}>or try a demo role</Divider><Stack spacing={1.1}>{demoUsers.map(({ label, email, icon: Icon }) => <Button key={email} variant="outlined" onClick={() => fillDemo(email)} startIcon={<Icon size={16} />} sx={{ justifyContent: 'flex-start', py: 1.1, color: 'text.primary', borderColor: 'divider' }}><Box sx={{ textAlign: 'left' }}><Typography sx={{ fontSize: '0.84rem', fontWeight: 650 }}>{label}</Typography><Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>{email}</Typography></Box></Button>)}</Stack><Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 3, color: 'text.secondary' }}><KeyRound size={14} style={{ marginTop: 3, flexShrink: 0 }} /><Typography sx={{ fontSize: '0.72rem', lineHeight: 1.5 }}>Prototype only. This sign-in simulates authentication locally; passwords are not securely authenticated.</Typography></Box></Paper></Box></Box>
}
