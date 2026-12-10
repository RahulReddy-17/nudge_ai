import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { appTheme } from './theme'
import { AuthProvider } from './context/AuthContext.jsx'
import AppLayout from './components/AppLayout'
import { OwnerRoute, ProtectedRoute } from './components/RouteGuards'
import LoginPage from './pages/LoginPage'
import UserManagementPage from './pages/UserManagementPage'
import ExecutiveDashboardPage from './pages/ExecutiveDashboardPage'
import DataManagementPage from './pages/DataManagementPage'
import BusinessAnalyticsPage from './pages/BusinessAnalyticsPage'
import AIInsightsPage from './pages/AIInsightsPage'
import ForecastRiskPage from './pages/ForecastRiskPage'
import AssistantPage from './pages/AssistantPage'
import RecommendationsPage from './pages/RecommendationsPage'
import ReportsPage from './pages/ReportsPage'

function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route element={<AppLayout mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} onMenuClick={() => setMobileOpen(true)} />}>
                <Route path="/dashboard" element={<ExecutiveDashboardPage />} />
                <Route path="/data-management" element={<DataManagementPage />} />
                <Route path="/analytics" element={<BusinessAnalyticsPage />} />
                <Route path="/ai-insights" element={<AIInsightsPage />} />
                <Route path="/forecasting-risk" element={<ForecastRiskPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/recommendations" element={<RecommendationsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route element={<OwnerRoute />}>
                  <Route path="/access-management" element={<UserManagementPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
