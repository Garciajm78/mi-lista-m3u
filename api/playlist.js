export default async function handler(req, res) {
  const fuentes = [
    { url: process.env.URL_GITHUB, grupo: null },
    { url: process.env.URL_CL, grupo: null },
    { url: process.env.URL_COLECCION, grupo: null },
    { url: process.env.URL_PELIS, grupo: 'Pelis' },
    { url: process.env.URL_COLIST, grupo: 'Co.list' },
    { url: process.env.URL_PEVARIOS, grupo: 'Pe.varios' }
  ].filter(f => f.url);

  try {
    const listas = await Promise.all(
      fuentes.map(async ({ url, grupo }) => {
        const respuesta = await fetch(url);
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
      })
    );

    const listaFinal = '#EXTM3U\n' + listas.filter(Boolean).join('\n');

    res.setHeader('Content-Type', 'audio/x-mpegurl; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.status(200).send(listaFinal);
  } catch (error) {
    res.status(500).send('#EXTM3U\n# Error al unir las listas');
  }
}
