// First Sarvam call: speak a typical Munshi readback in Hindi and save it as a WAV file.
// Run: node --env-file=.env sarvam-first-call.js
import fs from 'node:fs';
import { SarvamAIClient } from 'sarvamai';

if (!process.env.SARVAM_API_KEY) throw new Error('SARVAM_API_KEY is not set. Put it in .env');
const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY });

const text = 'दो चीज़ें मिलीं। LIC प्रीमियम 24 हज़ार, और SBI FD डेढ़ लाख, 7 प्रतिशत, 3 साल के लिए। सही है?';
const res = await client.textToSpeech.convert({ text, language_code: 'hi-IN', model: 'bulbul:v4-flash' });

const audio = Buffer.from(res.audios[0], 'base64');
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/sarvam-test.wav', audio);
console.log(`Sarvam TTS ok (request ${res.request_id}): saved data/sarvam-test.wav, ${(audio.length / 1024).toFixed(0)} KB`);
