import { expect, test } from 'vitest';
import { toList, toUrlList } from './lists';

test('a list is trimmed, without empties or repeats', () => {
  expect(toList('wifi, Parking ,, WiFi')).toEqual(['wifi', 'Parking']);
});

test('an image address that contains commas stays in one piece', () => {
  const cropped = 'https://res.example.com/w_400,h_300,c_fill/flat.jpg';
  expect(toUrlList(cropped)).toEqual([cropped]);
  expect(toUrlList(`${cropped}, https://example.com/b.jpg`)).toEqual([
    cropped,
    'https://example.com/b.jpg',
  ]);
});

test('image addresses can be separated by commas, spaces or new lines', () => {
  const [a, b] = ['https://example.com/a.jpg', 'https://example.com/b.jpg'];
  for (const text of [`${a},${b}`, `${a}, ${b}`, `${a} ${b}`, `${a}\n${b}`, ` ${a}, ${b},`]) {
    expect(toUrlList(text)).toEqual([a, b]);
  }
});

test('image addresses that differ only in capitals are both kept', () => {
  const text = 'https://example.com/A.jpg, https://example.com/a.jpg';
  expect(toUrlList(text)).toHaveLength(2);
});
