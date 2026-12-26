export const countCards = (cards) => {
  const counts = Array.from({ length: 7 }, () => 0);
  for (const card of cards) {
    counts[card] += 1;
  }
  return counts;
};
