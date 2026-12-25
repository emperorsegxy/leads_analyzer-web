import { describe, expect, it } from 'vitest'
import { addressConcern } from '../shared/address'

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
