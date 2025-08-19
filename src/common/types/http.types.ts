export class HttpError extends Error {
  data: Record<string, any>;
  constructor(
    message: string,
    public statusCode: number,
    data?: Record<string, any>
  ) {
    super(message);
    this.data = data || {};
  }
}
