/*
  Copy of the two chat boxes in step 04 "Ask anything" of How it works (the graphic, not the sidebar).
  Left box: Figma, word for word (question-card / Q-03, node 379:200328).
  Right box: a PLACEHOLDER written for the concept. "Two aircraft", "May" and "back order" are
  invented. Replace the text here; the boxes take their height from it.
*/
export interface AskChat {
  side: 'left' | 'right';
  eyebrow: string;
  question: string;
  answer: string;
}

export const ASK_CHATS: AskChat[] = [
  {
    side: 'left',
    eyebrow: 'Q-03 / Ask your business',
    question: 'Which accounts renew this quarter, and which ones look at risk?',
    answer: '14 accounts renew before the end of March. Three of them have falling usage and an open support case, so start there.',
  },
  {
    side: 'right',
    eyebrow: 'Q-07 / Ask your fleet',
    question: 'Which aircraft need a check before the summer schedule?',
    answer: 'Two aircraft are due in May. One has a part on back order, so book its hangar slot this week.',
  },
];
