// Test setup: import jest-dom matchers and polyfill browser APIs for jsdom
import '@testing-library/jest-dom'
import { JSDOM } from 'jsdom'

// jsdom doesn't have Web Crypto API, so we polyfill it
const dom = new JSDOM('<!DOCTYPE html>')
const crypto = dom.window.crypto
const subtle = crypto.subtle

if (!(globalThis as any).crypto) {
  ;(globalThis as any).crypto = {
    ...crypto,
    getRandomValues: crypto.getRandomValues.bind(crypto),
    subtle,
  } as Crypto
}
