import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllEntries, updateEntry, deleteEntry, formatDate } from '../services/storageService'

function JournalPage() {
  const navigate = useNavigate()
  const [entries, setEntries] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editedNote, setEditedNote] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  // 載入所有日記
  const loadEntries = () => {
    setEntries(getAllEntries())
  }

  useEffect(() => {
    loadEntries()
  }, [])

  // 切換展開
  const toggleExpand = (id) => {
    if (editingId === id) return // 編輯中不收合
    setExpandedId(expandedId === id ? null : id)
  }

  // 開始編輯
  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditedNote(entry.userNote || '')
    setExpandedId(entry.id)
  }

  // 取消編輯
  const cancelEdit = () => {
    setEditingId(null)
    setEditedNote('')
  }

  // 保存編輯
  const saveEdit = (id) => {
    updateEntry(id, { userNote: editedNote.trim() })
    setEditingId(null)
    setEditedNote('')
    loadEntries()
  }

  // 刪除確認
  const handleDelete = (id) => {
    deleteEntry(id)
    setConfirmDeleteId(null)
    setExpandedId(null)
    loadEntries()
  }

  // ===== 空狀態 =====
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
                <div className="w-3 h-3 rounded-full bg-ember-400 shadow-[0_0_15px_rgba(255,122,31,0.8)]"></div>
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
              className="px-8 py-3 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold shadow-[0_0_30px_rgba(255,122,31,0.3)] transition-colors"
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
      <div className="max-w-3xl mx-auto">

        {/* 標題 */}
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
          <p className="text-cream-200/40 text-xs mt-4 font-mono tracking-widest">
            · {entries.length} {entries.length === 1 ? 'ENTRY' : 'ENTRIES'} ·
          </p>
        </div>

        {/* 日記列表 */}
        <div className="space-y-5">
          {entries.map((entry) => {
            const isExpanded = expandedId === entry.id
            const isEditing = editingId === entry.id
            const isConfirmingDelete = confirmDeleteId === entry.id

            return (
              <div
                key={entry.id}
                className={`bg-ink-900/60 backdrop-blur-sm border rounded-2xl overflow-hidden transition-all ${
                  isExpanded ? 'border-ember-400/50' : 'border-ink-700 hover:border-ink-600'
                }`}
              >
                {/* 卡片標頭(可點擊展開) */}
                <button
                  onClick={() => toggleExpand(entry.id)}
                  className="w-full text-left p-6 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70">
                      {formatDate(entry.createdAt)}
                    </p>
                    <span className={`text-cream-200/40 text-xs transition-transform ${
                      isExpanded ? 'rotate-180' : ''
                    }`}>
                      ▼
                    </span>
                  </div>

                  {/* 完整問題(不是摘要) */}
                  {entry.question ? (
                    <p className="text-cream-50 text-base font-serif-tc leading-relaxed mb-4">
                      「{entry.question}」
                    </p>
                  ) : (
                    <p className="text-cream-200/40 text-sm italic mb-4">
                      （未輸入問題)
                    </p>
                  )}

                  {/* 牌縮圖列 */}
                  <div className="flex gap-3">
                    {entry.cards.map((card, idx) => (
                      <div key={idx} className="flex flex-col items-center">
                        <div className="w-16 h-24 rounded-md overflow-hidden border border-ink-600 bg-ink-950">
                          <img
                            src={card.image}
                            alt={card.nameZh}
                            className="w-full h-full object-cover"
                            style={{ transform: card.isReversed ? 'rotate(180deg)' : 'none' }}
                          />
                        </div>
                        <p className="mt-1.5 text-[10px] text-cream-100 font-serif-tc">
                          {card.nameZh}
                        </p>
                        <p className={`text-[9px] font-mono ${
                          card.isReversed ? 'text-blood-500' : 'text-ember-400'
                        }`}>
                          {card.isReversed ? '逆位' : '正位'}
                        </p>
                      </div>
                    ))}
                  </div>
                </button>

                {/* 展開內容 */}
                {isExpanded && (
                  <div className="px-6 pb-6 border-t border-ink-700/60 pt-6 animate-[fadeIn_0.4s_ease-out]">

                    {/* AI 解讀 */}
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

                    {/* 使用者紀錄(可編輯) */}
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
                            placeholder="寫下你自己的解讀、心情、或對牌面的想法⋯⋯"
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
                            （未撰寫紀錄,點「編輯」開始撰寫)
                          </p>
                        )
                      )}

                      {entry.updatedAt && (
                        <p className="text-cream-200/30 text-[10px] font-mono tracking-widest mt-2 text-right">
                          · LAST EDITED · {formatDate(entry.updatedAt)}
                        </p>
                      )}
                    </div>

                    {/* 刪除區 */}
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

        {/* 底部裝飾 */}
        <p className="text-center mt-12 font-mono text-[10px] tracking-[0.4em] text-cream-200/30">
          · END OF ARCHIVE ·
        </p>

      </div>
    </div>
  )
}

export default JournalPage