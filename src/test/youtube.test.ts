import { describe, expect, it } from 'vitest';
import { youtubeId } from '@/lib/youtube';

describe('youtubeId', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://www.youtube.com/live/dQw4w9WgXcQ',
    'https://youtube.com/shorts/dQw4w9WgXcQ',
    ' https://www.youtube.com/embed/dQw4w9WgXcQ ',
  ])('acepta %s', (link) => expect(youtubeId(link)).toBe('dQw4w9WgXcQ'));

  it.each([
    '',
    'hola',
    'javascript:alert(1)',
    'https://vimeo.com/123456',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/@canal',
    'https://www.youtube.com/watch?v=corto',
  ])('rechaza %s', (link) => expect(youtubeId(link)).toBeNull());
});
