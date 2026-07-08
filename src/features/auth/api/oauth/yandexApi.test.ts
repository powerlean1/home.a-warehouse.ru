import { describe, expect, it } from 'vitest'
import { buildYandexAvatarUrl, parseYandexCallbackSearch } from './yandexApi'

describe('yandexApi', () => {
  it('parses callback code and state', () => {
    expect(parseYandexCallbackSearch('?code=abc&state=xyz')).toEqual({
      code: 'abc',
      state: 'xyz',
    })
  })

  it('throws on oauth error', () => {
    expect(() => parseYandexCallbackSearch('?error=access_denied&error_description=Denied')).toThrow('Denied')
  })

  it('builds avatar url when avatar exists', () => {
    expect(
      buildYandexAvatarUrl({
        default_avatar_id: '131652443',
        is_avatar_empty: false,
      }),
    ).toBe('https://avatars.yandex.net/get-yapic/131652443/islands-200')
  })

  it('returns undefined for empty avatar', () => {
    expect(
      buildYandexAvatarUrl({
        default_avatar_id: '131652443',
        is_avatar_empty: true,
      }),
    ).toBeUndefined()
  })
})
