const ID = /^[A-Za-z0-9_-]{11}$/;

/** Devuelve el identificador del vídeo, o null si el enlace no es un vídeo de YouTube. */
export const youtubeId = (link: string): string | null => {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.replace(/^(www|m)\./, '');
  const [first, second] = url.pathname.split('/').filter(Boolean);
  let id: string | null | undefined = null;

  if (host === 'youtu.be') id = first;
  else if (host === 'youtube.com') {
    if (first === 'watch') id = url.searchParams.get('v');
    else if (['live', 'shorts', 'embed'].includes(first)) id = second;
  }

  return id && ID.test(id) ? id : null;
};

/** Enlace normalizado que se guarda en la base de datos. */
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
