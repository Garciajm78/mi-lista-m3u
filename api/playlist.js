export default async function handler(req, res) {
  const fuentes = [
    { url: process.env.URL_GITHUB, grupo: null },
    { url: process.env.URL_CL, grupo: null },
    { url: process.env.URL_COLECCION, grupo: null },
    { url: process.env.URL_EXTRA_1, grupo: 'Extra 1' },
    { url: process.env.URL_EXTRA_2, grupo: 'Extra 2' }
  ].filter(f => f.url);

  try {
    const listas = await Promise.all(
      fuentes.map(async ({ url, grupo }) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
          const respuesta = await fetch(url, {
            signal: controller.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              'Accept': '*/*'
            }
          });
          clearTimeout(timeout);
          if (!respuesta.ok) return '';
          let texto = await respuesta.text();
          texto = texto.replace(/^#EXTM3U.*\r?\n?/i, '').trim();

          if (grupo) {
            texto = texto
              .split(/\r?\n/)
              .map(linea => {
                let l = linea.trim();
                if (!l.startsWith('#EXTINF')) return l;
                const ultimoExtinf = l.lastIndexOf('#EXTINF');
                if (ultimoExtinf > 0) l = l.slice(ultimoExtinf);
                if (/group-title="[^"]*"/i.test(l)) {
                  return l.replace(/group-title="[^"]*"/i, `group-title="${grupo}"`);
                }
                return l.replace(',', ` group-title="${grupo}",`);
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
