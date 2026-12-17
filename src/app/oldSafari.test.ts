import { describe, expect, test } from 'vitest';
import { isOldSafari } from './oldSafari';

const iphone = (os: string, rest = 'Version/16.6 Mobile/15E148 Safari/604.1') =>
  `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${rest}`;
const mac = (rest: string) => `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${rest}`;

describe('isOldSafari', () => {
  test.each([
    ['an iPhone 6s on iOS 15', iphone('15_8')],
    ['an iPhone 8 on iOS 16', iphone('16_7_10')],
    ['iOS 17', iphone('17_6_1')],
    ['a home-screen app, which leaves out Version/', iphone('16_7', 'Mobile/15E148')],
    ['Chrome on an old iPhone', iphone('16_7', 'CriOS/120.0 Mobile/15E148 Safari/604.1')],
    ['an old iPad', 'Mozilla/5.0 (iPad; CPU OS 12_5_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1.2 Mobile/15E148 Safari/604.1'],
    ['an old iPad calling itself a Mac', mac('AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15')],
  ])('%s is old', (_name, userAgent) => {
    expect(isOldSafari(userAgent)).toBe(true);
  });

  test.each([
    ['iOS 18', iphone('18_6')],
    ['iOS 26', iphone('26_1')],
    ['a new Mac Safari', mac('AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15')],
    ['Chrome on a Mac', mac('AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')],
    ['Chrome on Android', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'],
    ['nothing at all', ''],
  ])('%s is not', (_name, userAgent) => {
    expect(isOldSafari(userAgent)).toBe(false);
  });
});
