import { describe, expect, it } from 'vitest'
import { addressConcern, someoneElse } from '../shared/address'
import { longDate } from '../app/utils/labels'

describe('a contact email that may not reach them', () => {
  const site = 'https://harbourclinics.example/'
  it.each([
    ['priya@harbourclinics.example', site], ['priya@harbourclinics.example', 'www.harbourclinics.example'],
    ['priya@mail.harbourclinics.example', site], ['PRIYA@HarbourClinics.example', site],
    ['priya@harbourclinics.example', 'shop.harbourclinics.example/about'],
    // Still being typed.
    ['priya@', site], ['priya@harb', site], ['priya@harbourclinics.example', ''], ['', site],
  ])('says nothing about %s at %s', (email, website) => expect(addressConcern(email, website)).toBeNull())
  it.each([
    ['harborclinics.example', 'spelling'], ['harbourgroup.example', 'right address'], ['gmail.com', 'personal'],
  ])('questions %s', (domain, says) => expect(addressConcern(`priya@${domain}`, site)).toContain(says))
})

// The API has the same list in tests/test_address.py.
describe('whose name is on an address', () => {
  it.each([
    ['priya', 'Priya Shah'], ['priya.shah', 'Priya Shah'], ['pshah', 'Priya Shah'], ['shahp', 'Priya Shah'],
    ['ps', 'Priya Shah'], ['priya.k.shah', 'Priya Shah'], ['priya.kumari.shah', 'Priya Shah'],
    ['priyas2', 'Dr Priya Shah'], ['priya.harbour', 'Priya Shah'], ['kola.balogun', 'Kola Ashiru-Balogun'],
    ['kashiru', 'Kola Ashiru-Balogun'], ['alex', 'Alexander Obi'], ['liz', 'Elizabeth Obi'],
    ['mohamed', 'Mohammed Sani'], ['zoe', 'Zoë Ade'], ['info', 'Priya Shah'], ['sales.lagos', 'Priya Shah'],
    ['md', 'Priya Shah'], ['2024', 'Priya Shah'], ['priya', '李娜'],
  ])('%s fits %s', (box, contact) => expect(someoneElse(`${box}@harbour.example`, contact, 'Harbour Clinics')).toBe(false))
  it.each([
    ['kolaajayi', 'Kola Ashiru-Balogun'], ['priya.shah', 'Ama Mensah'], ['ama.owusu', 'Ama Mensah'],
    ['tunde', 'Priya Shah'], ['tunde.bello', 'Priya Shah'],
  ])('%s is not %s', (box, contact) => expect(someoneElse(`${box}@harbour.example`, contact, 'Harbour Clinics')).toBe(true))
  it('waits until the address is finished, and says the domain first', () => {
    expect(addressConcern('tunde@harb', 'harbour.example', 'Priya Shah')).toBeNull()
    expect(addressConcern('tunde@harbour.example', 'harbour.example', ' ')).toBeNull()
    expect(addressConcern('tunde@harbour.example', 'harbour.example', 'Priya Shah')).toContain('Priya Shah’s address')
    expect(addressConcern('tunde@gmail.com', 'harbour.example', 'Priya Shah')).toContain('personal')
  })
})

it('shows a month when that is all there is', () => {
  expect([longDate('2026-12'), longDate('2026-12-08')]).toEqual(['December 2026', '8 December 2026'])
})
