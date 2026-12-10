import { useStorage } from 'nitropack/runtime'
import BusinessErrorDriver from '#server/utils/business-error-driver'

export class AddressTemplateService {
  constructor(
    private readonly TemplatesStorage = useStorage<{ fields: Record<string, unknown>[] }>(
      'assets:server/templates'
    ),
    private readonly CountriesStorage = useStorage<Record<string, string>>(
      'assets:server/countries'
    )
  ) {}

  async getCountryId(countryCode: string): Promise<string | undefined> {
    const countries = await this.CountriesStorage.getItem('countries.json')

    if (!countries)
      BusinessErrorDriver.trigger(AddressTemplateUnavailableError.eventName, undefined)

    const countriesKeys = Object.keys(countries)
    const result = countriesKeys.find((key) => key.toLowerCase() === countryCode.toLowerCase())

    return result
  }

  #cartesianTemplate(
    _a: { fields: Record<string, unknown>[] },
    _b: { fields: Record<string, unknown>[] }
  ) {
    const { fields: a } = _a
    const { fields: b } = _b

    const result = a.map((fieldA) => {
      const fieldB = b.find((fieldB) => fieldB.key === fieldA.key)
      return fieldB ? { ...fieldA, ...fieldB } : fieldA
    })

    return { fields: result }
  }

  async getTemplate(countryId: string | undefined) {
    const _default = (await this.TemplatesStorage.getItem('default.json')) || { fields: [] }

    const result = countryId
      ? this.#cartesianTemplate(
          (await this.TemplatesStorage.getItem(`${countryId}.json`)) || { fields: [] },
          _default
        )
      : _default

    consola.info(result)

    return result
  }
}
