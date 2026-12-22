import { Agent } from '@mastra/core/agent'

// The model comes from the HfG AI Hub. The key stays in the backend (.env); the browser never sees it.
// "hfg/" is only a provider name of our choosing; everything after it is the AI Hub's model id.
const MODEL = 'hfg/gpt-6-luna'

const summarizer = new Agent({
  id: 'summarizer',
  name: 'Summarizer',
  instructions: `You summarize the text of a sticky note on a whiteboard.
Answer with the summary only: no greeting, no heading, no quotation marks.
Keep it short enough to fit on a sticky note, at most three short sentences or bullet points.
Write in the language of the text.`,
  model: { id: MODEL, url: process.env.HFG_BASE_URL, apiKey: process.env.HFG_API_KEY },
})

export async function summarize(text: string) {
  const result = await summarizer.generate(text)
  return result.text.trim()
}
