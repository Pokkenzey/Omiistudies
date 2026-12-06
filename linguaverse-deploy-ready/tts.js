export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const { text, voiceMode } = req.body || {};

  const voiceId = voiceMode === 'hinglish'
    ? (process.env.ELEVENLABS_VOICE_ID_HINGLISH || process.env.ELEVENLABS_VOICE_ID)
    : (process.env.ELEVENLABS_VOICE_ID_EN || process.env.ELEVENLABS_VOICE_ID);

  if (!apiKey || !voiceId) {
    return res.status(404).json({ error: 'Custom ElevenLabs voice not configured' });
  }
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }
  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.45, similarity_boost: 0.85, style: 0.35 }
      })
    });
    if (!response.ok) {
      return res.status(response.status).json({ error: 'TTS failed' });
    }
    const arrayBuffer = await response.arrayBuffer();
    res.setHeader('Content-Type', 'audio/mpeg');
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to reach ElevenLabs' });
  }
}
