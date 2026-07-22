const API_BASE = '/api/v1'

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/dashboard`)
  if (!res.ok) throw new Error('Failed to fetch dashboard')
  return res.json()
}

export async function fetchAccountData(platform) {
  const res = await fetch(`${API_BASE}/dashboard/${platform}`)
  if (!res.ok) throw new Error(`Failed to fetch ${platform} data`)
  return res.json()
}

export async function fetchPosts() {
  const res = await fetch(`${API_BASE}/posts`)
  if (!res.ok) throw new Error('Failed to fetch posts')
  const json = await res.json()
  return json.data
}

export async function createPost(data) {
  const res = await fetch(`${API_BASE}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.errors?.join(', ') || 'Failed to create post')
  }
  return res.json()
}

export async function deletePost(id) {
  const res = await fetch(`${API_BASE}/posts/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete post')
  return res.json()
}

export async function publishPost(id) {
  const res = await fetch(`${API_BASE}/posts/${id}/publish`, { method: 'POST' })
  if (!res.ok) throw new Error('Failed to publish')
  return res.json()
}

export async function schedulePost(id, scheduledAt) {
  const res = await fetch(`${API_BASE}/posts/${id}/schedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scheduled_at: scheduledAt }),
  })
  if (!res.ok) throw new Error('Failed to schedule')
  return res.json()
}

export async function fetchAccounts() {
  const res = await fetch(`${API_BASE}/accounts/platforms`)
  if (!res.ok) throw new Error('Failed to fetch accounts')
  const json = await res.json()
  return json.data
}

export async function deleteAccount(id) {
  const res = await fetch(`${API_BASE}/accounts/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete account')
  return res.json()
}

export async function scanFolder(path) {
  const res = await fetch(`${API_BASE}/video_library/scan?path=${encodeURIComponent(path)}`)
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Failed to scan folder')
  }
  return res.json()
}

export async function suggestedFolders() {
  const res = await fetch(`${API_BASE}/video_library/suggested`)
  if (!res.ok) throw new Error('Failed to get suggested folders')
  return res.json()
}

export async function browseFolder(path) {
  const url = path
    ? `${API_BASE}/video_library/browse?path=${encodeURIComponent(path)}`
    : `${API_BASE}/video_library/browse`
  const res = await fetch(url)
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Failed to browse folder')
  }
  return res.json()
}

export async function fetchCalendar(start, end) {
  const params = new URLSearchParams()
  if (start) params.set('start', start)
  if (end) params.set('end', end)
  const res = await fetch(`${API_BASE}/calendar?${params}`)
  if (!res.ok) throw new Error('Failed to fetch calendar')
  const json = await res.json()
  return json.data
}
