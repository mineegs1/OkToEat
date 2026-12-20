import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const htmlPath = path.join(process.cwd(), 'dist', 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('dist/index.html non trovato. Esegui prima expo export --platform web.');
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');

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
  <meta name="theme-color" content="#3B5BDB" />
  <style>
    html, body {
      background-color: #3B5BDB;
      overscroll-behavior: none;
    }
  </style>
  <script>
    (function () {
      try {
        var pref = window.localStorage.getItem('@oktoeat/theme_preference') || 'light';
        var isDark = pref === 'dark' || (pref === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        var splashBg = isDark ? '#0D111A' : '#3B5BDB';
        document.documentElement.style.backgroundColor = splashBg;
        document.documentElement.style.colorScheme = 'dark';
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', splashBg);
      } catch (e) {}
    })();
  </script>
`;

if (!html.includes('apple-touch-icon')) {
  html = html.replace('</head>', `${pwaTags}</head>`);
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('PWA & iOS meta tags applicati a dist/index.html');
