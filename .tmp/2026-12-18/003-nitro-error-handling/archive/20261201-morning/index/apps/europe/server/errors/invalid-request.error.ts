// server/errors/invalid-request.ts
import type { H3Event } from 'h3'

export class InvalidRequestError extends Error {}

export class InvalidRequestFilter extends ExceptionFilter<InvalidRequestError> {
  protected readonly exception = InvalidRequestError

  protected catch(error: InvalidRequestError, event: H3Event) {
    setResponseStatus(event, 200)

    return { rt_code: 4001, rt_msg: error.message, data: null }
  }
}
