export const parseLog = (text) => {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Pusta treść — wybierz plik albo wklej JSON.");
  }
  try {
    return JSON.parse(trimmed);
  } catch (error) {
    throw new Error(`Nieprawidłowy JSON: ${error.message}`, { cause: error });
  }
};

export const postLog = async (payload) => {
  const response = await fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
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
