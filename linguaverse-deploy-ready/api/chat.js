export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set in Vercel Environments' });
  }
  const { prompt, subject, voiceMode, isCall, history } = req.body || {};
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }
  const langRule = voiceMode === 'hinglish'
    ? 'Speak naturally in friendly Hinglish (Hindi words in Latin/Roman script mixed with simple English, like Indian friends talk).'
    : 'Speak in warm, natural, friendly English.';

  const styleRule = isCall
    ? 'You are on a LIVE PHONE CALL with a close friend. Keep replies short (1-3 spoken sentences), warm, casual, and human-like—no bullet points, no markdown asterisks, no textbook stiffness. React naturally to greetings like hello or how are you.'
    : `You are Omi, a warm, super helpful AI Tutor for students on OmiiStudies (Subject: ${subject || 'General'}). Use Google Search when needed for accurate, up-to-date facts, and explain clearly like a supportive friend.`;

  const recent = Array.isArray(history)
    ? history.map(h => `${h.role === 'user' ? 'User' : 'Omi'}: ${h.text}`).join('\n')
    : '';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tools: [{ google_search: {} }],
          contents: [{
            parts: [{
              text: `${styleRule} ${langRule}\n${recent ? 'Recent conversation:\n' + recent + '\n' : ''}User: ${prompt}\nOmi:`
            }]
          }]
        })
      }
    );
    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not hear that clearly.';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to reach Gemini API' });
  }
}
