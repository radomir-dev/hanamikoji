export const countCards = (cards) => {
  const counts = Array(7).fill(0);
  cards.forEach((card) => {
    counts[card] += 1;
  });
  return counts;
};
