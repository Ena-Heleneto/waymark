import { readValidatedBody } from 'h3'
import { z } from 'zod'

/**
 * 查询地址模板，国家码未登记时使用默认模板。
 */
export default defineBusinessEventHandler(async (event, context) => {
  const { throwError } = context
  const _AddressTemplateService = new AddressTemplateService()

  const templateRequestSchema = z.object({
    countryCode: z.string().refine((value) => value.trim().length > 0),
  })
  const {
    data = { countryCode: '' },
    error,
    success,
  } = await readValidatedBody(event, templateRequestSchema.safeParse)
  if (!success) throwError(InvalidParamsError.eventName, undefined, { cause: error })

  const countryId = await _AddressTemplateService.getCountryId(data.countryCode)

  const template = await _AddressTemplateService.getTemplate(countryId)

  return { rt_code: 0, rt_msg: 'success', data: template }
})
