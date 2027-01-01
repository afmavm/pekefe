/**
 * robots.js — PEKEFE İspir Yöresel Ürünler Platformu (pekefe.com)
 * Next.js App Router tarafından otomatik olarak /robots.txt endpoint'ine dönüştürülür.
 */

export default function robots() {
  const disallowedPrivateRoutes = [
    '/hesap',
    '/hesap/',
    '/hesabim',
    '/hesabim/',
    '/sepet',
    '/sepet/',
    '/giris',
    '/login',
    '/kayit',
    '/reset-password',
    '/admin',
    '/admin/',
    '/api/',
    '/kategoriler?*',
    '/*?q=*',
  ];

  const publicAllowRoutes = [
    '/',
    '/llms.txt',
    '/sitemap.xml',
    '/google-merchant.xml',
    '/api/feeds/google-merchant',
    '/rekolte-kulubu',
    '/mensei-dogrulama',
    '/akademi',
    '/tadim-odasi',
    '/kategoriler',
    '/pekmez-cesitleri',
    '/pestil-cesitleri',
    '/kome-cesitleri',
    '/yoresel-urunler',
    '/hediyelik-lezzetler',
    '/hikayemiz',
    '/tesisimiz',
    '/galeri',
    '/blog',
    '/blog/',
    '/sss',
    '/iletisim',
    '/kampanyalar',
    '/teslimat',
    '/gizlilik',
    '/sozlesme',
    '/urun/',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: publicAllowRoutes,
        disallow: disallowedPrivateRoutes,
      },
      {
        userAgent: [
          'Bingbot',
          'BingPreview',
          'OAI-SearchBot',
          'GPTBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-SearchBot',
          'Claude-User',
          'PerplexityBot',
          'Perplexity-User',
          'meta-webindexer',
          'meta-externalfetcher',
          'Google-Extended',
        ],
        allow: publicAllowRoutes,
        disallow: disallowedPrivateRoutes,
      },
      {
        userAgent: ['AhrefsBot', 'SemrushBot', 'DotBot', 'MJ12bot', 'BLEXBot'],
        disallow: '/',
      },
    ],
    sitemap: 'https://www.pekefe.com/sitemap.xml',
    host: 'https://www.pekefe.com',
  };
}
