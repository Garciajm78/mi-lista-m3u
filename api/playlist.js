export default async function handler(req, res) {
  const fuentes = [
    { url: process.env.URL_GITHUB, grupo: null, nombre: null },
    { url: process.env.URL_CL, grupo: null, nombre: null },
    { url: process.env.URL_COLECCION, grupo: null, nombre: null },
    { url: process.env.URL_EXTRA_1, grupo: 'Extras', nombre: 'Canal Extra 1' },
    { url: process.env.URL_EXTRA_2, grupo: 'Extras', nombre: 'Canal Extra 2' }
  ].filter(f => f.url);

  try {
    const listas = await Promise.all(
      fuentes.map(async ({ url, grupo, nombre }) => {
        if (/\.m3u8(\?|$)/i.test(url)) {
          return `#EXTINF:-1 group-title="${grupo || 'Extras'}",${nombre || 'Canal Extra'}\n${url}`;
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);
        try {
          const respuesta = await fetch(url, {
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          clearTimeout(timeout);
          if (!respuesta.ok) return '';
          let texto = await respuesta.text();
          texto = texto.replace(/^#EXTM3U.*\r?\n?/i, '').trim();

          if (grupo) {
            texto = texto
              .split(/\r?\n/)
              .map(linea => {
                if (!linea.startsWith('#EXTINF')) return linea;
                if (/group-title="[^"]*"/i.test(linea)) {
                  return linea.replace(/group-title="[^"]*"/i, `group-title="${grupo}"`);
                }
                return linea.replace(',', ` group-title="${grupo}",`);
              })
              .join('\n');
          }
          return texto;
        } catch {
          clearTimeout(timeout);
          return '';
        }
      })
    );

    const listaFinal = '#EXTM3U\n' + listas.filter(Boolean).join('\n');

    res.setHeader('Content-Type', 'audio/x-mpegurl; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
    res.status(200).send(listaFinal);
  } catch (error) {
    res.status(500).send('#EXTM3U\n# Error al unir las listas');
  }
}
