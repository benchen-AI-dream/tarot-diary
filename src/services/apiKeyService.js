// ============================================================
// API Key 管理服務
// ============================================================
// 將使用者的 Gemini API Key 存在他們自己的瀏覽器 LocalStorage。
// Key 不會傳到任何伺服器,只會在使用者本機與 Google API 之間使用。
// ============================================================

const STORAGE_KEY = 'tarot-diary:gemini-api-key'

/**
 * 取得已儲存的 Key(沒有則回傳空字串)
 */
export function getApiKey() {
  try {
    return localStorage.getItem(STORAGE_KEY) || ''
  } catch (err) {
    console.error('讀取 API Key 失敗:', err)
    return ''
  }
}

/**
 * 儲存 Key
 */
export function setApiKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem(STORAGE_KEY, key.trim())
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
    return true
  } catch (err) {
    console.error('儲存 API Key 失敗:', err)
    return false
  }
}

/**
 * 清除 Key
 */
export function clearApiKey() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (err) {
    console.error('清除 API Key 失敗:', err)
  }
}

/**
 * 是否已設定 Key
 */
export function hasApiKey() {
  return getApiKey().length > 0
}

/**
 * 測試 API Key 是否有效(發送一個極短的測試請求)
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function testApiKey(key) {
  if (!key || !key.trim()) {
    return { ok: false, error: 'API Key 為空' }
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key.trim())}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Hi' }] }],
          generationConfig: { maxOutputTokens: 5 },
        }),
      }
    )

    if (response.ok) {
      return { ok: true }
    }

    const errorData = await response.json().catch(() => ({}))
    const errorMessage = errorData?.error?.message || `HTTP ${response.status}`
    return { ok: false, error: errorMessage }
  } catch (err) {
    return { ok: false, error: err.message || '網路錯誤' }
  }
}