import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { hasApiKey } from '../services/apiKeyService'

/**
 * API Key 守衛:檢查是否已設定 Key,沒有則彈出引導
 * 包在整個 App 外層,任何頁面都會檢查
 */
function ApiKeyGate({ children }) {
  const navigate = useNavigate()
  const [needsSetup, setNeedsSetup] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    setNeedsSetup(!hasApiKey())
  }, [])

  // 不擋路 — 使用者可以選擇「先用本地解讀」繼續
  const handleUseLocal = () => {
    setDismissed(true)
  }

  const handleGoSettings = () => {
    setDismissed(true)
    navigate('/settings')
  }

  if (!needsSetup || dismissed) {
    return children
  }

  return (
    <>
      {children}

      {/* 遮罩 */}
      <div className="fixed inset-0 z-[100] bg-ink-950/80 backdrop-blur-sm flex items-center justify-center p-6 animate-[fadeIn_0.4s_ease-out]">
        <div className="max-w-md w-full bg-ink-900 border border-ember-400/30 rounded-2xl p-8 shadow-[0_0_60px_rgba(212,165,116,0.12)]">

          {/* 發光球體 */}
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-ember-300 to-ember-700 blur-2xl opacity-50"></div>
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-ember-300 via-ember-500 to-ember-700 shadow-[0_0_40px_rgba(212,165,116,0.4)] flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-cream-50"></div>
            </div>
          </div>

          <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 text-center mb-3">
            · WELCOME · 歡迎
          </p>

          <h2 className="font-display text-2xl text-cream-50 text-center mb-4">
            先設定你的 AI 解讀
          </h2>

          <p className="text-cream-200/70 text-sm leading-relaxed font-serif-tc mb-6">
            這個塔羅日記透過 Google Gemini AI 為你解讀牌面。為了保護你的隱私、確保使用你自己的免費額度,請先設定一組屬於你自己的 API Key。
          </p>

          <div className="space-y-2.5 mb-6 text-cream-200/50 text-xs font-mono tracking-wide">
            <p>· 完全免費,約 1 分鐘設定</p>
            <p>· Key 只存在你的裝置,不會外傳</p>
            <p>· 也可以選擇先使用本地解讀</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleGoSettings}
              className="w-full py-3 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold shadow-[0_0_30px_rgba(212,165,116,0.25)] transition-colors"
            >
              · SET UP · 立即設定
            </button>
            <button
              onClick={handleUseLocal}
              className="w-full py-3 border border-ink-600 hover:border-ink-500 text-cream-200/70 hover:text-cream-100 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
            >
              先使用本地解讀
            </button>
          </div>

        </div>
      </div>
    </>
  )
}

export default ApiKeyGate