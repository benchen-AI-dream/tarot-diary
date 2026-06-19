import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CardPicker from '../components/CardPicker'
import { interpretCards } from '../services/aiService'
import { addEntry } from '../services/storageService'
import { SPREADS, SPREAD_TYPES, getSpreadById, getYesNoAnswer } from '../data/cards'

function CustomDrawPage() {
  const navigate = useNavigate()

  const [question, setQuestion] = useState('')
  const [spreadId, setSpreadId] = useState(SPREAD_TYPES.SINGLE)
  const [autoInterpret, setAutoInterpret] = useState(true)

  const [selectedCards, setSelectedCards] = useState([])
  const [showPicker, setShowPicker] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)

  const [interpretation, setInterpretation] = useState('')
  const [isInterpreting, setIsInterpreting] = useState(false)
  const [showInterpretation, setShowInterpretation] = useState(false)

  const [userNote, setUserNote] = useState('')
  const [savedId, setSavedId] = useState(null)

  // 取得當前牌陣資訊
  const currentSpread = getSpreadById(spreadId)
  const cardCount = currentSpread.cardCount
  const spreadCode = currentSpread.id.replace(/_/g, ' ').toUpperCase()

  const startSelecting = () => {
    setSelectedCards([])
    setEditingIndex(0)
    setShowPicker(true)
  }

  const handlePickerConfirm = (card, isReversed) => {
    const newCard = { ...card, isReversed }

    if (editingIndex !== null && editingIndex < selectedCards.length) {
      const updated = [...selectedCards]
      updated[editingIndex] = newCard
      setSelectedCards(updated)
      setShowPicker(false)
      setEditingIndex(null)
    } else {
      const updated = [...selectedCards, newCard]
      setSelectedCards(updated)

      if (updated.length < cardCount) {
        setEditingIndex(updated.length)
      } else {
        setShowPicker(false)
        setEditingIndex(null)
        if (autoInterpret) {
          runInterpretation(updated)
        } else {
          setShowInterpretation(true)
        }
      }
    }
  }

  const editCard = (index) => {
    setEditingIndex(index)
    setShowPicker(true)
  }

  const resetAll = () => {
    setSelectedCards([])
    setInterpretation('')
    setShowInterpretation(false)
    setUserNote('')
    setSavedId(null)
  }

  const runInterpretation = async (cards) => {
    setIsInterpreting(true)
    setShowInterpretation(true)
    try {
      const result = await interpretCards(question, cards, spreadId)
      setInterpretation(result)
    } catch (err) {
      console.error(err)
      setInterpretation('解讀失敗,請稍後再試。')
    }
    setIsInterpreting(false)
  }

  const triggerInterpret = () => {
    runInterpretation(selectedCards)
  }

  const saveJournal = () => {
    const entry = addEntry({
      question: question.trim(),
      spread: spreadId,
      cards: selectedCards,
      interpretation,
      userNote: userNote.trim(),
      source: 'custom',
    })
    setSavedId(entry.id)
  }

  const excludeIds = selectedCards
    .map((c, idx) => idx === editingIndex ? null : c.id)
    .filter(Boolean)

  // 是否牌陣的答案
  const yesNoAnswer = spreadId === SPREAD_TYPES.YESNO && selectedCards.length > 0
    ? getYesNoAnswer(selectedCards[0])
    : null

  // ===== 設定階段:還沒開始選牌 =====
  if (selectedCards.length === 0 && !showPicker) {
    return (
      <div className="min-h-screen px-6 pt-32 pb-16">
        <div className="max-w-2xl mx-auto">

          <div className="text-center mb-12">
            <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-3">
              · CHAPTER · 04
            </p>
            <h1 className="font-display text-5xl font-bold text-cream-50 tracking-wider">
              選牌
            </h1>
            <p className="text-cream-200/50 text-sm tracking-[0.3em] mt-2">
              C U S T O M · D R A W
            </p>
          </div>

          <div className="mb-6">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-3">
              · YOUR QUESTION
            </p>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={4}
              placeholder="輸入你想詢問的問題(可留白)⋯⋯"
              className="w-full bg-ink-900/60 border border-ink-700 focus:border-ember-400 rounded-2xl px-5 py-4 text-cream-50 placeholder-cream-200/30 outline-none resize-none font-serif-tc"
            />
          </div>

          {/* 牌陣選擇:2x2 */}
          <div className="mb-6">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-3">
              · CHOOSE SPREAD · 選擇牌陣
            </p>
            <div className="grid grid-cols-2 gap-3">
              {SPREADS.map((spread) => {
                const isSelected = spreadId === spread.id
                return (
                  <button
                    key={spread.id}
                    onClick={() => setSpreadId(spread.id)}
                    className={`relative py-5 px-4 rounded-2xl border-2 transition-all text-left ${
                      isSelected
                        ? 'bg-ember-500/10 border-ember-400'
                        : 'bg-ink-900/60 border-ink-700 hover:border-ink-600'
                    }`}
                  >
                    <div className="font-serif-tc text-base text-cream-50">
                      {spread.nameZh}
                    </div>
                    <div className="font-mono text-[10px] tracking-[0.2em] mt-1 text-cream-200/60">
                      {spread.subtitleZh}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mb-8">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-3">
              · INTERPRETATION MODE
            </p>
            <button
              onClick={() => setAutoInterpret(!autoInterpret)}
              className="w-full bg-ink-900/60 border border-ink-700 rounded-2xl p-5 flex items-center justify-between hover:border-ink-600 transition-colors"
            >
              <div className="text-left">
                <p className="font-serif-tc text-cream-50">
                    {autoInterpret ? '自動解讀' : '手動解讀'}
                </p>
                <p className="text-xs text-cream-200/50 mt-1">{autoInterpret ? '選牌完成後立即顯示 AI 解讀' : '需點擊按鈕才顯示 AI 解讀'}</p>
              </div>
              <div className={`w-14 h-7 rounded-full p-1 transition-colors ${
                autoInterpret ? 'bg-ember-500' : 'bg-ink-700'
              }`}>
                <div className={`w-5 h-5 rounded-full bg-cream-50 transition-transform ${
                  autoInterpret ? 'translate-x-7' : 'translate-x-0'
                }`} />
              </div>
            </button>
          </div>

          <button
            onClick={startSelecting}
            className="w-full py-5 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-2xl font-mono text-sm tracking-[0.4em] font-bold transition-colors"
          >
            START 開始選牌
          </button>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen px-6 pt-32 pb-16">
      <div className="max-w-3xl mx-auto">

        <div className="text-center mb-10">
          <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-3">
            · {currentSpread.nameZh.includes('無') ? 'YOUR SELECTION' : spreadCode} · {currentSpread.nameZh}
          </p>
          {question && (
            <p className="font-serif-tc text-cream-100 text-lg leading-relaxed">
              「{question}」
            </p>
          )}
        </div>

        <div className={`grid gap-4 mb-10 ${
          selectedCards.length === 1
            ? 'grid-cols-1 max-w-xs mx-auto'
            : selectedCards.length === 5
            ? 'grid-cols-1 max-w-xs mx-auto sm:max-w-none sm:grid-cols-3 lg:grid-cols-5'
            : 'grid-cols-3'
        }`}>
          {selectedCards.map((card, idx) => {
            const positionLabel = currentSpread.positions?.[idx]
            return (
              <div key={idx} className="text-center">
                {/* 時間流位置標籤 */}
                {positionLabel && (
                  <div className="mb-3">
                    <p className="font-mono text-[10px] tracking-[0.3em] text-ember-400/70 text-center">
                      · POSITION · 0{idx + 1}
                    </p>
                    <p className="font-display text-2xl text-cream-50 text-center mt-1 tracking-widest">
                      {positionLabel}
                    </p>
                  </div>
                )}

                <div onClick={() => editCard(idx)} className="cursor-pointer group">
                  <div className="aspect-[2/3] rounded-xl overflow-hidden border-2 border-ink-700 group-hover:border-ember-400 bg-ink-950 mb-3 transition-colors">
                    <img
                      src={card.image}
                      alt={card.nameZh}
                      className="w-full h-full object-cover"
                      style={{ transform: card.isReversed ? 'rotate(180deg)' : 'none' }}
                    />
                  </div>
                  <p className="text-xs font-mono tracking-widest text-cream-200/40">
                    CARD {String(idx + 1).padStart(2, '0')}
                  </p>
                  <p className="font-display text-xl text-cream-50 mt-1">
                    {card.nameEn}
                  </p>
                  <p className="font-serif-tc text-cream-100 mt-1">
                    {card.nameZh}
                  </p>
                  <span className={`inline-block mt-2 px-3 py-1 rounded-full text-[10px] font-mono tracking-[0.3em] border ${
                    card.isReversed
                      ? 'border-blood-500/60 text-blood-500 bg-blood-600/10'
                      : 'border-ember-400/60 text-ember-300 bg-ember-500/10'
                  }`}>
                    {card.isReversed ? 'REVERSED 逆位' : 'UPRIGHT 正位'}
                  </span>
                  <p className="text-cream-200/30 text-[10px] mt-2 group-hover:text-ember-400/60 transition-colors">
                    點擊修改
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* 是否牌陣的醒目答案區 */}
        {yesNoAnswer && selectedCards.length > 0 && (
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

        <div className="text-center mb-8">
          <button
            onClick={resetAll}
            className="text-cream-200/40 hover:text-ember-300 text-xs font-mono tracking-[0.3em] transition-colors"
          >
            RESET 重新選牌
          </button>
        </div>

        {showInterpretation && (
          <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-6 mb-8">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-4">
              · INTERPRETATION 牌面解讀
            </p>
            {isInterpreting ? (
              <div className="py-8 text-center">
                <p className="text-cream-200/60 text-sm">正在解讀牌面⋯⋯</p>
              </div>
            ) : (
              <div className="text-cream-100 text-sm leading-relaxed whitespace-pre-wrap font-serif-tc">
                {interpretation}
              </div>
            )}
          </div>
        )}

        {!showInterpretation && (
          <div className="text-center mb-8">
            <button
              onClick={triggerInterpret}
              className="px-8 py-3 border border-ember-400 text-ember-300 hover:bg-ember-500/10 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
            >
              INTERPRET 進行 AI 解讀
            </button>
          </div>
        )}

        {(!autoInterpret || (showInterpretation && !isInterpreting && interpretation)) && !savedId && (
          <div className="bg-ink-900/60 border border-ink-700 rounded-2xl p-6 mb-8">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-4">
              · YOUR REFLECTION 你的紀錄
            </p>
            <textarea
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              rows={5}
              placeholder="今天的我覺得⋯⋯"
              className="w-full bg-ink-950/50 border border-ember-400/40 focus:border-ember-400 rounded-xl px-4 py-3 text-cream-50 placeholder-cream-200/30 outline-none resize-none font-serif-tc"
            />
            <div className="text-right mt-4">
              <button
                onClick={saveJournal}
                className="px-8 py-3 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold transition-colors"
              >
                SAVE 保存
              </button>
            </div>
          </div>
        )}

        {savedId && (
          <div className="text-center bg-ember-500/10 border border-ember-400/40 rounded-xl p-6 mb-6">
            <p className="text-ember-300 mb-4">已保存到日記</p>
            <button
              onClick={() => navigate('/journal')}
              className="px-6 py-2.5 bg-ember-500 hover:bg-ember-400 text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold transition-colors"
            >
              VIEW 查看日記
            </button>
          </div>
        )}

      </div>

      {showPicker && (
        <CardPicker
          cardIndex={editingIndex !== null ? editingIndex : selectedCards.length}
          totalCount={cardCount}
          excludeIds={excludeIds}
          majorOnly={currentSpread.majorOnly}
          positionLabel={currentSpread.positions?.[editingIndex !== null ? editingIndex : selectedCards.length]}
          onConfirm={handlePickerConfirm}
          onCancel={() => {
            if (selectedCards.length === 0) {
              navigate('/')
            } else {
              setShowPicker(false)
              setEditingIndex(null)
            }
          }}
        />
      )}
    </div>
  )
}

export default CustomDrawPage
