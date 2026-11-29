import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HINDI_1_99, parseAmount, parseRate, parseTenureMonths, tokenize, amountWords, formatINR } from '../server/numbers.js';

test('spoken Indian amounts -> rupees', () => {
  const cases = {
    '24 hazaar': 24000,
    'dedh lakh': 150000,
    'dhai sau': 250,
    'sawa lakh': 125000,
    'dedh crore': 15000000,
    'saadhe teen lakh': 350000,
    'paune do lakh': 175000,
    '1 lakh 20 hazaar': 120000,
    'do lakh pachas hazaar': 250000,
    '24 hazaar 500': 24500,
    '₹24,000': 24000,
    'Rs. 1,50,000/-': 150000,
    '1.5 lakh': 150000,
    '25000 rupaye': 25000,
    'das rupaye': 10,
    '24k': 24000,
    // Devanagari and Gujarati, as speech-to-text returns them
    '24 हज़ार': 24000,
    '24 हजार': 24000,
    'डेढ़ लाख': 150000,
    'ढाई सौ': 250,
    'चौबीस हजार': 24000,
    'साढ़े तीन लाख': 350000,
    '२४ हज़ार': 24000,
    'દોઢ લાખ': 150000,
    '24 હજાર': 24000,
  };
  for (const [spoken, rupees] of Object.entries(cases)) {
    assert.equal(parseAmount(spoken), rupees, spoken);
  }
});

test('the Round 1 example sentence', () => {
  const s = 'Aaj LIC ka premium bhara 24 hazaar, aur SBI mein dedh lakh ki FD karayi, 7 percent, teen saal.';
  const t = tokenize(s);
  assert.equal(parseAmount(s), 24000);
  assert.equal(parseRate(t), 7);
  assert.equal(parseTenureMonths(t), 36);
});

test('rates, tenures and dates are not amounts', () => {
  assert.equal(parseAmount('7 percent'), null);
  assert.equal(parseAmount('teen saal'), null);
  assert.equal(parseAmount('5 December'), null);
  assert.equal(parseAmount('25 November 2029'), null);
  assert.equal(parseAmount('FD karayi'), null);
});

test('rate and tenure words', () => {
  assert.equal(parseRate(tokenize('saadhe saat pratishat')), 7.5);
  assert.equal(parseRate(tokenize('7.1%')), 7.1);
  assert.equal(parseTenureMonths(tokenize('5 years')), 60);
  assert.equal(parseTenureMonths(tokenize('18 mahine')), 18);
  assert.equal(parseTenureMonths(tokenize('तीन साल')), 36);
});

test('rupees -> spoken words, the Indian way', () => {
  assert.equal(amountWords(150000, 'hi'), 'डेढ़ लाख');
  assert.equal(amountWords(24000, 'hi'), '24 हज़ार');
  assert.equal(amountWords(250, 'hi'), 'ढाई सौ');
  assert.equal(amountWords(350000, 'hi'), 'साढ़े 3 लाख');
  assert.equal(amountWords(340000, 'hi'), '3 लाख 40 हज़ार');
  assert.equal(amountWords(150000, 'gu'), 'દોઢ લાખ');
  assert.equal(amountWords(150000, 'en'), '1.5 lakh');
  assert.equal(formatINR(150000), '₹1,50,000');
});

test('every Hindi number word 1-99 is unique and parses', () => {
  assert.equal(HINDI_1_99.length, 99);
  HINDI_1_99.forEach((word, i) => assert.equal(parseAmount(`${word} हजार`), (i + 1) * 1000, word));
  assert.equal(parseAmount('saat hazaar'), 7000);
  assert.equal(parseAmount('saath hazaar'), 60000);
});
