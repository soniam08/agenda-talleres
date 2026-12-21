import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
for (const name of ['index.html', 'styles.css']) await copyFile(`src/${name}`, `dist/${name}`);
await copyFile('node_modules/bootstrap/dist/css/bootstrap.min.css', 'dist/bootstrap.min.css');
await copyFile('node_modules/bootstrap/dist/js/bootstrap.bundle.min.js', 'dist/bootstrap.bundle.min.js');
