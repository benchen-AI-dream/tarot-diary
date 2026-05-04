import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiKey, setApiKey, clearApiKey, testApiKey } from '../services/apiKeyService'

function SettingsPage() {
  const navigate = useNavigate()
  const [keyInput, setKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [testStatus, setTestStatus] = useState('idle')
  const [testError, setTestError] = useState('')
  const [savedStatus, setSavedStatus] = useState('idle')

  useEffect(() => {
    setKeyInput(getApiKey())
  }, [])

  const handleTest = async () => {
    setTestStatus('testing')
    setTestError('')
    const result = await testApiKey(keyInput)
    if (result.ok) {
      setTestStatus('success')
    } else {
      setTestStatus('error')
      setTestError(result.error || '未知錯誤')
    }
  }

  const handleSave = () => {
    setApiKey(keyInput)
    setSavedStatus('saved')
    setTimeout(() => setSavedStatus('idle'), 2000)
  }

  const handleClear = () => {
    clearApiKey()
    setKeyInput('')
    setTestStatus('idle')
    setSavedStatus('cleared')
    setTimeout(() => setSavedStatus('idle'), 2000)
  }

  const linkClass = "text-ember-300 hover:text-ember-200 underline ml-1"
  const inputClass = "w-full bg-ink-950/50 border border-ink-600 focus:border-ember-400 rounded-xl px-4 py-3 pr-20 text-cream-50 placeholder-cream-200/30 outline-none transition-colors font-mono text-sm"

  return (
    <div className="min-h-screen px-6 pt-32 pb-16">
      <div className="max-w-2xl mx-auto">

        <div className="text-center mb-12">
          <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-3">
            · CHAPTER · 03
          </p>
          <h1 className="font-display text-5xl font-bold text-cream-50 tracking-wider">
            設定
          </h1>
          <p className="text-cream-200/50 text-sm tracking-[0.3em] mt-2">
            S E T T I N G S
          </p>
        </div>

        <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-6 mb-6">
          <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-4">
            · ABOUT THE API KEY
          </p>
          <div className="space-y-3 text-cream-200/70 text-sm leading-relaxed font-serif-tc">
            <p>這個 App 透過 Google Gemini AI 為你解讀塔羅牌。為了保障你的資料隱私、避免使用他人的額度，你需要使用自己的 Gemini API Key。</p>
            <div className="text-cream-200/50 text-xs space-y-1">
              <p>· 你的 API Key 只會儲存在這台裝置的瀏覽器中，不會上傳到任何伺服器</p>
              <p>· Key 只在你與 Google 之間使用，作者完全不會看到也碰不到</p>
              <p>· Gemini 提供慷慨的免費額度，日常抽牌完全免費</p>
            </div>
          </div>
        </div>

        <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-6 mb-6">
          <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-4">
            · HOW TO GET A KEY
          </p>
          <ol className="space-y-2 text-cream-200/70 text-sm font-serif-tc list-decimal list-inside leading-relaxed">
            <li>前往 <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className={linkClass}>Google AI Studio</a></li>
            <li>用 Google 帳號登入（一般 Gmail 即可）</li>
            <li>點擊「Create API key」</li>
            <li>選擇或建立一個 Google Cloud 專案（免費）</li>
            <li>複製出現的 Key（以 AIzaSy 開頭），貼到下方輸入框</li>
          </ol>
          <p className="text-cream-200/40 text-xs mt-4 font-mono tracking-widest">
            · 整個流程約 1 分鐘 · 完全免費 ·
          </p>
        </div>

        <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-6 mb-6">
          <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-4">
            · YOUR API KEY
          </p>

          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => { setKeyInput(e.target.value); setTestStatus('idle') }}
              placeholder="AIzaSy..."
              className={inputClass}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-cream-200/50 hover:text-ember-300 text-xs font-mono tracking-widest"
            >
              {showKey ? '隱藏' : '顯示'}
            </button>
          </div>

          {testStatus === 'success' && (
            <div className="mt-3 px-4 py-2 bg-ember-500/10 border border-ember-400/40 rounded-lg">
              <p className="text-ember-300 text-xs">● 連線成功 · API Key 有效</p>
            </div>
          )}
          {testStatus === 'error' && (
            <div className="mt-3 px-4 py-2 bg-blood-600/10 border border-blood-600/40 rounded-lg">
              <p className="text-blood-500 text-xs">連線失敗：{testError}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mt-5">
            <button
              onClick={handleTest}
              disabled={!keyInput.trim() || testStatus === 'testing'}
              className="px-5 py-2.5 border border-ember-400 text-ember-300 hover:bg-ember-500/10 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
            >
              {testStatus === 'testing' ? '測試中⋯⋯' : '· TEST · 測試連線'}
            </button>
            <button
              onClick={handleSave}
              disabled={!keyInput.trim()}
              className="px-5 py-2.5 bg-ember-500 hover:bg-ember-400 disabled:opacity-40 disabled:cursor-not-allowed text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold transition-colors"
            >
              · SAVE · 保存
            </button>
            {keyInput && (
              <button
                onClick={handleClear}
                className="px-5 py-2.5 border border-blood-600/60 text-blood-500 hover:bg-blood-600/10 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
              >
                · CLEAR · 清除
              </button>
            )}
          </div>

          {savedStatus === 'saved' && (
            <p className="mt-4 text-ember-400 text-xs font-mono tracking-widest">● 已保存</p>
          )}
          {savedStatus === 'cleared' && (
            <p className="mt-4 text-cream-200/60 text-xs font-mono tracking-widest">已清除 · 將使用本地解讀</p>
          )}
        </div>

        <div className="text-center">
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2.5 border border-ink-600 hover:border-ember-400 text-cream-100 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
          >
            · BACK · 返回抽牌
          </button>
        </div>

      </div>
    </div>
  )
}

export default SettingsPage