import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllEntries, updateEntry, deleteEntry, formatDate } from '../services/storageService'
import { getSpreadById, getYesNoAnswer, SPREAD_TYPES } from '../data/cards'
import SearchPanel from '../components/SearchPanel'

function JournalPage() {
  const navigate = useNavigate()
  const [entries, setEntries] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editedNote, setEditedNote] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  // 搜尋狀態
  const [searchOpen, setSearchOpen] = useState(false)
  const [filters, setFilters] = useState({
    text: '',
    scopes: ['question', 'interpretation', 'note', 'date'],
    cardIds: [],
    spreads: [],  // 牌陣篩選
  })

  const loadEntries = () => {
    setEntries(getAllEntries())
  }

  useEffect(() => {
    loadEntries()
  }, [])

  const toggleExpand = (id) => {
    if (editingId === id) return
    setExpandedId(expandedId === id ? null : id)
  }

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditedNote(entry.userNote || '')
    setExpandedId(entry.id)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditedNote('')
  }

  const saveEdit = (id) => {
    updateEntry(id, { userNote: editedNote.trim() })
    setEditingId(null)
    setEditedNote('')
    loadEntries()
  }

  const handleDelete = (id) => {
    deleteEntry(id)
    setConfirmDeleteId(null)
    setExpandedId(null)
    loadEntries()
  }

  // ===== 篩選邏輯(AND) =====
  const filteredEntries = useMemo(() => {
    const text = filters.text.trim().toLowerCase()
    const hasTextFilter = text.length > 0
    const hasCardFilter = filters.cardIds.length > 0
    const hasSpreadFilter = filters.spreads.length > 0

    if (!hasTextFilter && !hasCardFilter && !hasSpreadFilter) return entries

    return entries.filter(entry => {
      // 牌陣篩選
      if (hasSpreadFilter) {
        const entrySpread = entry.spread || 'single'  // 舊資料 fallback
        if (!filters.spreads.includes(entrySpread)) return false
      }

      // 文字篩選
      if (hasTextFilter) {
        let matched = false
        if (filters.scopes.includes('date')) {
          if (formatDate(entry.createdAt).toLowerCase().includes(text)) matched = true
        }
        if (!matched && filters.scopes.includes('question')) {
          if ((entry.question || '').toLowerCase().includes(text)) matched = true
        }
        if (!matched && filters.scopes.includes('interpretation')) {
          if ((entry.interpretation || '').toLowerCase().includes(text)) matched = true
        }
        if (!matched && filters.scopes.includes('note')) {
          if ((entry.userNote || '').toLowerCase().includes(text)) matched = true
        }
        if (!matched) return false
      }

      // 牌面篩選 — 必須包含所有指定的牌(AND)
      if (hasCardFilter) {
        const entryCardIds = entry.cards.map(c => c.id)
        const allMatched = filters.cardIds.every(id => entryCardIds.includes(id))
        if (!allMatched) return false
      }

      return true
    })
  }, [entries, filters])

  const isFiltering =
    filters.text.trim() !== '' ||
    filters.cardIds.length > 0 ||
    filters.spreads.length > 0

  // ===== 空狀態(沒有任何日記) =====
  if (entries.length === 0) {
    return (
      <div className="min-h-screen px-6 pt-32 pb-16">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-3">
              · CHAPTER · 02
            </p>
            <h1 className="font-display text-5xl font-bold text-cream-50 tracking-wider">
              日記
            </h1>
            <p className="text-cream-200/50 text-sm tracking-[0.3em] mt-2">
              T H E · A R C H I V E
            </p>
          </div>

          <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-12 text-center">
            <div className="relative w-24 h-24 mx-auto mb-8">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-ember-400 to-ember-700 blur-2xl opacity-30"></div>
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-ink-800 to-ink-950 border border-ember-500/30 flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-ember-400 shadow-[0_0_15px_rgba(212,165,116,0.6)]"></div>
              </div>
            </div>

            <h2 className="font-display text-2xl text-cream-50 mb-3">
              還沒有任何紀錄
            </h2>
            <p className="text-cream-200/60 text-sm mb-8 leading-relaxed">
              開始你的第一次抽牌,<br />
              將今日的牌面與心情寫成日記。
            </p>

            <button
              onClick={() => navigate('/')}
              className="px-8 py-3 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold shadow-[0_0_30px_rgba(212,165,116,0.25)] transition-colors"
            >
              · DRAW NOW · 立即抽牌
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ===== 日記列表 =====
  return (
    <div className="min-h-screen px-6 pt-32 pb-16">
      <div className="max-w-4xl mx-auto">

        {/* 標題 */}
        <div className="text-center mb-10">
          <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-3">
            · CHAPTER · 02
          </p>
          <h1 className="font-display text-5xl font-bold text-cream-50 tracking-wider">
            日記
          </h1>
          <p className="text-cream-200/50 text-sm tracking-[0.3em] mt-2">
            T H E · A R C H I V E
          </p>
          <p className="text-cream-200/40 text-xs mt-4 font-mono tracking-widest">
            · {isFiltering ? `${filteredEntries.length} / ${entries.length}` : entries.length} {entries.length === 1 ? 'ENTRY' : 'ENTRIES'} ·
          </p>
        </div>

        {/* 搜尋按鈕 / 收合控制 */}
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className={`px-4 py-2 rounded-xl font-mono text-xs tracking-[0.3em] border transition-colors ${
              searchOpen || isFiltering
                ? 'bg-ember-500/15 border-ember-400 text-ember-300'
                : 'bg-ink-900/60 border-ink-700 text-cream-200/60 hover:border-ink-600'
            }`}
          >
            🔍 搜尋
            {isFiltering && !searchOpen && (
              <span className="ml-2 text-ember-400">·</span>
            )}
          </button>
        </div>

        {/* 搜尋面板 */}
        <SearchPanel
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          filters={filters}
          onChange={setFilters}
        />

        {/* 沒有符合搜尋結果 */}
        {filteredEntries.length === 0 && isFiltering && (
          <div className="bg-ink-900/40 border border-ink-700 border-dashed rounded-2xl p-12 text-center">
            <p className="text-cream-200/60 text-sm font-serif-tc">
              沒有符合條件的日記
            </p>
            <p className="text-cream-200/40 text-xs mt-2">
              試試調整搜尋關鍵字或篩選條件
            </p>
          </div>
        )}

        {/* 日記列表 */}
        <div className="space-y-5">
          {filteredEntries.map((entry) => {
            const isExpanded = expandedId === entry.id
            const isEditing = editingId === entry.id
            const isConfirmingDelete = confirmDeleteId === entry.id

            // 牌陣資訊
            const spread = getSpreadById(entry.spread || 'single')
            const isYesNo = entry.spread === SPREAD_TYPES.YESNO
            const hasPositions = Array.isArray(spread.positions)
            const hasManyCards = entry.cards.length > 3
            const yesNoAnswer = isYesNo && entry.cards.length > 0
              ? getYesNoAnswer(entry.cards[0])
              : null

            return (
              <div
                key={entry.id}
                className={`bg-ink-900/60 backdrop-blur-sm border rounded-2xl overflow-hidden transition-all ${
                  isExpanded ? 'border-ember-400/50' : 'border-ink-700 hover:border-ink-600'
                }`}
              >
                <button
                  onClick={() => toggleExpand(entry.id)}
                  className="w-full text-left p-6 cursor-pointer"
                >
                  {/* 牌陣標籤(在最上方) */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-mono tracking-[0.3em] border ${
                      isYesNo
                        ? 'bg-ember-500/10 border-ember-400/50 text-ember-300'
                        : hasPositions
                        ? 'bg-ember-500/10 border-ember-400/50 text-ember-300'
                        : 'bg-ink-800 border-ink-600 text-cream-200/50'
                    }`}>
                      · {spread.nameZh}{spread.subtitleZh ? ` · ${spread.subtitleZh}` : ''}
                    </span>
                    <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70">
                      {formatDate(entry.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col lg:flex-row items-stretch gap-6">
                    <div className="flex-1 min-w-0">
                      <div className="font-serif-tc">
                        {entry.question ? (
                          <p className="text-cream-50 text-base leading-relaxed">
                            「{entry.question}」
                          </p>
                        ) : (
                          <p className="text-cream-200/40 text-sm italic">
                            (未輸入問題)
                          </p>
                        )}
                      </div>

                      {/* 是否牌陣的答案 */}
                      {yesNoAnswer && (
                        <div className={`inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full border ${
                          yesNoAnswer === '是'
                            ? 'border-ember-400 bg-ember-500/10 text-ember-300'
                            : 'border-blood-500/60 bg-blood-600/10 text-blood-500'
                        }`}>
                          <span className="font-mono text-[10px] tracking-[0.3em] opacity-70">
                            ANSWER
                          </span>
                          <span className="font-display text-xl font-bold tracking-wider">
                            {yesNoAnswer === '是' ? '是 · YES' : '否 · NO'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className={`items-start shrink-0 justify-center ${
                      hasManyCards
                        ? 'grid grid-cols-5 gap-2 w-full max-w-[420px] lg:w-[420px]'
                        : 'flex gap-3 w-full lg:w-[324px]'
                    }`}>
                      {entry.cards.map((card, idx) => {
                        const positionLabel = hasPositions ? spread.positions?.[idx] : null
                        return (
                          <div key={idx} className="flex flex-col items-center">
                            {/* 時間流位置標籤(在縮圖上方) */}
                            {positionLabel && (
                              <p className="mb-1.5 font-serif-tc text-xs text-ember-300 tracking-widest text-center">
                                {positionLabel}
                              </p>
                            )}
                            <div className={`${hasManyCards ? 'w-16 h-24' : 'w-24 h-36'} rounded-lg overflow-hidden border border-ink-600 bg-ink-950 shadow-lg`}>
                              <img
                                src={card.image}
                                alt={card.nameZh}
                                className="w-full h-full object-cover"
                                style={{ transform: card.isReversed ? 'rotate(180deg)' : 'none' }}
                              />
                            </div>
                            <p className="mt-2 text-xs text-cream-100 font-serif-tc">
                              {card.nameZh}
                            </p>
                            <p className={`text-[10px] font-mono mt-0.5 ${
                              card.isReversed ? 'text-blood-500' : 'text-ember-400'
                            }`}>
                              {card.isReversed ? '逆位' : '正位'}
                            </p>
                          </div>
                        )
                      })}
                    </div>

                    <span className={`text-cream-200/40 text-xs transition-transform self-start mt-1 shrink-0 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}>
                      ▼
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 border-t border-ink-700/60 pt-6 animate-[fadeIn_0.4s_ease-out]">

                    {entry.interpretation && (
                      <div className="mb-6">
                        <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-3">
                          · INTERPRETATION
                        </p>
                        <div className="text-cream-100 text-sm leading-relaxed whitespace-pre-wrap font-serif-tc bg-ink-950/40 rounded-xl p-5 border border-ink-700">
                          {entry.interpretation}
                        </div>
                      </div>
                    )}

                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-3">
                        <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70">
                          · YOUR REFLECTION
                        </p>
                        {!isEditing && (
                          <button
                            onClick={() => startEdit(entry)}
                            className="text-cream-200/50 hover:text-ember-300 text-xs font-mono tracking-widest transition-colors"
                          >
                            編輯
                          </button>
                        )}
                      </div>

                      {isEditing ? (
                        <>
                          <textarea
                            value={editedNote}
                            onChange={(e) => setEditedNote(e.target.value)}
                            rows={6}
                            placeholder="今天的我覺得⋯⋯"
                            className="w-full bg-ink-950/50 border border-ember-400/60 focus:border-ember-400 rounded-xl px-4 py-3 text-cream-50 placeholder-cream-200/30 outline-none resize-none font-serif-tc text-sm"
                            autoFocus
                          />
                          <div className="flex justify-end gap-2 mt-3">
                            <button
                              onClick={cancelEdit}
                              className="px-4 py-2 border border-ink-600 text-cream-200/70 rounded-lg text-xs font-mono tracking-widest hover:border-ink-500 transition-colors"
                            >
                              取消
                            </button>
                            <button
                              onClick={() => saveEdit(entry.id)}
                              className="px-4 py-2 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-lg text-xs font-mono tracking-widest font-bold transition-colors"
                            >
                              保存
                            </button>
                          </div>
                        </>
                      ) : (
                        entry.userNote ? (
                          <div className="text-cream-100 text-sm leading-relaxed whitespace-pre-wrap font-serif-tc bg-ink-950/40 rounded-xl p-5 border border-ink-700">
                            {entry.userNote}
                          </div>
                        ) : (
                          <p className="text-cream-200/40 text-sm italic bg-ink-950/40 rounded-xl p-5 border border-ink-700 border-dashed">
                            (未撰寫紀錄,點「編輯」開始撰寫)
                          </p>
                        )
                      )}

                      {entry.updatedAt && (
                        <p className="text-cream-200/30 text-[10px] font-mono tracking-widest mt-2 text-right">
                          · LAST EDITED · {formatDate(entry.updatedAt)}
                        </p>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="pt-4 border-t border-ink-700/60">
                        {!isConfirmingDelete ? (
                          <button
                            onClick={() => setConfirmDeleteId(entry.id)}
                            className="text-blood-500/70 hover:text-blood-500 text-xs font-mono tracking-[0.3em] transition-colors"
                          >
                            · DELETE · 刪除這筆日記
                          </button>
                        ) : (
                          <div className="flex items-center justify-between gap-4 bg-blood-600/10 border border-blood-600/30 rounded-xl px-5 py-3">
                            <p className="text-blood-500 text-xs">
                              確定要刪除嗎?無法復原。
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-3 py-1.5 border border-ink-600 text-cream-200/70 rounded-md text-xs font-mono hover:border-ink-500 transition-colors"
                              >
                                取消
                              </button>
                              <button
                                onClick={() => handleDelete(entry.id)}
                                className="px-3 py-1.5 bg-blood-600 hover:bg-blood-500 text-cream-50 rounded-md text-xs font-mono font-bold transition-colors"
                              >
                                確認刪除
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <p className="text-center mt-12 font-mono text-[10px] tracking-[0.4em] text-cream-200/30">
          · END OF ARCHIVE ·
        </p>

      </div>
    </div>
  )
}

export default JournalPage
