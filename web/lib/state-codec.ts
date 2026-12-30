export class CodecError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CodecError";
  }
}

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
};

const fromBase64Url = (token: string): Uint8Array => {
  const padded = token.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (token.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.codePointAt(index) ?? 0;
    }
    return bytes;
  } catch (error) {
    throw new CodecError(`invalid state token: ${error instanceof Error ? error.message : String(error)}`);
  }
};

export const encodeToken = async (value: unknown): Promise<string> => {
  const text = JSON.stringify(value);
  const compressed = await new Response(
    new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))
  ).arrayBuffer();
  return toBase64Url(new Uint8Array(compressed));
};

export const decodeToken = async (token: string): Promise<unknown> => {
  if (token === "") {
    throw new CodecError("empty state token");
  }
  const bytes = fromBase64Url(token);
  try {
    const stream = new Blob([Uint8Array.from(bytes)]).stream().pipeThrough(new DecompressionStream("gzip"));
    const text = await new Response(stream).text();
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new CodecError(`invalid state token: ${error instanceof Error ? error.message : String(error)}`);
  }
};
