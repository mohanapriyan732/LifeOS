export const DAILY_QUOTES = [
  'Small steps still carry you somewhere new.',
  'Consistency is kindness you offer your future self.',
  'Learning begins when curiosity outlasts certainty.',
  'Patience gives good things room to take shape.',
  'Make a little room for wonder in the ordinary.',
  'Progress can be quiet and still be real.',
  'Rest is part of the rhythm, not a break from it.',
  'Begin with what you have; let the next step teach you.',
  'Some days grow roots before they grow leaves.',
  'Your pace is allowed to be a human pace.',
  'Practice turns a brave first try into familiar ground.',
  'Questions are doors; keep one open.',
  'Creativity often arrives after you make space for it.',
  'One thoughtful choice can change the shape of a day.',
  'Keep what matters close; let the rest be lighter.',
  'Slow work can still be beautiful work.',
  'An imperfect beginning is a place to begin.',
  'Let each small return count as a fresh start.',
  'Focus grows where you give it gentle attention.',
  'Good ideas need both play and patience.',
  'You can learn something from the way you begin again.',
  'Notice how far a little courage has carried you.',
  'Clarity sometimes comes after one kind step.',
  'Even a quiet day can hold a meaningful moment.',
  'Build a life that leaves room for the unexpected.',
  'Let curiosity be more useful than comparison.',
  'Every finished page makes room for another question.',
  'Choose progress that you can return to tomorrow.',
  'Not all growth asks to be seen.',
  'Make your next move small enough to start now.',
  'Take the lesson; leave the harshness behind.',
  'Your attention is a garden; tend it gently.',
  'Some answers need time and a little breathing room.',
  'Create something before you decide whether it is good.',
  'Life gets wider when you stay open to change.',
  'You are allowed to grow beyond an old version of you.',
];

const millisecondsPerDay = 86_400_000;

export function getDailyQuoteIndex(date = new Date()) {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
      millisecondsPerDay,
  );
  return dayNumber % DAILY_QUOTES.length;
}
