import zlib from 'node:zlib';

export default async function handler(req, res) {
  const urls = [
    process.env.EPG_GITHUB,
    process.env.EPG_CL,
    process.env.EPG_COLECCION,
    process.env.EPG_PELIS,
    process.env.EPG_COLIST,
    process.env.EPG_PEVARIOS
  ].filter(Boolean);

  try {
    const epgs = await Promise.all(
      urls.map(async (url) => {
        const respuesta = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        if (!respuesta.ok) return '';
        const buffer = Buffer.from(await respuesta.arrayBuffer());
        let texto = '';
        if (buffer[0] === 0x1f && buffer[1] === 0x8b) {
          texto = zlib.gunzipSync(buffer).toString('utf-8');
        } else {
          texto = buffer.toString('utf-8');
        }
        return texto
          .replace(/<\?xml[\s\S]*?\?>/i, '')
          .replace(/<!DOCTYPE[\s\S]*?>/i, '')
          .replace(/<tv[^>]*>/i, '')
          .replace(/<\/tv>/i, '')
          .trim();
      })
    );

    const xmlFinal =
      '<?xml version="1.0" encoding="UTF-8"?>\n<tv>\n' +
      epgs.filter(Boolean).join('\n') +
      '\n</tv>';

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.status(200).send(xmlFinal);
  } catch (error) {
    res.status(500).send('<?xml version="1.0" encoding="UTF-8"?><tv></tv>');
  }
}
