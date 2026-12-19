import { describe, expect, it, vi } from 'vitest'
import {
  bandingkanVersi,
  cekPembaruanApk,
  cocokTagRilis,
  pilihRilisTerbaru,
} from '../src/pembaruan'

describe('pembaruan APK klien (GitHub Releases)', () => {
  it('bandingkanVersi mengurutkan SemVer dan staging secara benar', () => {
    expect(bandingkanVersi('0.2.0', '0.1.9')).toBeGreaterThan(0)
    expect(bandingkanVersi('v1.0.0', '1.0.0')).toBe(0)
    expect(bandingkanVersi('0.1.0', '0.1.0-staging.5')).toBeGreaterThan(0)
    expect(
      bandingkanVersi('0.1.0-staging.12', '0.1.0-staging.4'),
    ).toBeGreaterThan(0)
    expect(bandingkanVersi('0.1.0', '0.1.1')).toBeLessThan(0)
  })

  it('cocokTagRilis membedakan aplikasi tv vs remote dan staging vs production', () => {
    expect(cocokTagRilis('release-tv-v0.2.0', 'tv', 'production')).toBe('0.2.0')
    expect(cocokTagRilis('release-android-tv-0.3.1', 'tv', 'production')).toBe(
      '0.3.1',
    )
    expect(cocokTagRilis('release-clients-v0.3.5', 'tv', 'production')).toBe(
      '0.3.5',
    )
    expect(
      cocokTagRilis('release-clients-v0.3.5', 'remote', 'production'),
    ).toBe('0.3.5')
    expect(cocokTagRilis('release-all-v0.4.0', 'tv', 'production')).toBe(
      '0.4.0',
    )
    expect(cocokTagRilis('release-all-v0.4.0', 'remote', 'production')).toBe(
      '0.4.0',
    )
    expect(
      cocokTagRilis('release-remote-v0.2.0', 'tv', 'production'),
    ).toBeNull()
    expect(cocokTagRilis('staging-tv-0.2.0-staging.7', 'tv', 'staging')).toBe(
      '0.2.0-staging.7',
    )
    expect(
      cocokTagRilis('staging-remote-0.2.0-staging.7', 'remote', 'staging'),
    ).toBe('0.2.0-staging.7')
  })

  it('pilihRilisTerbaru memilih aset .apk + .sha256 tertinggi dan mengabaikan draft/prerelease produksi', () => {
    const hasil = pilihRilisTerbaru(
      [
        {
          tag_name: 'release-tv-v0.4.0',
          draft: true,
          assets: [
            {
              name: 'simasjid-tv-v0.4.0.apk',
              browser_download_url: 'https://example.com/draft.apk',
            },
          ],
        },
        {
          tag_name: 'release-tv-v0.3.0',
          prerelease: true,
          assets: [
            {
              name: 'simasjid-tv-v0.3.0.apk',
              browser_download_url: 'https://example.com/pre.apk',
            },
          ],
        },
        {
          tag_name: 'release-tv-v0.2.0',
          draft: false,
          prerelease: false,
          assets: [
            {
              name: 'simasjid-tv-v0.2.0.apk',
              browser_download_url:
                'https://example.com/simasjid-tv-v0.2.0.apk',
            },
            {
              name: 'simasjid-tv-v0.2.0.apk.sha256',
              browser_download_url:
                'https://example.com/simasjid-tv-v0.2.0.apk.sha256',
            },
          ],
        },
      ],
      'tv',
      'production',
      '0.1.0',
      1_700_000_000_000,
    )

    expect(hasil.tersedia).toBe(true)
    expect(hasil.versiTerbaru).toBe('0.2.0')
    expect(hasil.urlApk).toBe('https://example.com/simasjid-tv-v0.2.0.apk')
    expect(hasil.urlSha256).toBe(
      'https://example.com/simasjid-tv-v0.2.0.apk.sha256',
    )
  })

  it('cekPembaruanApk memanggil GitHub Releases API dan melaporkan up-to-date', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify([
            {
              tag_name: 'release-remote-v0.1.0',
              draft: false,
              prerelease: false,
              assets: [
                {
                  name: 'simasjid-remote-v0.1.0.apk',
                  browser_download_url:
                    'https://example.com/simasjid-remote-v0.1.0.apk',
                },
              ],
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    )

    const hasil = await cekPembaruanApk({
      aplikasi: 'remote',
      lingkungan: 'production',
      versiSekarang: '0.1.0',
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(hasil.tersedia).toBe(false)
    expect(hasil.versiTerbaru).toBe('0.1.0')
  })
})
