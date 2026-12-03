export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }

  static badRequest(message = 'Некоректний запит', details?: unknown) {
    return new HttpError(400, message, details);
  }
  static unauthorized(message = 'Потрібна автентифікація') {
    return new HttpError(401, message);
  }
  static forbidden(message = 'Доступ заборонено') {
    return new HttpError(403, message);
  }
  static notFound(message = 'Ресурс не знайдено') {
    return new HttpError(404, message);
  }
  static conflict(message = 'Конфлікт даних') {
    return new HttpError(409, message);
  }
  static tooMany(message = 'Забагато запитів, спробуйте пізніше') {
    return new HttpError(429, message);
  }
  static serviceUnavailable(message = 'Сервіс тимчасово недоступний') {
    return new HttpError(503, message);
  }
}