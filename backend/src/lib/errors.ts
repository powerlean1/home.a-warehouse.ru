export class AppError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export function notFound(message = 'Not found'): AppError {
  return new AppError(message, 404)
}

export function forbidden(message = 'Forbidden'): AppError {
  return new AppError(message, 403)
}

export function unauthorized(message = 'Unauthorized'): AppError {
  return new AppError(message, 401)
}

export function badRequest(message: string): AppError {
  return new AppError(message, 400)
}
