import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { drawRandomCards, SPREADS, SPREAD_TYPES, getSpreadById, getYesNoAnswer } from '../data/cards'
import { interpretCards } from '../services/aiService'
import { addEntry } from '../services/storageService'

function DrawPage() {
  const navigate = useNavigate()

  // 表單狀態
  const [question, setQuestion] = useState('')
  const [spreadId, setSpreadId] = useState(SPREAD_TYPES.SINGLE)
  const [autoInterpret, setAutoInterpret] = useState(true)

  // 抽牌狀態
  const [drawnCards, setDrawnCards] = useState([])
  const [revealedCount, setRevealedCount] = useState(0)
  const [phase, setPhase] = useState('input')

  // 解讀狀態
  const [interpretation, setInterpretation] = useState('')
  const [interpretStatus, setInterpretStatus] = useState('idle')

  // 日記狀態
  const [userNote, setUserNote] = useState('')
  const [saveStatus, setSaveStatus] = useState('idle')

  // 取得當前牌陣資訊
  const currentSpread = getSpreadById(spreadId)
  const spreadCode = currentSpread.id.replace(/_/g, ' ').toUpperCase()

  const handleDraw = () => {
    const cards = drawRandomCards(currentSpread.cardCount, currentSpread.majorOnly)
    setDrawnCards(cards)
    setRevealedCount(0)
    setPhase('drawing')
    setInterpretation('')
    setInterpretStatus('idle')
    setUserNote('')
    setSaveStatus('idle')

    cards.forEach((_, index) => {
      setTimeout(() => {
        setRevealedCount(index + 1)
        if (index === cards.length - 1) {
          setPhase('revealed')
        }
      }, 500 + index * 600)
    })
  }

  const handleReset = () => {
    setDrawnCards([])
    setRevealedCount(0)
    setPhase('input')
    setInterpretation('')
    setInterpretStatus('idle')
    setUserNote('')
    setSaveStatus('idle')
  }

  const handleInterpret = async () => {
    setInterpretStatus('loading')
    try {
      const result = await interpretCards(question, drawnCards, spreadId)
      setInterpretation(result)
      setInterpretStatus('done')
    } catch (err) {
      console.error(err)
      setInterpretStatus('error')
    }
  }

  // 保存日記
  const handleSave = () => {
    addEntry({
      question: question.trim(),
      spread: spreadId,
      cards: drawnCards.map(c => ({
        id: c.id,
        nameZh: c.nameZh,
        nameEn: c.nameEn,
        image: c.image,
        isReversed: c.isReversed,
      })),
      interpretation,
      userNote: userNote.trim(),
    })
    setSaveStatus('saved')
  }

  useEffect(() => {
    if (phase === 'revealed' && autoInterpret && interpretStatus === 'idle') {
      handleInterpret()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // 是否牌陣的答案
  const yesNoAnswer = spreadId === SPREAD_TYPES.YESNO && drawnCards.length > 0
    ? getYesNoAnswer(drawnCards[0])
    : null

  // ===== 抽牌中 / 已揭示 =====
  if (phase === 'drawing' || phase === 'revealed') {
    const cardCount = drawnCards.length

    return (
      <div className="min-h-screen px-6 pt-32 pb-16">
        <div className="max-w-5xl mx-auto">

          {/* 牌陣標題 */}
          <div className="text-center mb-6">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-2">
              · {currentSpread.nameZh.toUpperCase().includes('無') ? 'FREE SPREAD' : spreadCode} · {currentSpread.nameZh}
            </p>
          </div>

          {question && (
            <div className="text-center mb-10">
              <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-2">
                · YOUR QUESTION
              </p>
              <p className="text-cream-100 text-lg font-serif-tc">
                「{question}」
              </p>
            </div>
          )}

          <div className={`grid gap-6 mb-12 justify-center ${
            cardCount === 1
              ? 'grid-cols-1 max-w-xs mx-auto'
              : cardCount === 5
              ? 'grid-cols-1 max-w-xs mx-auto sm:max-w-none sm:grid-cols-3 lg:grid-cols-5'
              : 'grid-cols-1 sm:grid-cols-3'
          }`}>
            {drawnCards.map((card, index) => {
              const isRevealed = index < revealedCount
              const positionLabel = currentSpread.positions?.[index]  // 時間流的「過去/現在/未來」

              return (
                <div key={card.id} className="flex flex-col items-center">
                  {/* 時間流位置標籤(在牌的上方) */}
                  {positionLabel && (
                    <div className={`mb-3 transition-opacity duration-500 ${
                      isRevealed ? 'opacity-100' : 'opacity-40'
                    }`}>
                      <p className="font-mono text-[10px] tracking-[0.3em] text-ember-400/70 text-center">
                        · POSITION · 0{index + 1}
                      </p>
                      <p className="font-display text-2xl text-cream-50 text-center mt-1 tracking-widest">
                        {positionLabel}
                      </p>
                    </div>
                  )}

                  <div className="relative w-full aspect-[2/3]" style={{ perspective: '1200px' }}>
                    <div
                      className="relative w-full h-full transition-transform duration-700"
                      style={{
                        transformStyle: 'preserve-3d',
                        transform: isRevealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                      }}
                    >
                      <div
                        className="absolute inset-0 rounded-xl border border-ember-700/50 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 flex items-center justify-center"
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        <div className="absolute inset-3 rounded-lg border border-ember-500/30"></div>
                        <div className="relative">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-ember-400 to-ember-700 blur-xl opacity-60 absolute inset-0"></div>
                          <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-ember-300 via-ember-500 to-ember-700 shadow-[0_0_30px_rgba(212,165,116,0.5)] flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-ink-950/40"></div>
                          </div>
                        </div>
                      </div>
                      <div
                        className="absolute inset-0 rounded-xl overflow-hidden border border-ink-600 bg-ink-900"
                        style={{
                          backfaceVisibility: 'hidden',
                          transform: 'rotateY(180deg)',
                        }}
                      >
                        <img
                          src={card.image}
                          alt={card.nameZh}
                          className="w-full h-full object-cover"
                          style={{ transform: card.isReversed ? 'rotate(180deg)' : 'none' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={`mt-4 text-center transition-opacity duration-500 ${
                    isRevealed ? 'opacity-100' : 'opacity-0'
                  }`}>
                    <p className="font-mono text-[10px] tracking-[0.3em] text-ember-400/70">
                      · CARD · 0{index + 1}
                    </p>
                    <p className="font-display text-xl text-cream-50 mt-1">
                      {card.nameEn}
                    </p>
                    <p className="text-cream-100 text-base mt-0.5">
                      {card.nameZh}
                    </p>
                    <p className={`mt-2 inline-block px-3 py-0.5 rounded-full text-[11px] font-mono tracking-[0.2em] ${
                      card.isReversed
                        ? 'bg-blood-600/20 text-blood-500 border border-blood-600/40'
                        : 'bg-ember-500/15 text-ember-300 border border-ember-500/40'
                    }`}>
                      {card.isReversed ? 'REVERSED · 逆位' : 'UPRIGHT · 正位'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 是否牌陣的醒目答案區 */}
          {phase === 'revealed' && yesNoAnswer && (
            <div className="max-w-xl mx-auto mb-10 animate-[fadeIn_0.6s_ease-out]">
              <div className={`text-center py-10 rounded-2xl border-2 ${
                yesNoAnswer === '是'
                  ? 'border-ember-400 bg-ember-500/10 shadow-[0_0_50px_rgba(212,165,116,0.25)]'
                  : 'border-blood-600/60 bg-blood-600/10 shadow-[0_0_50px_rgba(184,90,74,0.2)]'
              }`}>
                <p className="font-mono text-xs tracking-[0.4em] text-cream-200/60 mb-3">
                  · ANSWER · 牌面回應
                </p>
                <p className={`font-display text-7xl font-bold tracking-widest ${
                  yesNoAnswer === '是' ? 'text-ember-300' : 'text-blood-500'
                }`}>
                  {yesNoAnswer === '是' ? 'YES · 是' : 'NO · 否'}
                </p>
              </div>
            </div>
          )}

          {phase === 'revealed' && (
            <div className="animate-[fadeIn_0.6s_ease-out] max-w-3xl mx-auto">

              {/* 解讀區 */}
              {interpretStatus === 'idle' && !autoInterpret && (
                <div className="text-center mb-8">
                  <button
                    onClick={handleInterpret}
                    className="px-8 py-3 bg-ember-500/15 border border-ember-400 text-ember-200 rounded-xl font-mono text-xs tracking-[0.3em] hover:bg-ember-500/25 transition-colors shadow-[0_0_25px_rgba(212,165,116,0.2)]"
                  >
                    · INTERPRET · 開始解讀
                  </button>
                </div>
              )}

              {interpretStatus === 'loading' && (
                <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-8 mb-8 text-center">
                  <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-4">
                    · INTERPRETING
                  </p>
                  <div className="flex items-center justify-center gap-2 text-cream-200/60">
                    <span className="w-2 h-2 rounded-full bg-ember-400 animate-pulse"></span>
                    <span className="w-2 h-2 rounded-full bg-ember-400 animate-pulse" style={{animationDelay: '0.2s'}}></span>
                    <span className="w-2 h-2 rounded-full bg-ember-400 animate-pulse" style={{animationDelay: '0.4s'}}></span>
                    <span className="ml-2 text-sm">正在解讀牌面⋯⋯</span>
                  </div>
                </div>
              )}

              {interpretStatus === 'done' && (
                <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-8 mb-8">
                  <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-5">
                    · INTERPRETATION · 牌面解讀
                  </p>
                  <div className="text-cream-100 text-sm leading-relaxed whitespace-pre-wrap font-serif-tc">
                    {interpretation}
                  </div>
                </div>
              )}

              {interpretStatus === 'error' && (
                <div className="bg-blood-600/10 border border-blood-600/40 rounded-2xl p-6 mb-8 text-center">
                  <p className="text-blood-500 text-sm mb-3">解讀過程發生錯誤</p>
                  <button
                    onClick={handleInterpret}
                    className="px-5 py-2 border border-blood-600/60 text-blood-500 rounded-lg text-xs font-mono tracking-widest hover:bg-blood-600/10 transition-colors"
                  >
                    重試
                  </button>
                </div>
              )}

              {/* 日記敘述欄 */}
              {(interpretStatus === 'done' || interpretStatus === 'idle') && (
                <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-8 mb-8">
                  <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-3">
                    · YOUR REFLECTION · 你的紀錄
                  </p>
                  <textarea
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                    placeholder="今天的我覺得⋯⋯"
                    rows={6}
                    disabled={saveStatus === 'saved'}
                    className="w-full bg-ink-950/50 border border-ink-600 focus:border-ember-400 rounded-xl px-4 py-3 text-cream-50 placeholder-cream-200/30 outline-none transition-colors resize-none font-serif-tc disabled:opacity-60"
                  />

                  <div className="mt-5 flex items-center justify-end">
                    {saveStatus === 'idle' ? (
                      <button
                        onClick={handleSave}
                        className="px-6 py-2.5 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold shadow-[0_0_25px_rgba(212,165,116,0.3)] transition-colors"
                      >
                        · SAVE · 保存
                      </button>
                    ) : (
                      <div className="flex items-center justify-between w-full">
                        <p className="text-ember-400 text-sm flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-ember-400 shadow-[0_0_10px_rgba(212,165,116,0.6)]"></span>
                          已保存到日記
                        </p>
                        <button
                          onClick={() => navigate('/journal')}
                          className="px-6 py-2.5 border border-ember-400 text-ember-300 hover:bg-ember-500/10 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
                        >
                          · VIEW · 查看日記
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 重抽按鈕 */}
              <div className="text-center">
                <button
                  onClick={handleReset}
                  className="px-8 py-3 border border-ink-600 hover:border-ember-400 text-cream-100 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
                >
                  · DRAW AGAIN · 重新抽牌
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    )
  }

  // ===== 預設狀態:輸入表單 =====
  return (
    <div className="min-h-screen px-6 pt-32 pb-16">
      <div className="max-w-2xl mx-auto">

        <div className="text-center mb-12">
          <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-3">
            · CHAPTER · 01
          </p>
          <h1 className="font-display text-5xl font-bold text-cream-50 tracking-wider">
            抽牌
          </h1>
          <p className="text-cream-200/50 text-sm tracking-[0.3em] mt-2">
            T H E · D R A W
          </p>
        </div>

        <div className="bg-ink-900/60 backdrop-blur-sm border border-ink-700 rounded-2xl p-8 space-y-8">

          <div>
            <label className="block font-mono text-xs tracking-[0.3em] text-ember-400/80 mb-3">
              · YOUR QUESTION
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="輸入你想詢問的問題(可留白)⋯⋯"
              rows={3}
              className="w-full bg-ink-950/50 border border-ink-600 focus:border-ember-400 rounded-xl px-4 py-3 text-cream-50 placeholder-cream-200/30 outline-none transition-colors resize-none font-serif-tc"
            />
          </div>

          {/* 牌陣選擇:2x2 */}
          <div>
            <label className="block font-mono text-xs tracking-[0.3em] text-ember-400/80 mb-3">
              · CHOOSE SPREAD · 選擇牌陣
            </label>
            <div className="grid grid-cols-2 gap-3">
              {SPREADS.map((spread) => {
                const isSelected = spreadId === spread.id
                return (
                  <button
                    key={spread.id}
                    onClick={() => setSpreadId(spread.id)}
                    className={`relative py-5 px-4 rounded-xl border transition-all text-left ${
                      isSelected
                        ? 'bg-ember-500/15 border-ember-400 text-ember-200 shadow-[0_0_25px_rgba(212,165,116,0.2)]'
                        : 'bg-ink-950/40 border-ink-600 text-cream-200/50 hover:border-ink-500 hover:text-cream-100'
                    }`}
                  >
                    <div className="font-serif-tc text-base">{spread.nameZh}</div>
                    <div className="font-mono text-[10px] tracking-[0.2em] mt-1 opacity-70">
                      {spread.subtitleZh}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs tracking-[0.3em] text-ember-400/80 mb-3">
              · INTERPRETATION MODE
            </label>
            <div className="flex items-center justify-between bg-ink-950/40 border border-ink-600 rounded-xl px-5 py-4">
              <div>
                <div className="text-cream-100 text-sm">
                  {autoInterpret ? '自動解讀' : '手動解讀'}
                </div>
                <div className="text-cream-200/40 text-xs mt-0.5">
                  {autoInterpret ? '翻牌完成後立即顯示 AI 解讀' : '需點擊按鈕才顯示 AI 解讀'}
                </div>
              </div>
              <button
                onClick={() => setAutoInterpret(!autoInterpret)}
                className={`relative w-14 h-7 rounded-full transition-colors ${
                  autoInterpret ? 'bg-ember-500' : 'bg-ink-600'
                }`}
                aria-label="切換解讀模式"
              >
                <div
                  className={`absolute top-1 w-5 h-5 rounded-full bg-cream-50 shadow-md transition-transform ${
                    autoInterpret ? 'translate-x-8' : 'translate-x-1'
                  }`}
                ></div>
              </button>
            </div>
          </div>

        </div>

        <div className="mt-10 flex justify-center">
          <button
            onClick={handleDraw}
            className="group relative px-12 py-5 bg-gradient-to-br from-ember-400 to-ember-600 hover:from-ember-300 hover:to-ember-500 text-ink-950 rounded-2xl font-display text-lg tracking-[0.3em] font-bold shadow-[0_0_50px_rgba(212,165,116,0.4)] hover:shadow-[0_0_70px_rgba(212,165,116,0.6)] transition-all duration-300"
          >
            <span className="relative z-10">D R A W</span>
          </button>
        </div>

        <p className="text-center mt-8 font-mono text-[10px] tracking-[0.4em] text-cream-200/30">
          ZEROTYPE · TAROT LAB · 2026
        </p>

      </div>
    </div>
  )
}

export default DrawPage
