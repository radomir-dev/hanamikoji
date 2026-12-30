export class PlayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlayError";
  }
}
