import type { H3Event } from 'h3'

interface ErrorResponse { rt_code: number, rt_msg: string, data: null }

export abstract class ExceptionFilter<E extends Error> {
  protected abstract readonly exception: abstract new (...args: never[]) => E

  handle(error: unknown, event: H3Event) {
    if (!(error instanceof this.exception))
      return undefined

    return this.catch(error, event)
  }

  protected abstract catch(error: E, event: H3Event,): ErrorResponse | Promise<ErrorResponse>
}
