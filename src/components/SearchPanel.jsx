import { useState, useMemo } from 'react'
import { cards, SPREADS } from '../data/cards'

/**
 * 搜尋面板
 *
 * Props:
 * - isOpen: 是否展開
 * - onClose: 關閉
 * - filters: { text, scopes, cardIds, spreads }
 * - onChange: (newFilters) => void
 */
function SearchPanel({ isOpen, onClose, filters, onChange }) {
  const [cardSearchInput, setCardSearchInput] = useState('')

  // 文字搜尋變化
  const updateText = (text) => {
    onChange({ ...filters, text })
  }

  // 範圍勾選切換
  const toggleScope = (scope) => {
    const newScopes = filters.scopes.includes(scope)
      ? filters.scopes.filter(s => s !== scope)
      : [...filters.scopes, scope]
    onChange({ ...filters, scopes: newScopes })
  }

  // 牌陣篩選切換
  const toggleSpread = (spreadId) => {
    const currentSpreads = filters.spreads || []
    const newSpreads = currentSpreads.includes(spreadId)
      ? currentSpreads.filter(s => s !== spreadId)
      : [...currentSpreads, spreadId]
    onChange({ ...filters, spreads: newSpreads })
  }

  // 卡牌篩選 - 加入
  const addCard = (cardId) => {
    if (filters.cardIds.includes(cardId)) return
    onChange({ ...filters, cardIds: [...filters.cardIds, cardId] })
    setCardSearchInput('')
  }

  // 卡牌篩選 - 移除
  const removeCard = (cardId) => {
    onChange({ ...filters, cardIds: filters.cardIds.filter(id => id !== cardId) })
  }

  // 清除全部
  const clearAll = () => {
    onChange({
      text: '',
      scopes: ['question', 'interpretation', 'note', 'date'],
      cardIds: [],
      spreads: [],
    })
    setCardSearchInput('')
  }

  // 搜尋符合的卡牌(用於顯示候選)
  const matchedCards = useMemo(() => {
    if (!cardSearchInput.trim()) return []
    const keyword = cardSearchInput.trim().toLowerCase()
    return cards.filter(card => {
      if (filters.cardIds.includes(card.id)) return false
      return (
        card.nameZh.includes(keyword) ||
        card.nameEn.toLowerCase().includes(keyword) ||
        (card.suit && card.suit.includes(keyword))
      )
    })
  }, [cardSearchInput, filters.cardIds])

  // 已選的卡牌物件
  const selectedCards = useMemo(() => {
    return filters.cardIds.map(id => cards.find(c => c.id === id)).filter(Boolean)
  }, [filters.cardIds])

  if (!isOpen) return null

  const scopeOptions = [
    { id: 'date', label: '日期' },
    { id: 'question', label: '問題' },
    { id: 'interpretation', label: '解讀' },
    { id: 'note', label: '心情' },
  ]

  const currentSpreads = filters.spreads || []

  return (
    <div className="bg-ink-900/80 backdrop-blur-sm border border-ember-400/30 rounded-2xl p-6 mb-6 animate-[fadeIn_0.3s_ease-out]">

      {/* 標頭 */}
      <div className="flex items-center justify-between mb-5">
        <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70">
          · SEARCH · 搜尋
        </p>
        <button
          onClick={onClose}
          className="text-cream-200/50 hover:text-ember-300 text-xs font-mono tracking-widest"
        >
          收合 ✕
        </button>
      </div>

      {/* 文字搜尋 */}
      <div className="mb-5">
        <label className="block text-cream-200/70 text-xs font-mono tracking-widest mb-2">
          關鍵字
        </label>
        <input
          type="text"
          value={filters.text}
          onChange={(e) => updateText(e.target.value)}
          placeholder="輸入要搜尋的關鍵字⋯⋯"
          className="w-full bg-ink-950/50 border border-ink-600 focus:border-ember-400 rounded-xl px-4 py-2.5 text-cream-50 placeholder-cream-200/30 outline-none font-serif-tc text-sm"
        />

        {/* 搜尋範圍 */}
        <div className="flex flex-wrap gap-2 mt-3">
          {scopeOptions.map(scope => {
            const active = filters.scopes.includes(scope.id)
            return (
              <button
                key={scope.id}
                onClick={() => toggleScope(scope.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-serif-tc tracking-wider transition-colors ${
                  active
                    ? 'bg-ember-500/20 border border-ember-400 text-ember-300'
                    : 'bg-ink-800 border border-ink-700 text-cream-200/50 hover:border-ink-600'
                }`}
              >
                {active ? '✓ ' : ''}{scope.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* 牌陣篩選 */}
      <div className="mb-5">
        <label className="block text-cream-200/70 text-xs font-mono tracking-widest mb-2">
          牌陣篩選
        </label>
        <div className="flex flex-wrap gap-2">
          {SPREADS.map(spread => {
            const active = currentSpreads.includes(spread.id)
            return (
              <button
                key={spread.id}
                onClick={() => toggleSpread(spread.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-serif-tc tracking-wider transition-colors ${
                  active
                    ? 'bg-ember-500/20 border border-ember-400 text-ember-300'
                    : 'bg-ink-800 border border-ink-700 text-cream-200/50 hover:border-ink-600'
                }`}
              >
                {active ? '✓ ' : ''}{spread.nameZh}{spread.subtitleZh ? ` (${spread.subtitleZh})` : ''}
              </button>
            )
          })}
        </div>
        {currentSpreads.length === 0 && (
          <p className="text-cream-200/30 text-[10px] mt-2 italic">
            (不選 = 全部牌陣)
          </p>
        )}
      </div>

      {/* 牌面篩選 */}
      <div className="mb-5">
        <label className="block text-cream-200/70 text-xs font-mono tracking-widest mb-2">
          牌面篩選
        </label>

        {/* 已選的牌 */}
        {selectedCards.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {selectedCards.map(card => (
              <button
                key={card.id}
                onClick={() => removeCard(card.id)}
                className="px-3 py-1.5 bg-ember-500/15 border border-ember-400/50 hover:border-blood-500 hover:bg-blood-600/10 rounded-full text-xs text-ember-300 hover:text-blood-500 font-serif-tc transition-colors"
              >
                {card.nameZh} ✕
              </button>
            ))}
          </div>
        )}

        {/* 搜尋輸入 */}
        <input
          type="text"
          value={cardSearchInput}
          onChange={(e) => setCardSearchInput(e.target.value)}
          placeholder="輸入牌名(例:戰車、權杖、皇后)⋯⋯"
          className="w-full bg-ink-950/50 border border-ink-600 focus:border-ember-400 rounded-xl px-4 py-2.5 text-cream-50 placeholder-cream-200/30 outline-none font-serif-tc text-sm"
        />

        {/* 候選結果 */}
        {matchedCards.length > 0 && (
          <div className="mt-2 bg-ink-950/60 border border-ink-700 rounded-xl p-2 max-h-60 overflow-y-auto">
            {matchedCards.map(card => (
              <button
                key={card.id}
                onClick={() => addCard(card.id)}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-ember-500/10 text-left transition-colors"
              >
                <div className="w-10 h-14 rounded overflow-hidden border border-ink-600 bg-ink-950 shrink-0">
                  <img src={card.image} alt={card.nameZh} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-cream-50 text-sm font-serif-tc">{card.nameZh}</p>
                  <p className="text-cream-200/40 text-xs font-mono">{card.nameEn}</p>
                </div>
              </button>
            ))}
          </div>
        )}
        {cardSearchInput.trim() && matchedCards.length === 0 && (
          <p className="text-cream-200/40 text-xs mt-2 italic">
            找不到符合的牌
          </p>
        )}
      </div>

      {/* 清除按鈕 */}
      <div className="text-right">
        <button
          onClick={clearAll}
          className="text-cream-200/50 hover:text-blood-500 text-xs font-mono tracking-widest transition-colors"
        >
          · CLEAR · 清除所有條件
        </button>
      </div>

    </div>
  )
}

export default SearchPanel