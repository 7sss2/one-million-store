# One Million — магазин (этап 1)

Статический сайт: каталог из PDF «SALE 26/27», корзина, заказ уходит менеджеру в WhatsApp.

- `site/` — сайт целиком, можно выложить на любой хостинг (Netlify, GitHub Pages, Vercel) или открыть `site/index.html`.
- `site/js/config.js` — номер WhatsApp, адрес, часы, способы получения.
- `site/data/products.json|js` — товары (генерируются скриптом).
- `tools/extract.py` — пересборка каталога из нового PDF:

```bash
mkdir -p /tmp/om-raw && pdfimages -png -p "SALE.pdf" /tmp/om-raw/i
python3 tools/extract.py "SALE.pdf" /tmp/om-raw site
```

- Тесты корзины: `node --test tests/`
- Локальный просмотр: `python3 -m http.server 8417 --directory site`
