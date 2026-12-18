// server/utils/define-business-event-handler.ts
import type { H3Event } from 'h3'
// import { InvalidRequestFilter } from '../errors/invalid-request'

const filters = [new InvalidRequestFilter()]

export default function defineBusinessEventHandler<T>(handler: (event: H3Event) => T | Promise<T>) {
  return defineEventHandler(async (event) => {
    try {
      return await handler(event)
    }
    catch (error) {
      for (const filter of filters) {
        const response = await filter.handle(error, event)

        if (response !== undefined)
          return response
      }

      throw error
    }
  })
}
