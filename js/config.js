/**
 * Shivara GarmentFlow — frontend config
 * 1) Apps Script ko Web App deploy karke uska /exec URL neeche API_URL mein daalo (EK backend, saari dukaanein).
 * 2) Ye folder GitHub Pages par daal do. Bas.
 * Har client ka link: https://<pages-link>/?shop=<code>   (Console ▸ + New client se banta hai)
 * DEMO mode: API_URL khaali ho (ya link mein ?demo=1) to asli backend code browser ke andar chalta hai — data sirf isi browser mein.
 */
window.APP_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbyRcYg1r0XSuW2GFdUxebvjn3PUzvovuDncr_yCnVCWRqn6NVpjg_Mt-GqqADm3tQtD/exec',
  APP_VERSION: '1.2.0',
  PRODUCT_NAME: 'Shivara GarmentFlow',
  PRODUCT_TAGLINE: 'Har Adda Ka Hisaab, Har Piece Par Control',
  PRODUCT_LOGO: 'icons/product.png',
  PRODUCT_THEME: { primary: '#D4A017', dark: '#14213D', accent: '#1B9AAA', mode: 'light' },
  SHOP_MANIFESTS: [],   // shop codes that have their own file in manifests/ (build/make-shop-manifest.js adds them here)
  DEMO_LOGINS: [['Owner', 'owner', 'owner123'], ['Munim', 'munim', 'munim123'], ['Karigar (Salim)', '9000000001', '1234'], ['Super Admin', 'admin', 'admin@123']]
};
