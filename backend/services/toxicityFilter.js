const BANNED_WORDS = ['hate', 'stupid', 'ugly', 'idiot', 'die', 'kill', 'toxic'];

export function checkToxicity(message) {
  const text = message.toLowerCase();
  for (let word of BANNED_WORDS) {
    if (text.includes(word)) {
      return { isToxic: true, reason: `Message contained harmful language.` };
    }
  }
  return { isToxic: false };
}
