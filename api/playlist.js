export default async function handler(req, res) {
  const urls = [
    process.env.URL_GITHUB,
    process.env.URL_CL,
    process.env.URL_COLECCION,
    process.env.URL_PELIS,
    process.env.URL_COLIST,
    process.env.URL_PEVARIOS
  ].filter(Boolean);

  try {
    const listas = await Promise.all(
      urls.map(async (url) => {
        const respuesta = await fetch(url);
        if (!respuesta.ok) return '';
        let texto = await respuesta.text();
        return texto.replace(/^#EXTM3U.*\r?\n?/i, '').trim();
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
