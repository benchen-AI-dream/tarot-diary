import { useState, useEffect, useRef } from 'react'
import Picker from 'react-mobile-picker'
import { MAJOR_CARDS, SUITS, RANKS, getCardByCriteria } from '../data/cards'

function CardPicker({ cardIndex, totalCount, excludeIds = [], majorOnly = false, positionLabel = null, onConfirm, onCancel }) {
  // 是否牌陣強制只能用大牌
  const [arcana, setArcana] = useState('major')
  const [majorNumber, setMajorNumber] = useState(0)
  const [suit, setSuit] = useState('wands')
  const [rankSuffix, setRankSuffix] = useState('ace')
  const [isReversed, setIsReversed] = useState(false)

  // 滑鼠拖曳支援
  const dragRef = useRef({ isDragging: false, startY: 0, accumulated: 0 })

  // 如果是 majorOnly,確保 arcana 鎖在 major
  useEffect(() => {
    if (majorOnly && arcana !== 'major') {
      setArcana('major')
    }
  }, [majorOnly, arcana])

  const selectedCard = arcana === 'major'
    ? getCardByCriteria('major', null, majorNumber)
    : getCardByCriteria('minor', suit, rankSuffix)

  const isExcluded = selectedCard && excludeIds.includes(selectedCard.id)

  const majorOptions = MAJOR_CARDS.map(c => `${c.number}.${c.nameZh}`)
  const suitOptions = SUITS.map(s => s.nameZh)
  const rankOptions = RANKS.map(r => r.label)

  const handleMajorChange = (val) => {
    const numStr = val.number.split('.')[0]
    setMajorNumber(parseInt(numStr, 10))
  }

  const handleMinorChange = (val) => {
    const suitObj = SUITS.find(s => s.nameZh === val.suit)
    const rankObj = RANKS.find(r => r.label === val.rank)
    if (suitObj) setSuit(suitObj.id)
    if (rankObj) setRankSuffix(rankObj.suffix)
  }

  const currentMajorValue = `${majorNumber}.${MAJOR_CARDS.find(c => c.number === majorNumber)?.nameZh || ''}`
  const currentSuitValue = SUITS.find(s => s.id === suit)?.nameZh || '權杖'
  const currentRankValue = RANKS.find(r => r.suffix === rankSuffix)?.label || '一'

  // ===== 滑鼠拖曳 → 觸發滾輪事件 =====
  const handleMouseDown = (e) => {
    dragRef.current.isDragging = true
    dragRef.current.startY = e.clientY
    dragRef.current.accumulated = 0
    dragRef.current.target = e.target
    e.preventDefault()
  }

  const handleMouseMove = (e) => {
    if (!dragRef.current.isDragging) return
    const deltaY = dragRef.current.startY - e.clientY
    dragRef.current.accumulated += deltaY
    dragRef.current.startY = e.clientY

    const threshold = 54
    if (Math.abs(dragRef.current.accumulated) >= threshold) {
      const direction = dragRef.current.accumulated > 0 ? 1 : -1
      const elem = document.elementFromPoint(e.clientX, e.clientY)
      const column = elem?.closest('[role="listbox"]') || elem?.closest('.picker-column')
      if (column) {
        const wheelEvent = new WheelEvent('wheel', {
          deltaY: direction * 100,
          bubbles: true,
          cancelable: true,
        })
        column.dispatchEvent(wheelEvent)
      }
      dragRef.current.accumulated = 0
    }
  }

  const handleMouseUp = () => {
    dragRef.current.isDragging = false
    dragRef.current.accumulated = 0
  }

  const renderItem = (opt) => (
    <Picker.Item key={opt} value={opt}>
      {({ selected }) => (
        <div className={`text-center font-serif-tc ${
          selected ? 'text-ember-300 text-lg' : 'text-cream-200/40 text-sm'
        }`}>
          {opt}
        </div>
      )}
    </Picker.Item>
  )

  return (
    <div className="fixed inset-0 z-[100] bg-ink-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.3s_ease-out]">
      <div className="bg-ink-900 border border-ember-400/30 rounded-2xl p-6 max-w-md w-full">

        <div className="text-center mb-6">
          <p className="font-mono text-xs tracking-[0.4em] text-ember-400/70 mb-2">
            · CARD · {String(cardIndex + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
          </p>
          {/* 時間流的位置標籤(若有) */}
          {positionLabel ? (
            <h2 className="font-display text-2xl text-cream-50">
              請選擇代表「<span className="text-ember-300">{positionLabel}</span>」的牌
            </h2>
          ) : (
            <h2 className="font-display text-2xl text-cream-50">
              選擇第 {cardIndex + 1} 張牌
            </h2>
          )}
        </div>

        {/* 大牌/小牌切換:是否牌陣會隱藏這個 */}
        {!majorOnly && (
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setArcana('major')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-serif-tc tracking-widest transition-colors ${
                arcana === 'major'
                  ? 'bg-ember-500/20 border border-ember-400 text-ember-300'
                  : 'bg-ink-800 border border-ink-700 text-cream-200/60'
              }`}
            >
              大阿爾克那
            </button>
            <button
              onClick={() => setArcana('minor')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-serif-tc tracking-widest transition-colors ${
                arcana === 'minor'
                  ? 'bg-ember-500/20 border border-ember-400 text-ember-300'
                  : 'bg-ink-800 border border-ink-700 text-cream-200/60'
              }`}
            >
              小阿爾克那
            </button>
          </div>
        )}

        {/* 是否牌陣的提示文字 */}
        {majorOnly && (
          <div className="mb-5 text-center">
            <p className="font-mono text-[10px] tracking-[0.3em] text-ember-400/70">
              · MAJOR ARCANA ONLY · 僅限大阿爾克那
            </p>
          </div>
        )}

        {/* 滾筒區 */}
        <div
          className="bg-ink-950/60 rounded-xl p-4 mb-5 border border-ink-700 cursor-grab active:cursor-grabbing select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {arcana === 'major' ? (
            <Picker
              value={{ number: currentMajorValue }}
              onChange={handleMajorChange}
              wheelMode="normal"
              height={216}
              itemHeight={54}
            >
              <Picker.Column name="number">
                {majorOptions.map(renderItem)}
              </Picker.Column>
            </Picker>
          ) : (
            <Picker
              value={{ suit: currentSuitValue, rank: currentRankValue }}
              onChange={handleMinorChange}
              wheelMode="normal"
              height={216}
              itemHeight={54}
            >
              <Picker.Column name="suit">
                {suitOptions.map(renderItem)}
              </Picker.Column>
              <Picker.Column name="rank">
                {rankOptions.map(renderItem)}
              </Picker.Column>
            </Picker>
          )}
        </div>

        <div className="bg-ink-950/40 rounded-xl p-4 mb-5 border border-ink-700">
          <div className="flex items-center gap-4">
            {selectedCard && (
              <>
                <div className="w-20 h-30 rounded-md overflow-hidden border border-ink-600 bg-ink-950 shrink-0">
                  <img
                    src={selectedCard.image}
                    alt={selectedCard.nameZh}
                    className="w-full h-full object-cover"
                    style={{ transform: isReversed ? 'rotate(180deg)' : 'none' }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-lg text-cream-50">
                    {selectedCard.nameZh}
                  </p>
                  <p className="font-mono text-xs text-cream-200/50 mt-1">
                    {selectedCard.nameEn}
                  </p>
                  {isExcluded && (
                    <p className="text-blood-500 text-xs mt-2">
                      此牌已被選過,請選擇其他牌
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setIsReversed(false)}
            className={`flex-1 py-2.5 rounded-lg text-xs font-mono tracking-[0.3em] transition-colors ${
              !isReversed
                ? 'bg-ember-500/20 border border-ember-400 text-ember-300'
                : 'bg-ink-800 border border-ink-700 text-cream-200/60'
            }`}
          >
            UPRIGHT 正位
          </button>
          <button
            onClick={() => setIsReversed(true)}
            className={`flex-1 py-2.5 rounded-lg text-xs font-mono tracking-[0.3em] transition-colors ${
              isReversed
                ? 'bg-blood-600/20 border border-blood-500 text-blood-500'
                : 'bg-ink-800 border border-ink-700 text-cream-200/60'
            }`}
          >
            REVERSED 逆位
          </button>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 border border-ink-600 text-cream-200/70 rounded-xl font-mono text-xs tracking-[0.3em] transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => selectedCard && !isExcluded && onConfirm(selectedCard, isReversed)}
            disabled={!selectedCard || isExcluded}
            className="flex-1 py-3 bg-ember-500 hover:bg-ember-400 disabled:opacity-40 disabled:cursor-not-allowed text-ink-950 rounded-xl font-mono text-xs tracking-[0.3em] font-bold transition-colors"
          >
            確定
          </button>
        </div>

      </div>
    </div>
  )
}

export default CardPicker