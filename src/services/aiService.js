// ============================================================
// AI 解讀服務
// ============================================================
// 優先順序:
// 1. 有 Gemini API Key → 呼叫 Gemini AI 解讀,並整合書籍牌義
// 2. 沒有 Key → 使用本地解讀(根據關鍵字組成)
// ============================================================

import { getApiKey } from './apiKeyService'
import { getMeaningsByCardId } from '../data/tarotMeanings'

const GEMINI_MODEL = 'gemini-2.5-flash'
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export async function interpretCards(question, cards) {
  const apiKey = getApiKey()

  if (apiKey) {
    try {
      return await geminiInterpret(question, cards, apiKey)
    } catch (err) {
      console.error('Gemini 解讀失敗,降級到本地解讀:', err)
      return await localInterpret(question, cards)
    }
  }
  return await localInterpret(question, cards)
}

/**
 * 用 Gemini API 進行解讀(整合書籍牌義)
 */
async function geminiInterpret(question, cards, apiKey) {
  const prompt = buildPrompt(question, cards)

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 4000,
        thinkingConfig: {
          thinkingBudget: 0,
        },
      },
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData?.error?.message || `HTTP ${response.status}`)
  }

  const data = await response.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    throw new Error('Gemini 回應格式不正確')
  }
  return text.trim()
}

/**
 * 組成給 Gemini 的提示詞:整合書籍牌義為參考資料
 */
function buildPrompt(question, cards) {
  // 為每張牌組合「基本資訊 + 書籍參考內容」
  const cardSections = cards.map((card, idx) => {
    const orientation = card.isReversed ? '逆位' : '正位'
    const position = card.isReversed ? card.reversed : card.upright
    const keywords = position.keywords.join('、')

    let section = `第 ${idx + 1} 張:${card.nameZh}(${card.nameEn})— ${orientation}\n`
    section += `通用關鍵字:${keywords}\n`

    // 從書籍資料庫取得這張牌的書籍牌義
    const sources = getMeaningsByCardId(card.id)
    if (sources.length > 0) {
      section += `\n【書籍參考資料】\n`
      sources.forEach((src) => {
        const bookMeaning = card.isReversed ? src.reversed : src.upright
        if (bookMeaning) {
          section += `\n《${src.book}》(${src.author})對「${card.nameZh}${orientation}」的解讀:\n${bookMeaning}\n`
        }
      })
    }

    return section
  }).join('\n────────────\n\n')

  const questionPart = question && question.trim()
    ? `使用者的提問是:「${question.trim()}」`
    : '使用者沒有特定提問,請就抽到的牌進行通用解讀。'

  return `你是一位溫暖、富有洞察力的塔羅占卜師。請用繁體中文為使用者進行塔羅解讀。

${questionPart}

抽到的牌:

${cardSections}

────────────

【解讀任務】

上述【書籍參考資料】是專業塔羅書籍對這幾張牌的牌義,請將其中的智慧融會貫通,用你自己流暢的語言為使用者解讀。

撰寫原則:
1. 不要直接說「根據某書」或「書中提到」這種引用語,讓書的智慧自然融入解讀中。
2. 大部分情況用你自己的話表達就好。
3. 但如果書中有特別精彩、特別貼切提問情境的「例子、故事、比喻或具體描述」,可以選擇性地節錄一小段(用引號標示),這樣會讓解讀更生動。例如:某張牌的書中有「就像XXX的故事」這種比喻,而它正好呼應提問者的情境,就可以引述。
4. 引用要克制,通常一次解讀最多引用 1~2 處,不要每張牌都引用。
5. 如果書中內容跟提問情境不夠貼合,就不要勉強引用,純粹用書中的觀點重新詮釋即可。

【回應格式】

請依照以下格式輸出(直接輸出內容,不要包含 Markdown 符號 # 或 *):

【整體訊息】
用一段話(約 100 字)總結這次牌面對提問者的核心訊息。

【逐張解析】
針對每一張牌,分別給出 100~150 字的解讀,連結到使用者的提問。請按以下格式:

第 1 張 · ${cards[0]?.nameZh}(${cards[0]?.isReversed ? '逆位' : '正位'})
[解讀內容]

${cards.length > 1 ? `第 2 張 · ${cards[1]?.nameZh}(${cards[1]?.isReversed ? '逆位' : '正位'})\n[解讀內容]\n` : ''}
${cards.length > 2 ? `第 3 張 · ${cards[2]?.nameZh}(${cards[2]?.isReversed ? '逆位' : '正位'})\n[解讀內容]\n` : ''}
【建議與提醒】
給使用者一段溫暖的建議或提醒(約 100 字)。

整體語氣請溫暖、誠懇、不批判,避免使用過於宿命論的字眼。讓書籍的智慧自然融入解讀,但用你自己的話表達,不要直接抄寫書籍原文。`
}

/**
 * 本地解讀:沒設 API Key 時的備案
 */
function localInterpret(question, cards) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const parts = []

      if (question && question.trim()) {
        parts.push(`針對你的提問「${question.trim()}」,牌面給出以下指引:`)
      } else {
        parts.push('當下時刻的牌面為你揭示如下:')
      }
      parts.push('')

      cards.forEach((card, index) => {
        const position = card.isReversed ? card.reversed : card.upright
        const orientation = card.isReversed ? '逆位' : '正位'

        parts.push(`【第 ${index + 1} 張 · ${card.nameZh}(${orientation})】`)
        parts.push(`關鍵字:${position.keywords.join(' / ')}`)
        parts.push(generateCardNarrative(card))
        parts.push('')
      })

      if (cards.length > 1) {
        parts.push('—— 綜合提示 ——')
        parts.push(generateOverallNarrative(cards))
      }

      parts.push('')
      parts.push('(這是本地版本的解讀。設定 Gemini API Key 後可獲得更深入的 AI 解讀。)')

      resolve(parts.join('\n'))
    }, 800)
  })
}

function generateCardNarrative(card) {
  const position = card.isReversed ? card.reversed : card.upright
  const keywords = position.keywords

  if (card.isReversed) {
    return `這張牌在當前的逆位狀態,提醒你留意「${keywords[0]}」與「${keywords[1] || keywords[0]}」的議題。能量呈現受阻或內化的形式,適合往內探尋。`
  } else {
    return `這張牌的正位顯示「${keywords[0]}」的能量正在運作,伴隨「${keywords[1] || keywords[0]}」的特質。是順勢前行的時機。`
  }
}

function generateOverallNarrative(cards) {
  const reversedCount = cards.filter(c => c.isReversed).length
  const uprightCount = cards.length - reversedCount

  if (reversedCount === 0) {
    return '所有牌皆為正位,顯示能量流動順暢,當下是採取行動的好時機。'
  } else if (uprightCount === 0) {
    return '所有牌皆為逆位,提醒你此刻適合靜下來反思,而非立即行動。'
  } else {
    return `正位 ${uprightCount} 張、逆位 ${reversedCount} 張的組合,顯示這個議題同時存在著推進的能量與需要調整的部分,建議你在行動與沉澱之間取得平衡。`
  }
}