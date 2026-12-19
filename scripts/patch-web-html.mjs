import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const htmlPath = path.join(process.cwd(), 'dist', 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('dist/index.html non trovato. Esegui prima expo export --platform web.');
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');

// Abilita la gestione corretta dell'area attorno a notch / Dynamic Island
if (!html.includes('viewport-fit=cover')) {
  html = html.replace(
    /(<meta[^>]*name=["']viewport["'][^>]*content=["'][^"']*)["']/i,
    '$1, viewport-fit=cover"'
  );
}

const pwaTags = `
  <link rel="manifest" href="/manifest.json" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="OkToEat" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="theme-color" content="#F6F8FC" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#0D111A" media="(prefers-color-scheme: dark)" />
  <style>
    html, body {
      background-color: #F6F8FC;
      overscroll-behavior: none;
    }
    @media (prefers-color-scheme: dark) {
      html, body {
        background-color: #0D111A;
      }
    }
  </style>
`;

if (!html.includes('apple-touch-icon')) {
  html = html.replace('</head>', `${pwaTags}</head>`);
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('PWA & iOS meta tags applicati a dist/index.html');
