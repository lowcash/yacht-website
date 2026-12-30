import { expect, test } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'

// iPhones decode H.264 up to the High profile only: a 4:4:4 film stays a still picture there
test('every film can be played on a phone', () => {
  for (const name of readdirSync('public/video').filter((f) => f.endsWith('.mp4'))) {
    const file = readFileSync(`public/video/${name}`)
    expect([66, 77, 100], name).toContain(file[file.indexOf('avcC') + 5])
  }
})
