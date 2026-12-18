# مُصوّر المواصفات الواقعي

مشروع جاهز للرفع على **GitHub Pages** للواجهة الأمامية، مع باكند وسيط (**Cloudflare Worker**) لإخفاء مفاتيح API وتوليد صور واقعية عبر مزوّد توليد الصور الخاص بك.

## محتويات المجلد

- `index.html`: الواجهة الأمامية العربية (ضعها في جذر المستودع على GitHub Pages).
- `backend/worker.js`: كود الباكند الوسيط (CORS + Rate Limit + Prompt Builder).
- `backend/wrangler.toml`: إعداد نشر Cloudflare Worker.

## 1) الرفع على GitHub Pages

1. ارفع محتويات هذا المجلد إلى مستودع GitHub جديد (تأكد أن `index.html` في الجذر).
2. ادخل على **Settings → Pages**.
3. اختر **Deploy from a branch** ثم الفرع `main` والمجلد `/ (root)` واضغط **Save**.

## 2) تشغيل الباكند (Cloudflare Worker)

1. عدّل `ALLOWED_ORIGINS` داخل `backend/worker.js` ليطابق رابط صفحتك:
   `https://YOUR_USERNAME.github.io`
2. من داخل مجلد `backend` نفّذ:
   ```bash
   npx wrangler secret put IMAGE_API_URL
   npx wrangler secret put IMAGE_API_KEY
   npx wrangler deploy
   ```
3. انسخ رابط الـ Worker الناتج وضعه في حقل **رابط الباكند** في الواجهة (`https://.../api/generate`).
