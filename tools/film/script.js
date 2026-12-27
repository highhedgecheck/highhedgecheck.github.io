// The words of the video guide. "say" is for the voice, "show" is for the captions (only where they differ).
// Every fact comes from the sources listed on how-it-works.html and rules.html.
// "gap" is the pause after a line, in seconds. "join" keeps a line in the same caption as the one before.
module.exports = [
  { id: 'light', say: 'A garden needs light.', gap: 0.7 },
  { id: 'grow', say: 'But hedges grow.', gap: 0.5 },
  { id: 'grow2', say: 'And grow.', gap: 0.6, join: true },
  { id: 'grow3', say: 'And one day, the sun is gone.', gap: 1, join: true },
  { id: 'argue', say: 'So, how tall is too tall? It\'s easy to argue about that.', gap: 0.35 },
  { id: 'measure', say: 'It\'s better to measure.', gap: 0.8 },
  { id: 'law', say: 'A law from two thousand and three lets people in England and Wales ask their council for help with a high hedge.', show: 'A law from 2003 lets people in England and Wales ask their council for help with a high hedge.', gap: 0.35 },
  { id: 'nations', say: 'Northern Ireland and Scotland followed, with laws of their own.', gap: 0.7 },
  { id: 'guide', say: 'But how do you measure lost light? The Building Research Establishment wrote a method for the government. It was published in two thousand and four.', show: 'But how do you measure lost light? The Building Research Establishment wrote a method for the government. It was published in 2004.', gap: 1 },
  { id: 'length', say: 'It starts with the garden. How long is it, measured away from the hedge?', gap: 0.35 },
  { id: 'facing', say: 'Then, which way do you look when you face the hedge?', gap: 1.2 },
  { id: 'south', say: 'That matters, because in the UK the sun shines mostly from the south. A hedge to the south takes away more light, so its figure is smaller.', gap: 1.4 },
  { id: 'sum', say: 'Let\'s try one. Twelve metres of garden, looking west. Twelve, times nought point three five, is four point two metres.', show: 'Let\'s try one. 12 metres of garden, looking west. 12 × 0.35 = 4.2 metres.', gap: 0.35 },
  { id: 'line', say: 'That\'s the line. Above it, a hedge is likely to block too much light.', gap: 0.35 },
  { id: 'tall', say: 'This one is six metres.', show: 'This one is 6 metres.', gap: 0.45 },
  { id: 'tall2', say: 'Too tall.', gap: 1.1, join: true },
  { id: 'tool', say: 'High Hedge Check does the sums for you. Five questions, and one answer.', gap: 1.9 },
  { id: 'checks', say: 'We tested it against sixty examples. Twenty-three of them are official. All sixty match.', show: 'We tested it against 60 examples. 23 of them are official. All 60 match.', gap: 1.1 },
  { id: 'council', say: 'It\'s a guide, not legal advice, and your council makes the decision.', gap: 0.4 },
  { id: 'chat', say: 'So start with a quick check. And then, a friendly chat.', gap: 7 }
];
