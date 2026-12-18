import type { H3Event } from 'h3'
import { ExceptionFilter } from '#server/utils/exception-filter.util'

export class InvalidRequestError extends Error {}

export class InvalidRequestFilter extends ExceptionFilter<InvalidRequestError> {
  protected readonly exception = InvalidRequestError

  protected catch(error: InvalidRequestError, event: H3Event) {
    setResponseStatus(event, 200)

    return { rt_code: 4001, rt_msg: error.message, data: null }
  }
}
