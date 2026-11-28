import { describe, expect, it } from 'vitest';
import { htmlToText } from '../shared/utils/htmlText';

describe('htmlToText', () => {
  it('strips tags, decodes basic entities and collapses whitespace', () => {
    expect(htmlToText('<p>A <b>bold</b> &amp; <a href="/x">link</a></p><p>Two&nbsp;&lt;3&gt;</p>')).toBe('A bold & link Two <3>');
    expect(htmlToText('<p>de <b>instapper</b>: ok</p>')).toBe('de instapper: ok');
  });

  it('returns an empty string for nothing', () => {
    expect(htmlToText(undefined)).toBe('');
    expect(htmlToText('')).toBe('');
  });
});
