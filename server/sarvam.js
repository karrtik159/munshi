import { SarvamAIClient } from 'sarvamai';

const key = process.env.SARVAM_API_KEY;
const client = key ? new SarvamAIClient({ apiSubscriptionKey: key }) : null;
export const sarvamEnabled = !!client;

// Bias speech-to-text toward the words Munshi hears most (saaras:v4 allows up to 50).
const KEYTERMS = ['LIC', 'SBI', 'FD', 'PPF', 'HDFC', 'ICICI', 'Post Office', 'mediclaim', 'premium', 'lakh', 'hazaar', 'crore'];

/** Browser recording (webm/mp4/wav) -> { transcript, confidence } */
export async function transcribe(audio, mime = 'audio/webm', extraTerms = []) {
  const ext = mime.split(/[/;]/)[1] || 'webm';
  const res = await client.speechToText.transcribe({
    file: { data: audio, filename: `note.${ext}`, contentType: mime },
    model: 'saaras:v4',
    mode: 'codemix', // English words (LIC, FD) stay in Latin, Hindi in Devanagari
    language_code: 'hi-IN',
    keyterms: [...KEYTERMS, ...extraTerms].slice(0, 50),
  });
  return { transcript: res.transcript ?? '', confidence: res.language_probability ?? null };
}

/** Hindi text -> base64 WAV */
export async function speak(text) {
  const res = await client.textToSpeech.convert({ text, language_code: 'hi-IN', model: 'bulbul:v4-flash' });
  return res.audios[0];
}
