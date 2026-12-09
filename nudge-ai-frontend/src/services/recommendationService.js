import { buildAnalyticsSummary, buildCategoryPerformance, formatAnalyticsCurrency } from '../utils/analyticsCalculations'

const STORAGE_KEY = 'nudge-ai-recommendation-state'
const readState = () => { try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') } catch { return {} } }
const saveState = (state) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))

export const buildRecommendations = (rows) => {
  if (!rows.length) return []
  const summary = buildAnalyticsSummary(rows)
  const categories = buildCategoryPerformance(rows)
  const top = categories[0]
  const recommendations = [
    { id: 'protect-top-category', priority: 'high', title: `Protect ${top?.name || 'the leading category'}`, reason: `${top?.name || 'The leading category'} contributes ${formatAnalyticsCurrency(top?.revenue || 0)} in revenue, making it the clearest concentration to monitor.`, objective: 'Protect the strongest revenue contributor.', steps: ['Review its recent trend in Analytics.', 'Confirm inventory and channel coverage.', 'Set a weekly review owner.'], metric: formatAnalyticsCurrency(top?.revenue || 0) },
    { id: 'review-margin', priority: summary.margin < 30 ? 'high' : 'medium', title: 'Review gross margin drivers', reason: `Observed gross margin is ${summary.margin}%. Compare product cost and price mix before changing prices.`, objective: 'Improve decision quality around profitability.', steps: ['Sort products by profit in Analytics.', 'Check cost assumptions in the source data.', 'Test one focused pricing or mix hypothesis.'], metric: `${summary.margin}% margin` },
    { id: 'set-operating-rhythm', priority: 'low', title: 'Establish a weekly performance review', reason: `${summary.orders} available orders provide a useful baseline for a recurring review of revenue, units, and category mix.`, objective: 'Turn analysis into a repeatable operating habit.', steps: ['Export the weekly report.', 'Review open risks and completed actions.', 'Record one decision and its owner.'], metric: `${summary.orders} orders` },
  ]
  const state = readState()
  return recommendations.map((item) => ({ ...item, status: state[item.id] || 'open' }))
}

export const updateRecommendationStatus = (id, status) => { const state = readState(); state[id] = status; saveState(state); return state }
