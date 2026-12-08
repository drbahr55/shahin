/* SHAHIN Store — تحويل مانيفست صفحة العميل لمانيفست المتجر فقط (الشريط بقى في installchip) */
const isShopOnly = new URLSearchParams(location.search).get('shop') === '1' || /shop\.html$/i.test(location.pathname);
if (isShopOnly) {
  try {
    const l = document.querySelector('link[rel="manifest"]');
    if (l) l.setAttribute('href', 'manifest-shop.webmanifest');
  } catch (e) {}
}
