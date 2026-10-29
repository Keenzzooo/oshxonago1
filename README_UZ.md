# Oshxonago v2 — sayt + Cloudflare Workers + D1

Telegram bot yo‘q. Sayt: 10 ta o‘zbek milliy taomi va 3 ichimlik, savat, buyurtma, admin paneli, D1 ombor qoldig‘i.

## 1. D1 bazasi
Cloudflare Dashboard → Storage & databases → D1 → Create database. Nomi `oshxonago-db` bo‘lishi mumkin. Bazaning ID raqamini nusxalang.

`wrangler.jsonc` faylida `PASTE_YOUR_D1_DATABASE_ID_HERE` o‘rniga haqiqiy ID ni yozing.

## 2. Migratsiyani bajarish
Terminalda loyiha papkasida:
```bash
npm install
npx wrangler login
npx wrangler d1 execute oshxonago-db --remote --file=migrations/0001_init.sql
```
Agar D1 bazasiga boshqa nom bergan bo‘lsangiz, `wrangler.jsonc` dagi `database_name` va buyruqdagi nomni moslang. Migratsiyani bir bazada faqat bir marta bajaring; seed INSERT lar qayta bajarilsa, mahsulotlar takrorlanadi.

## 3. Admin parolini sozlash
Cloudflare Dashboard → Workers & Pages → oshxonago → Settings → Variables and Secrets → Add → Secret.
Name: `ADMIN_PASSWORD`
Value: kuchli, alohida parol.
Deploy/redeploy qiling. Parolni kodga yoki GitHub'ga yozmang.

## 4. Deploy
Repo root ichida `wrangler.jsonc`, `package.json`, `src/`, `public/`, `migrations/` bo‘lishi kerak.
Cloudflare Workers → Create → Import repository → repo tanlash. Build command kerak emas; deploy command `npx wrangler deploy`.
`database_id` va `ADMIN_PASSWORD` ni sozlang.

## Funksiyalar
- Mijoz: menyu, savat, buyurtma yuborish. Boshlang‘ich qoldiqlar 0; mavjud mahsulot sonini admin o‘zi kiritadi.
- Admin: buyurtmalarni ko‘rish, holatini Yangi/Tayyorlanmoqda/Tayyor/Bekor qilindi qilish.
- Ombor va narxlar: har bir mahsulot uchun bugun tayyorlangan miqdorni kiritish; bu miqdor mavjud qoldiqqa qo‘shiladi. Narxni alohida yangilash mumkin.
- D1: mahsulotlar, buyurtmalar, buyurtma tarkibi saqlanadi; buyurtma berilganda qoldiq kamayadi.

## Cheklovlar / muhim
- `Tayyor` holati hozir serverdagi buyurtmani yangilaydi, ammo mijozning telefoni sayt yopiq bo‘lsa avtomatik push bildirishnoma olmaydi. Push/email/SMS uchun alohida xizmat va ruxsat/sozlash kerak.
- Admin login tokeni brauzer xotirasida saqlanadi; brauzer yangilanganda qayta login talab qilinishi mumkin.
- Buyurtma holatini Bekor qilish omborni avtomatik qaytarmaydi; bekor qilishni faqat xodim qo‘lda tekshirib bajarsin. Ishlatishdan oldin sinov buyurtmalari bilan tekshiring.
- Boshlang‘ich narxlar va qoldiqlar namuna. Admin panelida haqiqiy narx/qoldiqni kiriting.
- Rasmlar internetdagi Unsplash rasmlaridan olinadi; internet bo‘lmasa fallback placeholder ko‘rinadi.


## Kunlik tayyorlangan miqdor
Admin panel → Ombor va narxlar. Har taom qatoridagi `Tayyorlandi` maydoniga bugun tayyorlangan sonni kiriting va Saqlash bosing. Bu son qoldiqqa qo‘shiladi, oldingi qoldiq o‘chirib yuborilmaydi. Mahsulotlar boshlanishida 0 qoldiq bilan yaratiladi.


## Mijoz buyurtmasini ko‘rishi
Buyurtma berilgach, mijoz buyurtma raqami, jami summa, tarkib va statusni ko‘radi. Sahifa ochiq turganida status har 10 soniyada tekshiriladi. Sayt yopiq bo‘lsa push bildirishnoma yuborilmaydi; mijoz buyurtma raqamini saqlab qo‘yishi kerak.
