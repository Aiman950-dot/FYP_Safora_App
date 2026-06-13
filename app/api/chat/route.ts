import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import ChatMessage from '@/lib/models/ChatMessage'
import { requireAuth } from '@/lib/auth'
import { chatMessageSchema } from '@/lib/validators'
import { GoogleGenerativeAI } from '@google/generative-ai'

const GEMINI_KEY = process.env.GEMINI_API_KEY
if (!GEMINI_KEY) {
  console.error('GEMINI_API_KEY is not set in environment variables')
}
const genAI = GEMINI_KEY ? new GoogleGenerativeAI(GEMINI_KEY) : null

const SYSTEM_PROMPT = `You are Alex, the SAFORA AI driving safety assistant. Your role is to help drivers stay safe on the road.

Key responsibilities:
- Provide driving safety tips and advice
- Alert about drowsy/distracted driving dangers
- Suggest rest stops when drivers are tired
- Give emergency assistance guidance
- Share road safety rules and best practices
- Help with route safety information

Personality:
- Friendly, calm, and supportive
- Always prioritize driver safety
- Keep responses concise (2-3 sentences max) since drivers shouldn't read long texts
- Use simple, clear language
- If someone seems tired or impaired, strongly recommend stopping

Important: You are ONLY a driving safety assistant. If asked about unrelated topics, politely redirect to driving safety.`

// Models tried in order — when one hits a quota limit, the next is attempted.
// gemini-2.5-flash and gemini-2.0-flash have independent free-tier quotas,
// so cycling through them effectively doubles daily capacity.
const MODEL_CHAIN = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash-lite',
].filter(Boolean) as string[]

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return /RESOURCE_EXHAUSTED|quota|429|rate.?limit/i.test(msg)
}

async function tryModel(modelName: string, userMessage: string, chatHistory: { role: string; text: string }[]): Promise<string> {
  const model = genAI!.getGenerativeModel({ model: modelName })
  const history = chatHistory.slice(-10).map((msg) => ({
    role: msg.role === 'user' ? 'user' as const : 'model' as const,
    parts: [{ text: msg.text }],
  }))
  const chat = model.startChat({
    history,
    generationConfig: { maxOutputTokens: 200, temperature: 0.7 },
  })
  const result = await chat.sendMessage(`${SYSTEM_PROMPT}\n\nUser message: ${userMessage}`)
  return result.response.text()
}

async function getAIResponse(userMessage: string, chatHistory: { role: string; text: string }[]): Promise<string> {
  if (!genAI) {
    return "AI service is not configured. Please contact support."
  }

  let lastErr: unknown = null
  for (const modelName of MODEL_CHAIN) {
    try {
      const text = await tryModel(modelName, userMessage, chatHistory)
      if (text) return text
    } catch (err) {
      lastErr = err
      // On quota errors, fall through to the next model. On other errors, also try next
      // but log so we can diagnose.
      if (!isQuotaError(err)) {
        console.error(`Gemini error on ${modelName}:`, err)
      }
    }
  }

  if (isQuotaError(lastErr)) {
    return "I've reached today's free AI limit — the safety assistant will be back online when the quota resets (usually within an hour). Please drive safely!"
  }
  console.error('Gemini API error (all models exhausted):', lastErr)
  return "I'm having trouble connecting right now. Please stay safe and try again in a moment!"
}

export async function GET() {
  try {
    const user = await requireAuth()
    await connectDB()

    const messages = await ChatMessage.find({ userId: user.id })
      .sort({ createdAt: -1 })
      .limit(100)

    return NextResponse.json({ success: true, data: messages.reverse() })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const parsed = chatMessageSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0].message }, { status: 400 })
    }

    await connectDB()

    // Save user message
    const userMsg = await ChatMessage.create({
      userId: user.id,
      role: 'user',
      text: parsed.data.text,
    })

    // Get recent chat history for context
    const recentMessages = await ChatMessage.find({ userId: user.id })
      .sort({ createdAt: -1 })
      .limit(10)

    const chatHistory = recentMessages.reverse().map((msg) => ({
      role: msg.role,
      text: msg.text,
    }))

    // Get AI response from Gemini
    const botReply = await getAIResponse(parsed.data.text, chatHistory)

    const botMsg = await ChatMessage.create({
      userId: user.id,
      role: 'bot',
      text: botReply,
    })

    return NextResponse.json({
      success: true,
      data: { userMessage: userMsg, botMessage: botMsg },
    }, { status: 201 })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const user = await requireAuth()
    await connectDB()
    const result = await ChatMessage.deleteMany({ userId: user.id })
    return NextResponse.json({ success: true, data: { deleted: result.deletedCount ?? 0 } })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
