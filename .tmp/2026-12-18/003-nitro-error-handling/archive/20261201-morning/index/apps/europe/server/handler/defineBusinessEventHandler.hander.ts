import type { H3Event } from 'h3'

export default function defineBusinessEventHandler<T>(
  handler: (event: H3Event, fail: (code: number, message: string) => never) => T | Promise<T>,
) {
  const businessErrorCode = Symbol('businessErrorCode')

  function fail(code: number, message: string): never {
    throw Object.assign(new Error(message), { name: 'BusinessError', [businessErrorCode]: code })
  }

  return defineEventHandler(async (event) => {
    try {
      return await handler(event, fail)
    }
    catch (error) {
      if (error instanceof Error && businessErrorCode in error && typeof error[businessErrorCode] === 'number') {
        setResponseStatus(event, 200)
        return { rt_code: error[businessErrorCode], rt_msg: error.message, data: null }
      }

      throw error
    }
  })
}
