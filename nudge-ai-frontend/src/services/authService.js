const SESSION_KEY = 'nudge-ai-demo-session'

const demoAccounts = {
  owner: { id: 'user-owner', name: 'Ava Morgan', email: 'owner@nudge.ai', role: 'Owner', initials: 'AM' },
  employee: { id: 'user-employee', name: 'Eli Parker', email: 'employee@nudge.ai', role: 'Employee', initials: 'EP' },
}

const wait = (duration = 450) => new Promise((resolve) => window.setTimeout(resolve, duration))

export const authService = {
  async login({ email, password }) {
    await wait()
    const account = Object.values(demoAccounts).find((user) => user.email === email.trim().toLowerCase())
    if (!account || password !== 'demo123') throw new Error('Use one of the demo accounts with password demo123.')
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(account))
    return account
  },

  async logout() {
    await wait(200)
    window.localStorage.removeItem(SESSION_KEY)
  },

  getSession() {
    try {
      const storedSession = window.localStorage.getItem(SESSION_KEY)
      return storedSession ? JSON.parse(storedSession) : null
    } catch {
      window.localStorage.removeItem(SESSION_KEY)
      return null
    }
  },

  getDemoAccounts() {
    return demoAccounts
  },
}
