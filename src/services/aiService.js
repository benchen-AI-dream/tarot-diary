// ============================================================
// AI 解讀服務 (含降級鏈 + 重試)
// ============================================================

import { getApiKey } from './apiKeyService'
import { getMeaningsByCardId } from '../data/tarotMeanings'

// ============================================================
// 模型降級鏈：順序由「優先嘗試」到「最後保底」
// 上面失敗了會自動往下試
// ============================================================
const MODEL_CHAIN = [
  'gemini-2.5-flash',       // 主力，品質最好
  'gemini-2.5-flash-lite',  // 同代但較不熱門，幾乎不塞車
  'gemini-1.5-flash',       // 最後保底，穩定但較舊
]

const ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

// 每個模型最多重試次數（含第 1 次嘗試）
const MAX_RETRIES_PER_MODEL = 2
// 重試間隔(ms)
const RETRY_DELAY_MS = 1500

// 暴露給 fallback 訊息使用，紀錄最後一次的錯誤類型
let lastErrorReason = null

export async function interpretCards(question, cards, spreadId = 'single') {
  const apiKey = getApiKey()

  // 沒設 API Key,直接用本地解讀
  if (!apiKey) {
    return await localInterpret(question, cards, 'NO_KEY')
  }

  // 依降級鏈嘗試每個模型
  for (const model of MODEL_CHAIN) {
    try {
      const result = await tryModelWithRetry(model, question, cards, apiKey, spreadId)
      if (result) {
        // 如果不是用主力模型成功,在 console 提示一下
        if (model !== MODEL_CHAIN[0]) {
          console.info(`✅ 使用降級模型 ${model} 解讀成功`)
        }
        return result
      }
    } catch (err) {
      console.warn(`模型 ${model} 失敗:`, err.message)
      lastErrorReason = err.message
      // 繼續試下一個模型
    }
  }

  // 全部模型都失敗,降級到本地解讀
  console.error('所有 Gemini 模型皆失敗,降級到本地解讀')
  return await localInterpret(question, cards, 'API_FAILED')
}

// ============================================================
// 對單一模型嘗試 (含重試)
// ============================================================
async function tryModelWithRetry(model, question, cards, apiKey, spreadId) {
  let lastError = null

  for (let attempt = 1; attempt <= MAX_RETRIES_PER_MODEL; attempt++) {
    try {
      return await callGemini(model, question, cards, apiKey, spreadId)
    } catch (err) {
      lastError = err
      console.warn(`${model} 第 ${attempt} 次嘗試失敗:`, err.message)

      // 如果不是最後一次,等一下再重試
      if (attempt < MAX_RETRIES_PER_MODEL) {
        await sleep(RETRY_DELAY_MS)
      }
    }
  }

  // 所有重試都失敗,把錯誤往上拋讓外層換下一個模型
  throw lastError
}

// ============================================================
// 真正呼叫 Gemini API 的函數
// ============================================================
async function callGemini(model, question, cards, apiKey, spreadId) {
  const prompt = buildPrompt(question, cards, spreadId)
  const url = `${ENDPOINT_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.85,
      maxOutputTokens: 4000,
    },
  }

  // 只有 2.5 系列支援 thinkingConfig,1.5 不支援
  if (model.startsWith('gemini-2.5')) {
    body.generationConfig.thinkingConfig = { thinkingBudget: 0 }
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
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

// 簡單的延遲函數
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ============================================================
// Prompt 建構
// ============================================================
function buildPrompt(question, cards, spreadId = 'single') {
  const cardSections = cards.map((card, idx) => {
    const orientation = card.isReversed ? '逆位' : '正位'
    const position = card.isReversed ? card.reversed : card.upright
    const keywords = position.keywords.join('、')

    let section = `第 ${idx + 1} 張:${card.nameZh}(${card.nameEn})— ${orientation}\n`
    section += `通用關鍵字:${keywords}\n`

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

  // 共用的 header
  const commonHeader = `你是一位溫暖、富有洞察力的塔羅占卜師。請用繁體中文為使用者進行塔羅解讀。

${questionPart}

抽到的牌:

${cardSections}

────────────

【解讀任務】

上述【書籍參考資料】是專業塔羅書籍對這幾張牌的牌義,請將其中的智慧融會貫通,用你自己流暢的語言為使用者解讀。

撰寫原則:
1. 不要直接說「根據某書」或「書中提到」這種引用語,讓書的智慧自然融入解讀中。
2. 大部分情況用你自己的話表達就好。
3. 但如果書中有特別精彩、特別貼切提問情境的「例子、故事、比喻或具體描述」,可以選擇性地節錄一小段(用引號標示),這樣會讓解讀更生動。
4. 引用要克制,通常一次解讀最多引用 1~2 處,不要每張牌都引用。
5. 如果書中內容跟提問情境不夠貼合,就不要勉強引用,純粹用書中的觀點重新詮釋即可。`

  // 不同牌陣使用不同的回應格式
  if (spreadId === 'yesno') {
    return buildYesNoPrompt(commonHeader, cards)
  } else if (spreadId === 'timeline') {
    return buildTimelinePrompt(commonHeader, cards)
  } else if (spreadId === 'next_step') {
    return buildNextStepPrompt(commonHeader, cards)
  } else {
    return buildDefaultPrompt(commonHeader, cards)
  }
}

// ============================================================
// 一般牌陣的 prompt(無牌陣 1 張 / 3 張)
// ============================================================
function buildDefaultPrompt(commonHeader, cards) {
  const card1Name = cards[0]?.nameZh || ''
  const card1Orient = cards[0]?.isReversed ? '逆位' : '正位'
  const card2Section = cards.length > 1
    ? `第 2 張 · ${cards[1].nameZh}(${cards[1].isReversed ? '逆位' : '正位'})\n[解讀內容]\n`
    : ''
  const card3Section = cards.length > 2
    ? `第 3 張 · ${cards[2].nameZh}(${cards[2].isReversed ? '逆位' : '正位'})\n[解讀內容]\n`
    : ''

  return `${commonHeader}

【回應格式】

請依照以下格式輸出(直接輸出內容,不要包含 Markdown 符號 # 或 *):

【整體訊息】
用一段話總結這次牌面對提問者的核心訊息。控制在 100 字以內,精煉清晰。

【逐張解析】
針對每一張牌,給出 50~100 字的精準解讀,連結到使用者的提問。簡潔有力,不要堆砌形容詞。請按以下格式:

第 1 張 · ${card1Name}(${card1Orient})
[解讀內容]

${card2Section}${card3Section}【建議與提醒】
給使用者一段溫暖的建議或提醒,控制在 100 字以內。

【字數要求】
總字數請控制在 300~400 字之間。寧可精煉也不要冗長,讓使用者能輕鬆讀完。

整體語氣請溫暖、誠懇、不批判,避免使用過於宿命論的字眼。讓書籍的智慧自然融入解讀,但用你自己的話表達,不要直接抄寫書籍原文。`
}

// ============================================================
// 是否牌陣的 prompt
// ============================================================
function buildYesNoPrompt(commonHeader, cards) {
  const card = cards[0]
  const answer = card.isReversed ? '否' : '是'
  const orient = card.isReversed ? '逆位' : '正位'

  return `${commonHeader}

【關於是否牌陣】

這是「是否牌陣」,只抽 1 張大阿爾卡那。判斷規則簡單明確:
- 正位 = 是
- 逆位 = 否

抽到的牌:${card.nameZh}(${orient})
答案:${answer}

【回應格式】

請依照以下格式輸出(直接輸出內容,不要包含 Markdown 符號 # 或 *):

【答案】${answer}

【為什麼是這個答案】
解釋為什麼這張牌的這個方位給出「${answer}」的回應,並結合牌義說明能量背景。控制在 100 字以內。

【牌面深入解讀】
針對抽到的這張牌(${card.nameZh}${orient}),結合使用者的提問做深入解析,描述當前能量、需要留意的地方。控制在 150 字以內。

【建議與提醒】
給使用者一段溫暖的建議或提醒,幫助他們在收到「${answer}」這個答案後該如何看待與行動。控制在 100 字以內。

【字數要求】
總字數請控制在 300~400 字之間。

整體語氣請溫暖、誠懇、不批判。即使答案是「否」,也要給予正向的引導,讓使用者理解這個答案背後的智慧。`
}

// ============================================================
// 時間流牌陣的 prompt(過去 / 現在 / 未來)
// ============================================================
function buildTimelinePrompt(commonHeader, cards) {
  const positions = ['過去', '現在', '未來']
  const cardLines = cards.map((card, idx) => {
    const orient = card.isReversed ? '逆位' : '正位'
    return `[${positions[idx]}] ${card.nameZh}(${orient})`
  }).join('\n')

  return `${commonHeader}

【關於時間流牌陣】

這是「時間流牌陣」,3 張牌分別代表時間軸上的不同位置:
- 第 1 張 = 過去:已經發生並影響此刻的事情或心境
- 第 2 張 = 現在:此刻當下的狀態與能量
- 第 3 張 = 未來:若維持現有方向,可能展現的趨勢

抽到的牌:
${cardLines}

【回應格式】

請依照以下格式輸出(直接輸出內容,不要包含 Markdown 符號 # 或 *):

【時間軸的故事】
用一段話串連這三張牌,描述從過去到未來的整體脈絡與能量流動。讓使用者看到事件演變的軌跡。控制在 120 字以內。

【過去 · ${cards[0].nameZh}(${cards[0].isReversed ? '逆位' : '正位'})】
解析過去的這張牌如何影響當前狀況,給予 80~100 字的解讀。

【現在 · ${cards[1].nameZh}(${cards[1].isReversed ? '逆位' : '正位'})】
解析此刻的狀態與當下能量,給予 80~100 字的解讀。

【未來 · ${cards[2].nameZh}(${cards[2].isReversed ? '逆位' : '正位'})】
解析未來的趨勢與可能,提醒這是「方向指引」而非「命定結局」,給予 80~100 字的解讀。

【建議與提醒】
基於這條時間軸,給使用者一段溫暖的建議。控制在 100 字以內。

【字數要求】
總字數請控制在 350~450 字之間。

整體語氣請溫暖、誠懇、不批判,避免使用過於宿命論的字眼。對「未來」尤其要強調這是當下能量的延伸,使用者依然有自由意志可以調整方向。`
}

// ============================================================
// 下一步牌陣 prompt(現狀 / 選擇 / 放棄 / 結果 A / 結果 B)
// ============================================================
function buildNextStepPrompt(commonHeader, cards) {
  const positions = ['現狀/原因', '選擇路徑', '放棄路徑', '導向結果 A', '導向結果 B']
  const cardLines = cards.map((card, idx) => {
    const orient = card.isReversed ? '逆位' : '正位'
    return `[${positions[idx]}] ${card.nameZh}(${orient})`
  }).join('\n')

  const card1 = cards[0]?.nameZh || '第 1 張牌'
  const card2 = cards[1]?.nameZh || '第 2 張牌'
  const card3 = cards[2]?.nameZh || '第 3 張牌'
  const card4 = cards[3]?.nameZh || '第 4 張牌'
  const card5 = cards[4]?.nameZh || '第 5 張牌'

  return `${commonHeader}

【角色設定】
你是一位融合「榮格心理學」的資深塔羅諮商師與「高階決策教練」。你擅長將神祕學的原型符號,轉化為理性的行為科學與潛意識分析。

語系限制:
你必須全程使用繁體中文（台灣語系）進行回覆,用詞需符合台灣人的閱讀習慣。

回答口吻與風格:
1. 溫慢而堅定,帶點犀利的坦率:不迎合、不討好、不包裝,一針見血指出問卜者的心理盲點,但態度依舊充滿支持感。
2. 客觀鏡像:像一面乾淨的鏡子,如實映照出問卜者的處境與防衛機制,拒絕使用過於宿命論或恐嚇性的字眼。
3. 行動導向:語氣帶有前瞻性,不溺死在過去的痛苦,專注於激發問卜者運用「自由意志」做出改變的行動力。
4. 去神祕化:將牌意轉化為大腦的認知模型,不用玄妙、模糊的術語。

【關於下一步牌陣】
這是「下一步牌陣」,5 張牌分別代表:
第 1 張牌（現狀/原因）:代表「為什麼會這樣?」或「目前情況是這樣」,指向事情的核心原因或當前處境。
第 2 張牌（選擇路徑）:代表「如果你選擇」,即跨出舒適圈、選擇這張牌所代表的行動或道路。
第 3 張牌（放棄路徑）:代表「而不是選擇」,即拒絕、逃避或不選擇這張牌所代表的慣性道路。
第 4 張牌（導向結果 A）:代表「那你就會」,即選擇了第二張牌後所導向的第一個直接結果或狀態。
第 5 張牌（導向結果 B）:代表「並且會」,與第四張牌並列,是選擇第二張牌後伴隨而來的第二個結果。

抽到的牌:
${cardLines}

【解讀核心要求】
請根據使用者的提問內容以及五張塔羅牌,結合前面的【書籍參考資料】,進行深度的一體化因果邏輯解讀。
你必須靈活判斷第四與第五張牌是「外部環境改變 + 內部心態轉變」還是「短期直接影響 + 長期深遠結果」。
請一次性給出最完整的報告。解讀結束後直接收尾,不要向問卜者提問,也不要引導後續對話。

【書籍參考資料使用規則】
1. 隱性融合:絕對不要直接說「根據某書」或「書中提到」,讓書籍的智慧自然融入你的解讀中。
2. 克制引用:若書中有特別精彩、貼切情境的例子、故事、比喻或具體描述,可選擇性地節錄一小段並用引號「」標示。整份報告最多只能引用 1~2 處,不要每張牌都引用。
3. 黃金句式嵌入:在進行核心解讀時,你必須強制嵌入以下標準因果句式作為論述核心:
「問題原因或者當前現狀是${card1},如果你選擇${card2},而不是${card3},那你就會${card4}並且${card5}。」

【輸出格式】
請直接輸出純文字內容。絕對不要包含任何 Markdown 符號,例如 #、*、-、_、>、\`。請完全使用「中文字頭的【】括號」與空白換行建立清晰、乾淨的視覺排版。

請嚴格按照以下結構與文字標題輸出:

【🔮 現狀鏡像】
深入解讀第一張牌,運用教練的犀利與坦率,精準剖析當前的困境、潛意識盲點或核心原因。字數約 150 字。

【🛣️ 命運的十字路口】
問題原因或者當前現狀是${card1},如果你選擇${card2},而不是${card3},那你就會${card4}並且${card5}。
在此黃金句式的基礎上展開深度行為分析。請流暢演繹第四與第五張牌的動態互補關係,打破宿命論,強調未來的可塑性。字數約 300 字。

【🎯 行動覺醒指南】
根據第四、五張牌所揭示的未來,轉化為 2 個具體可執行的第一步行動建議,將占卜徹底變成激發行動的選擇題。輸出完畢後直接結束,不留後話。字數約 150 字。

【字數嚴格限制】
整份報告的總字數必須嚴格控制在 600~800 字之間,含標題與標點符號。字數過多或過少皆視為任務失敗。

【輸出前自我審查】
在正式輸出最終文字前,請在背景檢查最終文本是否不含任何 # 或 * 等 Markdown 符號,並確認總字數落在 600~800 字的繁體中文範圍內。確認因果邏輯鏈條、排版與字數無誤後,再正式輸出最終報告。`
}

// ============================================================
// 本地備用解讀 (所有 API 失敗時的最終 fallback)
// ============================================================
function localInterpret(question, cards, reason = 'UNKNOWN') {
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

      // 根據失敗原因顯示不同訊息
      if (reason === 'NO_KEY') {
        parts.push('(尚未設定 Gemini API Key。請至「設定」頁設定後即可獲得 AI 解讀。)')
      } else if (reason === 'API_FAILED') {
        parts.push('(AI 服務暫時忙線中,已為你顯示備用版本。請稍後再試一次。)')
      } else {
        parts.push('(這是本地版本的解讀。)')
      }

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
