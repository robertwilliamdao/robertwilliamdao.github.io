/*
  Copy of the two chat boxes in step 04 "Ask anything" of How it works (the graphic, not the sidebar).
  Left box: the user's copy edit of 2026-12-10 (not in Figma; before, the words of question-card / Q-03,
  node 379:200328).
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
    question: 'Which handling contracts renew this quarter, and which look at risk?',
    answer: 'Six contracts renew before the end of March. Two of them missed their turnaround targets last month, so start there.',
  },
  {
    side: 'right',
    eyebrow: 'Q-07 / Ask your fleet',
    question: 'Which aircraft need a check before the summer schedule?',
    answer: 'Two aircraft are due in May. One has a part on back order, so book its hangar slot this week.',
  },
];
