import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CardPicker from '../components/CardPicker'
import { interpretCards } from '../services/aiService'
import { addEntry } from '../services/storageService'

function CustomDrawPage() {
  const navigate = useNavigate()

  const [question, setQuestion] = useState('')
  const [cardCount, setCardCount] = useState(1)
  const [autoInterpret, setAutoInterpret] = useState(true)

  const [selectedCards, setSelectedCards] = useState([])
  const [showPicker, setShowPicker] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)

  const [interpretation, setInterpretation] = useState('')
  const [isInterpreting, setIsInterpreting] = useState(false)
  const [showInterpretation, setShowInterpretation] = useState(false)

  const [userNote, setUserNote] = useState('')
  const [savedId, setSavedId] = useState(null)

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
      const result = await interpretCards(question, cards)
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

          <div className="mb-6">
            <p className="font-mono text-xs tracking-[0.3em] text-ember-400/70 mb-3">
              · NUMBER OF CARDS
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setCardCount(1)}
                className={`p-6 rounded-2xl border-2 transition-all ${
                  cardCount === 1
                    ? 'bg-ember-500/10 border-ember-400'
                    : 'bg-ink-900/60 border-ink-700 hover:border-ink-600'
                }`}
              >
                <p className="font-display text-3xl text-cream-50 mb-1">1</p>
                <p className="font-mono text-xs tracking-[0.3em] text-cream-200/60">
                  SINGLE 單張
                </p>
              </button>
              <button
                onClick={() => setCardCount(3)}
                className={`p-6 rounded-2xl border-2 transition-all ${
                  cardCount === 3
                    ? 'bg-ember-500/10 border-ember-400'
                    : 'bg-ink-900/60 border-ink-700 hover:border-ink-600'
                }`}
              >
                <p className="font-display text-3xl text-cream-50 mb-1">3</p>
                <p className="font-mono text-xs tracking-[0.3em] text-cream-200/60">
                  TRIPLE 三張
                </p>
              </button>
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
            · YOUR SELECTION
          </p>
          {question && (
            <p className="font-serif-tc text-cream-100 text-lg leading-relaxed">
              「{question}」
            </p>
          )}
        </div>

        <div className={`grid gap-4 mb-10 ${
          selectedCards.length === 1 ? 'grid-cols-1 max-w-xs mx-auto' : 'grid-cols-3'
        }`}>
          {selectedCards.map((card, idx) => (
            <div key={idx} className="text-center">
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
          ))}
        </div>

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