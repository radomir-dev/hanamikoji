import { CARD_COUNTS } from "../components/cards.tsx";

export const parseHand = (value) => {
  const cards = [];
  for (const ch of value || "") {
    const card = Number(ch);
    if (!Number.isInteger(card) || card < 0 || card > 6 || cards.length >= 6) {
      continue;
    }
    if (cards.filter((c) => c === card).length >= CARD_COUNTS[card]) {
      continue;
    }
    cards.push(card);
  }
  return cards;
};

export const parseCards = (value) => {
  if (!value) {
    return [];
  }
  return value
    .split(",")
    .map(Number)
    .filter((card) => Number.isInteger(card) && card >= 0 && card <= 6);
};

export const api = async (path, { method = "GET", body } = {}) => {
  const hasBody = body !== undefined;
  const response = await fetch(path, {
    method,
    headers: hasBody ? { "Content-Type": "application/json" } : {},
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(`Nieprawidłowa odpowiedź serwera (${response.status})`, { cause: error });
  }
  if (!response.ok) {
    throw new Error(data.error || `Błąd serwera (${response.status})`);
  }
  return data;
};
