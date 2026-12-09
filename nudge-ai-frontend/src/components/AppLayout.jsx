import { useMemo } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Avatar, Box, Button, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Tooltip, Typography } from '@mui/material'
import { BarChart3, BrainCircuit, Database, Gauge, LogOut, Menu, MessageSquareText, ShieldCheck, Sparkles, UsersRound, X, ClipboardCheck, FileText } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

const navSections = [
  { label: 'Overview', items: [{ label: 'Executive Dashboard', path: '/dashboard', icon: Gauge }] },
  { label: 'Explore', items: [{ label: 'Data Management', path: '/data-management', icon: Database }, { label: 'Business Analytics', path: '/analytics', icon: BarChart3 }, { label: 'AI Insights', path: '/ai-insights', icon: Sparkles }, { label: 'Forecasting & Risk', path: '/forecasting-risk', icon: ShieldCheck }] },
  { label: 'Workspace', items: [{ label: 'AI Assistant', path: '/assistant', icon: MessageSquareText }, { label: 'Recommendations', path: '/recommendations', icon: ClipboardCheck }, { label: 'Reports & Export', path: '/reports', icon: FileText }, { label: 'Users & Access', path: '/access-management', icon: UsersRound }] },
]

const sidebarStyles = { background: 'linear-gradient(180deg, #1F4138 0%, #17382F 100%)', color: '#F7F4EC' }

function Navigation({ onNavigate, role }) {
  const visibleSections = navSections.map((section) => ({ ...section, items: section.items.filter((item) => role === 'Owner' || item.path !== '/access-management') })).filter((section) => section.items.length)
  return <Box component="nav" aria-label="Primary navigation" sx={{ flex: '1 1 auto', minHeight: 0, px: 1.25, py: 2.5, overflowY: 'auto', overflowX: 'hidden', scrollbarWidth: 'thin', scrollbarColor: 'rgba(247,244,236,0.28) transparent', '&::-webkit-scrollbar': { width: 6 }, '&::-webkit-scrollbar-track': { background: 'transparent' }, '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(247,244,236,0.28)', borderRadius: 6 } }}>{visibleSections.map((section) => <Box key={section.label} sx={{ mb: 2.5 }}>{/* Navigation groups remain compact and readable when the list scrolls. */}<Typography sx={{ px: 1.5, mb: 0.75, color: 'rgba(247,244,236,0.5)', fontSize: '0.64rem', fontWeight: 750, letterSpacing: '0.14em', textTransform: 'uppercase' }}>{section.label}</Typography><List disablePadding>{section.items.map(({ label, path, icon: Icon }) => <ListItemButton key={path} component={NavLink} to={path} onClick={onNavigate} sx={{ minHeight: 43, mb: 0.45, px: 1.5, borderRadius: 1.6, color: 'rgba(247,244,236,0.7)', '& .MuiListItemIcon-root': { color: 'inherit', minWidth: 34 }, '& .MuiListItemText-primary': { whiteSpace: 'nowrap' }, '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' }, '&:focus-visible': { outline: '2px solid #E6A15A', outlineOffset: -2 }, '&.active': { color: '#fff', bgcolor: 'rgba(232, 190, 137, 0.2)', boxShadow: 'inset 3px 0 0 #E6A15A', fontWeight: 700 }, '&.active .MuiListItemIcon-root': { color: '#E6A15A' } }}><ListItemIcon><Icon size={18} strokeWidth={1.85} /></ListItemIcon><ListItemText primary={label} slotProps={{ primary: { sx: { fontSize: '0.86rem', fontWeight: 'inherit', letterSpacing: '-0.01em' } } }} /></ListItemButton>)}</List></Box>)}</Box>
}

function Logo({ compact = false }) {
  return <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.15 }}><Box sx={{ width: compact ? 29 : 32, height: compact ? 29 : 32, display: 'grid', placeItems: 'center', bgcolor: '#E6A15A', color: '#17382F', borderRadius: 1.35, transform: 'rotate(-4deg)' }}><BrainCircuit size={compact ? 17 : 19} /></Box><Typography sx={{ fontWeight: 760, letterSpacing: '-0.045em', fontSize: compact ? '1.08rem' : '1.15rem', color: '#F7F4EC' }}>nudge<span style={{ color: '#E6A15A' }}>.ai</span></Typography></Box>
}

function Sidebar({ mobileOpen, onMobileClose }) {
  const { user } = useAuth()
  const content = <Box sx={{ ...sidebarStyles, width: 256, height: '100dvh', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}><Toolbar sx={{ flexShrink: 0, px: '22px !important', minHeight: '76px !important', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)' }}><Logo /><IconButton onClick={onMobileClose} sx={{ display: { md: 'none' }, color: 'inherit' }} aria-label="Close navigation"><X size={19} /></IconButton></Toolbar><Navigation onNavigate={onMobileClose} role={user?.role} /><Box sx={{ flexShrink: 0, mx: 1.5, mb: 2, p: 1.6, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 1.7, bgcolor: 'rgba(255,255,255,0.08)' }}><Typography sx={{ fontSize: '0.64rem', color: 'rgba(247,244,236,0.5)', letterSpacing: '0.13em', fontWeight: 750, mb: 0.7 }}>WORKSPACE</Typography><Typography sx={{ fontSize: '0.84rem', fontWeight: 680 }}>Acme Industries</Typography><Typography sx={{ fontSize: '0.72rem', color: 'rgba(247,244,236,0.62)', mt: 0.35 }}>{user?.role} access</Typography></Box></Box>
  return <><Box sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: 0, alignSelf: 'flex-start', flex: '0 0 256px', height: '100dvh', ...sidebarStyles }}>{content}</Box><Drawer open={mobileOpen} onClose={onMobileClose} ModalProps={{ keepMounted: true }} sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: 256, height: '100dvh', border: 0, ...sidebarStyles } }}>{content}</Drawer></>
}

function Topbar({ onMenuClick }) {
  const { user, logout, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const currentSection = useMemo(() => navSections.flatMap((section) => section.items).find((item) => item.path === location.pathname), [location.pathname])
  const handleLogout = async () => { await logout(); navigate('/login', { replace: true }) }
  return <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 10, height: { xs: 68, sm: 76 }, px: { xs: 1.5, sm: 3.5, lg: 5 }, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255, 251, 245, 0.9)', backdropFilter: 'blur(14px)' }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}><IconButton onClick={onMenuClick} sx={{ display: { md: 'none' }, color: 'secondary.dark' }} aria-label="Open navigation"><Menu size={20} /></IconButton><Box sx={{ minWidth: 0 }}><Typography sx={{ fontSize: '0.67rem', color: 'text.secondary', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 750 }}>Nudge.ai workspace</Typography><Typography noWrap sx={{ mt: 0.2, fontWeight: 720, fontSize: '0.96rem', letterSpacing: '-0.015em' }}>{currentSection?.label || 'Executive Dashboard'}</Typography></Box></Box><Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: .7, sm: 1.25 } }}><Tooltip title={`Current role: ${user?.role}`}><Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0.75, px: 1.15, py: 0.65, border: '1px solid', borderColor: 'divider', borderRadius: 5, color: 'secondary.dark', bgcolor: 'rgba(31,90,77,0.05)', fontSize: '0.74rem', fontWeight: 680 }}><UsersRound size={14} /> {user?.role}</Box></Tooltip><Typography sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.82rem', fontWeight: 680 }}>{user?.name}</Typography><Avatar sx={{ width: 35, height: 35, bgcolor: '#E6D2B9', color: 'secondary.dark', fontWeight: 760, fontSize: '0.78rem' }}>{user?.initials}</Avatar><Button onClick={handleLogout} disabled={loading} size="small" startIcon={<LogOut size={15} />} sx={{ minWidth: 0, color: 'text.secondary', display: { xs: 'none', sm: 'inline-flex' } }}>Log out</Button></Box></Box>
}

export default function AppLayout({ mobileOpen, onMobileClose, onMenuClick }) {
  return <Box sx={{ minHeight: '100dvh', display: 'flex', alignItems: 'flex-start', bgcolor: 'background.default' }}><Sidebar mobileOpen={mobileOpen} onMobileClose={onMobileClose} /><Box sx={{ flex: 1, minWidth: 0 }}><Topbar onMenuClick={onMenuClick} /><Box component="main" sx={{ p: { xs: 2, sm: 3.5, lg: 5 }, pb: { xs: 5, sm: 7 }, maxWidth: 1440, mx: 'auto' }}><Outlet /></Box></Box></Box>
}
