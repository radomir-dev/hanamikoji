export class SessionClosedError extends Error {
  constructor() {
    super("game session was closed");
    this.name = "SessionClosedError";
  }
}
