// Bundle local modules with a browser-native import map for file:// demonstrations.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const text = (path) => readFileSync(path, 'utf8')
const uri = (mime, bytes) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64')
const photos = {}
for (const file of readdirSync('assets').filter((f) => f.endsWith('.webp'))) {
  photos[file.slice(0, -5)] = uri('image/webp', readFileSync('assets/' + file))
}
const mark = uri('image/svg+xml', readFileSync('assets/mark.svg'))
const imports = {}
for (const file of readdirSync('js').filter((f) => f.endsWith('.js'))) {
  const code =
    file === 'assets.js'
      ? `const files=${JSON.stringify(photos)}; export const picture = id => files[id]; export const mark = "${mark}"`
      : text('js/' + file).replace(/from (['"])\.\//g, 'from $1forma/')
  imports['forma/' + file] = uri('text/javascript;charset=utf-8', code)
}
const licenses = ['assets/fonts/Onest-OFL.txt', 'assets/Lucide-LICENSE.txt'].map(text).join('\n')
const html = text('index.html')
  .replace('assets/mark.svg', mark)
  .replace(/<link rel="preload"[^>]+>/g, '')
  .replace(/<link rel="stylesheet" href="(.*?)"\s*\/?>/g, (_, path) => '<style>' + text(path) + '</style>')
  .replace(/\.\.\/assets\/fonts\/[\w-]+\.woff2/g, (path) => uri('font/woff2', readFileSync(path.slice(3))))
  .replace(
    '<script type="module" src="js/app.js"></script>',
    () => `<!-- ${licenses} -->
  <script type="importmap">${JSON.stringify({ imports })}</script>
  <script type="module">import 'forma/app.js'</script>`,
  )
writeFileSync(process.argv[2] || 'forma.html', html)
