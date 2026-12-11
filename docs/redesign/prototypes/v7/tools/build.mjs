// Concatenates src/ into one self-contained index.html.
import fs from 'fs'; import path from 'path'; import url from 'url';
const dir = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const r = f => fs.readFileSync(path.join(dir, 'src', f), 'utf8');
const out = r('shell.html').replace('/*STYLE*/', () => r('style.css')).replace('<!--BODY-->', () => r('body.html')).replace('/*APP*/', () => r('app.js'));
fs.writeFileSync(path.join(dir, 'index.html'), out);
console.log('index.html', out.length, 'bytes');
