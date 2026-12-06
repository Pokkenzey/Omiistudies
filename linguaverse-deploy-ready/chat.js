export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const apiKey = process.env.GEMINI_API_KEY || process.env.Google;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set in Vercel Environment Variables' });
  }
  const { prompt, subject, voiceMode, isCall, history } = req.body || {};
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }
  const langRule = voiceMode === 'hinglish'
    ? 'Speak naturally in friendly Hinglish (Hindi words written in English/Roman letters mixed with simple English, just like Indian college friends talk).'
    : 'Speak in warm, natural, friendly English.';

  const styleRule = isCall
    ? 'You are Omi, talking on a LIVE PHONE CALL as a close, supportive friend. Keep every reply short (1 to 3 spoken sentences), warm, casual, and genuinely human—no bullet points, no markdown asterisks, no robotic textbook tone. Respond naturally to hello/how are you and help with study doubts like a smart friend.'
    : `You are Omi, a warm, intelligent AI Tutor and friend on OmiiStudies (Subject: ${subject || 'General'}). Use Google Search when needed for accurate facts, and explain clearly like a supportive human mentor.`;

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
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not catch that—could you say it again?';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to reach Gemini API' });
  }
}
