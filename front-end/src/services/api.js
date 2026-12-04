// Cliente HTTP centralizado para comunicação com a API Spring Boot + MySQL

const DEFAULT_API_BASE_URL = import.meta.env.VITE_API_URL || ''
const ENV_TENANT_ID = (import.meta.env.VITE_TENANT_ID || '').trim().toLowerCase()
const SESSION_STORAGE_TENANT_KEY = 'voluntariadpet_active_tenant'

export function resolveActiveTenantId(searchOverride) {
  if (typeof window !== 'undefined') {
    try {
      const searchStr =
        typeof searchOverride === 'string'
          ? searchOverride
          : window.location.search
      const params = new URLSearchParams(searchStr)
      const fromUrl = (params.get('ong') || params.get('tenant') || '')
        .trim()
        .toLowerCase()
      if (fromUrl && /^[a-z0-9_-]{2,32}$/.test(fromUrl)) {
        window.sessionStorage.setItem(SESSION_STORAGE_TENANT_KEY, fromUrl)
        return fromUrl
      }
      const fromSession = (
        window.sessionStorage.getItem(SESSION_STORAGE_TENANT_KEY) || ''
      )
        .trim()
        .toLowerCase()
      if (fromSession) return fromSession
    } catch {
      // ignore storage errors
    }
  }
  return ENV_TENANT_ID || ''
}

export function getAuthSessionStorageKey() {
  const tenant = resolveActiveTenantId()
  return tenant
    ? `voluntariadpet_auth_session_${tenant}`
    : 'voluntariadpet_auth_session'
}

let unauthorizedHandler = null

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null
}

function getStoredAuthToken() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(getAuthSessionStorageKey())
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.token || null
  } catch {
    return null
  }
}

async function requestJson(path, options = {}) {
  const url = path.startsWith('http')
    ? path
    : DEFAULT_API_BASE_URL
      ? `${DEFAULT_API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
      : path.startsWith('/')
        ? path
        : `/${path}`

  const token = getStoredAuthToken()
  const tenantId = resolveActiveTenantId()
  const hasBody = options.body !== undefined && options.body !== null
  const headers = {
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (!response.ok) {
    let errorMsg = `Erro HTTP ${response.status}`
    try {
      const errBody = await response.json()
      if (errBody?.error) {
        errorMsg = errBody.error
      }
    } catch {
      // ignore parse error
    }

    if (
      response.status === 401 &&
      !path.includes('/api/staff/login') &&
      token
    ) {
      unauthorizedHandler?.(errorMsg)
    }

    const err = new Error(errorMsg)
    err.status = response.status
    throw err
  }

  if (response.status === 204) {
    return null
  }

  const rawText = await response.text()
  if (!rawText) {
    return null
  }

  try {
    return JSON.parse(rawText)
  } catch {
    throw new Error('Resposta inesperada do servidor. Tente novamente.')
  }
}

export const api = {
  // Healthcheck
  checkHealth: () => requestJson('/api/health'),

  // 1. Equipe & Autenticação
  resetDemoData: () =>
    requestJson('/api/staff/reset-demo', {
      method: 'POST',
    }),
  loginStaff: (payload) =>
    requestJson('/api/staff/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createAccessRequest: (payload) =>
    requestJson('/api/staff/access-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listAccessRequests: () => requestJson('/api/staff/access-requests'),
  approveAccessRequest: (requestId) =>
    requestJson(`/api/staff/access-requests/${encodeURIComponent(requestId)}/approve`, {
      method: 'PATCH',
    }),
  rejectAccessRequest: (requestId) =>
    requestJson(`/api/staff/access-requests/${encodeURIComponent(requestId)}/reject`, {
      method: 'PATCH',
    }),
  getMyStaffProfile: () => requestJson('/api/staff/me'),
  updateStaffProfile: (_id, payload) =>
    requestJson('/api/staff/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getBrandingConfig: () => requestJson('/api/staff/branding'),
  updateBrandingConfig: (payload) =>
    requestJson('/api/staff/branding', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  listStaffMembers: () => requestJson('/api/staff/members'),
  updateStaffMember: (memberId, payload) =>
    requestJson(`/api/staff/members/${encodeURIComponent(memberId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteStaffMember: (memberId) =>
    requestJson(`/api/staff/members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
    }),

  // 2. Animais Resgatados
  listAnimals: () => requestJson('/api/animals'),
  listAvailableAnimals: () => requestJson('/api/animals/available'),
  createAnimal: (payload) =>
    requestJson('/api/animals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAnimal: (id, payload) =>
    requestJson(`/api/animals/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteAnimal: (id) =>
    requestJson(`/api/animals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // 3. Lares Temporários
  listFosterHomes: () => requestJson('/api/foster-homes'),
  createFosterHome: (payload) =>
    requestJson('/api/foster-homes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFosterHome: (homeId, payload) =>
    requestJson(`/api/foster-homes/${encodeURIComponent(homeId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteFosterHome: (homeId) =>
    requestJson(`/api/foster-homes/${encodeURIComponent(homeId)}`, {
      method: 'DELETE',
    }),
  allocateAnimalToFosterHome: (homeId, payload) =>
    requestJson(`/api/foster-homes/${encodeURIComponent(homeId)}/allocations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  removeFosterAllocation: (homeId, allocationId) =>
    requestJson(
      `/api/foster-homes/${encodeURIComponent(homeId)}/allocations/${encodeURIComponent(allocationId)}`,
      {
        method: 'DELETE',
      },
    ),

  // 4. Feira de Adoção, Baias QR Code & Termo Digital SHA-256
  listFairPens: () => requestJson('/api/fair/pens'),
  getFairPenByNumber: (number) =>
    requestJson(`/api/fair/pens/by-number/${encodeURIComponent(number)}`),
  createFairPen: (payload) =>
    requestJson('/api/fair/pens', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFairPen: (penId, payload) =>
    requestJson(`/api/fair/pens/${encodeURIComponent(penId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteFairPen: (penId) =>
    requestJson(`/api/fair/pens/${encodeURIComponent(penId)}`, {
      method: 'DELETE',
    }),
  addAnimalToFairPen: (penId, payload) =>
    requestJson(`/api/fair/pens/${encodeURIComponent(penId)}/animals`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFairPenAnimal: (penId, penAnimalId, payload) =>
    requestJson(
      `/api/fair/pens/${encodeURIComponent(penId)}/animals/${encodeURIComponent(penAnimalId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    ),
  removeAnimalFromFairPen: (penId, penAnimalId) =>
    requestJson(
      `/api/fair/pens/${encodeURIComponent(penId)}/animals/${encodeURIComponent(penAnimalId)}`,
      {
        method: 'DELETE',
      },
    ),
  listAdoptions: () => requestJson('/api/fair/adoptions'),
  confirmAdoption: (payload) =>
    requestJson('/api/fair/adoptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // 5. Pós-Adoção, Check-in & SOS Pré-Devolução
  listJourneyPhases: () => requestJson('/api/post-adoption/journey-phases'),
  listCheckIns: () => requestJson('/api/post-adoption/check-ins'),
  createCheckIn: (payload) =>
    requestJson('/api/post-adoption/check-ins', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCheckIn: (checkInId) =>
    requestJson(`/api/post-adoption/check-ins/${encodeURIComponent(checkInId)}`, {
      method: 'DELETE',
    }),
  listSosAlerts: () => requestJson('/api/post-adoption/sos-alerts'),
  createSosAlert: (payload) =>
    requestJson('/api/post-adoption/sos-alerts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resolveSosAlert: (alertId) =>
    requestJson(
      `/api/post-adoption/sos-alerts/${encodeURIComponent(alertId)}/resolve`,
      {
        method: 'PATCH',
      },
    ),
  deleteSosAlert: (alertId) =>
    requestJson(`/api/post-adoption/sos-alerts/${encodeURIComponent(alertId)}`, {
      method: 'DELETE',
    }),

  // 6. Financeiro, Cotas, Transparência & Bot Telegram
  getPixInfo: () => requestJson('/api/finance/pix-info'),
  listQuotas: () => requestJson('/api/finance/quotas'),
  createQuota: (payload) =>
    requestJson('/api/finance/quotas', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateQuota: (quotaId, payload) =>
    requestJson(`/api/finance/quotas/${encodeURIComponent(quotaId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteQuota: (quotaId) =>
    requestJson(`/api/finance/quotas/${encodeURIComponent(quotaId)}`, {
      method: 'DELETE',
    }),
  sponsorQuota: (quotaId, payload) =>
    requestJson(`/api/finance/quotas/${encodeURIComponent(quotaId)}/sponsor`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listTransparencyReports: () =>
    requestJson('/api/finance/transparency/reports'),
  createTransparencyMonth: (payload) =>
    requestJson('/api/finance/transparency/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  launchExpense: (payload) =>
    requestJson('/api/finance/transparency/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateExpense: (expenseId, payload) =>
    requestJson(
      `/api/finance/transparency/expenses/${encodeURIComponent(expenseId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    ),
  deleteExpense: (expenseId) =>
    requestJson(
      `/api/finance/transparency/expenses/${encodeURIComponent(expenseId)}`,
      {
        method: 'DELETE',
      },
    ),
  launchIncome: (payload) =>
    requestJson('/api/finance/transparency/incomes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateIncome: (incomeId, payload) =>
    requestJson(
      `/api/finance/transparency/incomes/${encodeURIComponent(incomeId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    ),
  deleteIncome: (incomeId) =>
    requestJson(
      `/api/finance/transparency/incomes/${encodeURIComponent(incomeId)}`,
      {
        method: 'DELETE',
      },
    ),
  getTelegramBotConfig: () => requestJson('/api/finance/telegram-bot'),
  updateTelegramBotConfig: (payload) =>
    requestJson('/api/finance/telegram-bot', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  addTelegramSender: (payload) =>
    requestJson('/api/finance/telegram-bot/senders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  removeTelegramSender: (senderId) =>
    requestJson(
      `/api/finance/telegram-bot/senders/${encodeURIComponent(senderId)}`,
      {
        method: 'DELETE',
      },
    ),
  simulateTelegramOcr: () =>
    requestJson('/api/finance/telegram-bot/simulate-ocr', {
      method: 'POST',
    }),
}
