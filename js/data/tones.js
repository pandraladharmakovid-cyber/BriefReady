/**
 * F33 — Client reply tone selector: two templates.
 *  - chat:  short, numbered, keeps priority tags — for WhatsApp / iMessage
 *  - email: polite wrapper with placeholders — for a formal first email
 * The tone applies to copy and download of the question list.
 */

export const TONES = {
  chat: {
    id: 'chat',
    label: 'Concise chat',
    format(questions) {
      return questions.map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.text}`).join('\n');
    },
  },
  email: {
    id: 'email',
    label: 'Formal email',
    format(questions) {
      const list = questions.map((q, i) => `${i + 1}. ${q.text}`).join('\n');
      return [
        'Hi [Client name],',
        '',
        'Thank you for your message. Before I start, a few quick questions so the brief matches what you have in mind:',
        '',
        list,
        '',
        'Happy to discuss any of these on a call if that is easier.',
        '',
        'Best regards,',
        '[Your name]',
      ].join('\n');
    },
  },
};

export const TONE_LIST = [TONES.chat, TONES.email];

/** Render the question list in the chosen tone (defaults to chat). */
export function renderQuestionsText(questions, toneId) {
  const tone = TONES[toneId] || TONES.chat;
  if (!questions || !questions.length) {
    return tone.id === 'email'
      ? 'Hi [Client name],\n\n…no open questions right now.\n\nBest regards,\n[Your name]'
      : 'No open questions.';
  }
  return tone.format(questions);
}
