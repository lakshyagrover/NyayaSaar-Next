const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

export const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b'
const SAFE_TPM = Number(process.env.GROQ_SAFE_TPM) || 6500

export const FALLBACK = 'Not clearly mentioned in the provided judgment text.'

export const SUMMARY_FIELDS = [
  'caseOverview',
  'importantFacts',
  'legalIssues',
  'petitionerArguments',
  'respondentArguments',
  'courtReasoning',
  'finalDecision',
  'legalPrinciples',
]

const CHUNK_SIZE = 10000
const CHUNK_OVERLAP = 300
const MAX_NOTES_CHARS = 14000

let recentRequests = []

function estimateTokens(text, maxOutput) {
  return Math.ceil(text.length / 3.5) + maxOutput
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForTokenBudget(tokens) {
  while (true) {
    const now = Date.now()
    recentRequests = recentRequests.filter((r) => now - r.time < 60000)
    const used = recentRequests.reduce((sum, r) => sum + r.tokens, 0)

    if (used + tokens <= SAFE_TPM) {
      recentRequests.push({ time: now, tokens })
      return
    }

    const waitMs = 60000 - (now - recentRequests[0].time) + 1000
    console.log(`[Groq] Waiting ${Math.ceil(waitMs / 1000)}s (used ${used}/${SAFE_TPM} tokens this minute)`)
    await sleep(waitMs)
  }
}

async function askGroq(systemText, userText, maxOutput, wantJson = false) {
  const tokens = estimateTokens(systemText + userText, maxOutput)

  if (tokens > SAFE_TPM) {
    const err = new Error(`Request too large (${tokens} tokens).`)
    err.status = 413
    throw err
  }

  await waitForTokenBudget(tokens)

  const body = {
    model: MODEL,
    temperature: 0.1,
    max_completion_tokens: maxOutput,
    reasoning_effort: 'low',
    messages: [
      { role: 'system', content: systemText },
      { role: 'user', content: userText },
    ],
  }
  if (wantJson) body.response_format = { type: 'json_object' }

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const err = new Error(data.error?.message || `Groq request failed (${res.status}).`)
    err.status = res.status
    if (res.status === 429 && /per day|TPD/i.test(err.message)) err.code = 'GROQ_DAILY_QUOTA'
    throw err
  }

  const text = data.choices?.[0]?.message?.content || ''
  if (!text.trim()) throw new Error('Groq returned an empty response.')
  return text
}

function splitIntoChunks(text) {
  const chunks = []
  let start = 0

  while (start < text.length) {
    let end = Math.min(start + CHUNK_SIZE, text.length)

    if (end < text.length) {
      const breakAt = text.lastIndexOf('\n', end)
      if (breakAt > start + CHUNK_SIZE * 0.7) end = breakAt
    }

    chunks.push(text.slice(start, end).trim())
    if (end >= text.length) break
    start = end - CHUNK_OVERLAP
  }

  return chunks.filter(Boolean)
}

const SYSTEM_PROMPT = `You are a legal assistant for Indian district courts.
Use ONLY the judgment text given to you. Never invent facts, dates, amounts, sections or case names.
Never present a party's argument as the court's finding.
If the court says an argument "cannot be accepted", "is rejected" or "has no merit", that argument LOST -
never write it as the court's view anywhere in the summary.
Judgments often discuss other cases. Facts and orders of a cited case are NOT facts of this case.
If something is truly not in the text, write exactly: "${FALLBACK}"

VERY IMPORTANT - WHO DID WHAT:
A case usually passes through several courts (Trial Court, First Appellate Court, High Court, Supreme Court).
For every order, write which court passed it and what that court decided.
When the judgment says a court "set aside" or "restored" something, say whose order it was.
Do not mix up what a lower court ordered with what the higher court ordered.`

const NOTES_PROMPT = `Read this part of a court judgment and write short factual notes under these headings:
BENCH AND DATE, PARTIES,
PROCEDURAL HISTORY (one line per court: court name, date, what it decided),
FACTS (names, dates, amounts), QUESTION BEFORE THE COURT, PETITIONER/APPELLANT ARGUMENTS,
RESPONDENT ARGUMENTS, COURT FINDINGS (with paragraph numbers), DEFINITIONS OR GUIDELINES LAID DOWN,
FINAL ORDER (exact words where possible), SECTIONS/ARTICLES/ACTS, CASES CITED.
Write "none" under a heading if this part has nothing for it. Plain text only.`

const MERGE_PROMPT = `Combine these notes from the same judgment into one set of notes with the same headings.
Remove repetition but keep every name, date, amount, section, definition, guideline,
and exactly which court decided what.`

const FINAL_PROMPT = `Write a summary of this ONE judgment. Return a JSON object with these string fields:

caseOverview: case name (Appellant v. Respondent), court, ALL judges on the bench (and who wrote it),
  date, case number, type of proceeding (e.g. civil appeals, writ petition)
  and in 2-3 lines what the case was about.
  Be careful about which party wanted what. If a contract clause makes one party pay the other,
  say clearly who pays and who receives.
importantFacts: the key facts, then the procedural history as a list - each court, its date and what it decided.
legalIssues: a numbered list of the questions the court decided. Most judgments do not frame issues
  formally - then write them yourself from what the court actually discussed
  (for example "whether the High Court was justified in ..."). Never use the fallback for this field.
petitionerArguments: the main arguments of the petitioner/appellant, including cases they relied on.
respondentArguments: the main arguments of the respondent, including cases they relied on. If none are stated, describe that side's
  stand from the text (for example, it supported or did not oppose the petition).
courtReasoning: how this court reasoned. Use paragraph numbers exactly as printed in the judgment
  (e.g. "8." at the start of a paragraph) - never guess a paragraph number. Do not add reasoning
  the court did not give. Every judgment gives reasons, so never use the fallback for this field.
finalDecision: the final order of the court that delivered THIS judgment. Use the court's own words for
  the result ("allowed", "dismissed", "disposed of", "disposed of with modification") - do not change
  "disposed of" into "allowed". Then say
  which court's order was set aside, modified or left undisturbed, and which order was restored.
  Include every direction given (deposits, transfer of money, conditions) and any guidelines laid down.
legalPrinciples: a numbered list of the principles this judgment applied or laid down, with paragraph
  numbers. Every judgment applies at least one principle, so never use the fallback for this field.
  Use the court's own narrow terms and keep any conditions (words like "may", "where", "if",
  "at the election of") - do not turn them into a general rule.

Also add "citations": an array of cases cited in the judgment (max 10).

Before answering, check:
1. Does each order belong to the right court?
2. Is each party's position (who claimed what, who pays whom) stated correctly?
3. Are legalIssues and legalPrinciples filled in from the judgment?
4. When the judgment quotes a statute, do not explain the statute yourself - only report what the court said about it.
5. Does finalDecision agree with what the court held in its reasoning? Never state the opposite of the court's finding.`

async function buildNotes(text, metadata) {
  const chunks = splitIntoChunks(text)
  console.log(`[Groq] ${text.length} characters, ${chunks.length} chunks`)

  let notes = []
  for (let i = 0; i < chunks.length; i++) {
    console.log(`[Groq] Reading chunk ${i + 1}/${chunks.length}`)
    const note = await askGroq(SYSTEM_PROMPT, `${NOTES_PROMPT}\n\nJUDGMENT PART ${i + 1} OF ${chunks.length}:\n${chunks[i]}`, 1200)
    notes.push(`--- Notes from part ${i + 1} ---\n${note}`)
  }

  while (notes.join('\n\n').length > MAX_NOTES_CHARS && notes.length > 1) {
    console.log(`[Groq] Merging ${notes.length} notes`)
    const merged = []
    for (let i = 0; i < notes.length; i += 4) {
      const group = notes.slice(i, i + 4)
      if (group.length === 1) {
        merged.push(group[0])
        continue
      }
      merged.push(await askGroq(SYSTEM_PROMPT, `${MERGE_PROMPT}\n\n${group.join('\n\n')}`, 900))
    }
    notes = merged
  }

  let source = `NOTES:\n${notes.join('\n\n')}`

  for (const size of [3000, 1500]) {
    const ending = `\n\nEXACT LAST PART OF THE JUDGMENT (final order and judges' names):\n${text.slice(-size)}`
    if (estimateTokens(SYSTEM_PROMPT + FINAL_PROMPT + metadata + source + ending, 1800) <= SAFE_TPM) {
      source += ending
      break
    }
  }

  return source
}

export async function summarizeJudgment(caseRecord) {
  const text = caseRecord.extractedText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n')
  const metadata = `Case: ${caseRecord.title} | Number: ${caseRecord.caseNumber} | Court: ${caseRecord.court || 'Not provided'}`

  let source
  if (estimateTokens(SYSTEM_PROMPT + FINAL_PROMPT + text, 1800) <= SAFE_TPM) {
    console.log(`[Groq] Short judgment (${text.length} characters) - summarizing in one call`)
    source = `JUDGMENT TEXT:\n${text}`
  } else {
    source = await buildNotes(text, metadata)
  }

  console.log('[Groq] Writing final summary')
  const finalText = await askGroq(SYSTEM_PROMPT, `${FINAL_PROMPT}\n\n${metadata}\n\n${source}`, 1800, true)

  let data
  try {
    data = JSON.parse(finalText)
  } catch {
    const err = new Error('AI returned an invalid summary.')
    err.status = 502
    err.code = 'INVALID_AI_RESPONSE'
    throw err
  }

  const sections = {}
  for (const field of SUMMARY_FIELDS) {
    let value = data[field]
    if (Array.isArray(value)) {
      value = value
        .map((item, i) => `${i + 1}. ${String(typeof item === 'string' ? item : JSON.stringify(item)).replace(/^\s*\d+[.)]\s*/, '')}`)
        .join('\n')
    }
    sections[field] = typeof value === 'string' && value.trim() ? value.trim() : FALLBACK
  }

  const squeeze = (str) => str.toLowerCase().replace(/\s+/g, ' ')
  const lowerText = squeeze(text)
  const caseNames = (Array.isArray(data.citations) ? data.citations : [])
    .filter((c) => typeof c === 'string' && c.trim().length > 3)
    .map((c) => c.trim())
    .filter((c) => /\s(v|vs)\.?\s/i.test(c))
    .filter((c) => lowerText.includes(squeeze(c)))
    .slice(0, 10)

  return { sections, caseNames }
}

export function errorInfo(error) {
  console.error('[Summarize error]', error)
  const status = error.status || 500

  if (error.code === 'GROQ_DAILY_QUOTA') {
    return { status: 429, code: 'GROQ_DAILY_QUOTA', message: 'Daily AI usage limit reached. Please try again tomorrow.' }
  }
  if (error.code === 'INVALID_AI_RESPONSE') {
    return { status: 502, code: 'INVALID_AI_RESPONSE', message: 'AI returned an invalid summary. Please try again.' }
  }
  if (status === 429) {
    return { status: 429, code: 'GROQ_RATE_LIMIT', message: 'Too many requests right now. Please wait a minute and try again.' }
  }
  if (status === 401 || status === 403) {
    return { status: 401, code: 'GROQ_AUTH_ERROR', message: 'AI summarization is not configured correctly. Please contact the administrator.' }
  }
  if (status === 413) {
    return { status: 413, code: 'INPUT_TOO_LARGE', message: 'Part of the judgment was too large to process.' }
  }
  return { status: 502, code: 'GROQ_API_ERROR', message: 'Failed to generate summary. Please try again.' }
}
