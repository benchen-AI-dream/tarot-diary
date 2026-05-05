// ============================================================
// 日記儲存服務
// ============================================================
// 封裝所有日記資料的讀寫邏輯。
// 目前使用瀏覽器 LocalStorage,未來可替換為 Supabase / Google Sheets,
// 只需修改這個檔案,App 其他地方不用動。
// ============================================================

const STORAGE_KEY = 'tarot-diary:entries'

/**
 * 取得所有日記(按時間從新到舊排序)
 */
export function getAllEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const entries = JSON.parse(raw)
    // 向下相容:舊資料沒有 spread 欄位,根據 cards 數量推斷
    const normalized = entries.map(entry => normalizeEntry(entry))
    // 按 createdAt 由新到舊排序
    return normalized.sort((a, b) => b.createdAt - a.createdAt)
  } catch (err) {
    console.error('讀取日記失敗:', err)
    return []
  }
}

// 向下相容:幫舊日記補上 spread 欄位
function normalizeEntry(entry) {
  if (entry.spread) return entry  // 新資料,已有 spread

  // 舊資料:依 cards 長度推斷
  const cardCount = entry.cards?.length || 1
  const inferredSpread = cardCount === 1 ? 'single' : 'triple'

  return {
    ...entry,
    spread: inferredSpread,
  }
}

/**
 * 取得單一日記(用 id)
 */
export function getEntryById(id) {
  return getAllEntries().find(e => e.id === id) || null
}

/**
 * 新增日記
 * @param {Object} entry - 日記內容
 * @returns {Object} 新增後的日記(含 id 與 createdAt)
 */
export function addEntry(entry) {
  const entries = getAllEntries()
  const newEntry = {
    id: generateId(),
    createdAt: Date.now(),
    ...entry,
  }
  entries.unshift(newEntry)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  return newEntry
}

/**
 * 更新日記(主要用於修改使用者的敘述欄)
 */
export function updateEntry(id, updates) {
  const entries = getAllEntries()
  const index = entries.findIndex(e => e.id === id)
  if (index === -1) return null

  entries[index] = {
    ...entries[index],
    ...updates,
    updatedAt: Date.now(),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  return entries[index]
}

/**
 * 刪除日記
 */
export function deleteEntry(id) {
  const entries = getAllEntries().filter(e => e.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

/**
 * 產生唯一 ID
 */
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * 格式化日期顯示
 */
export function formatDate(timestamp) {
  const d = new Date(timestamp)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}.${mm}.${dd} · ${hh}:${mi}`
}