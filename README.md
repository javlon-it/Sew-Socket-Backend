# Yaqin — shaxsiy chat backendi

## Ishga tushirish

Node.js 20.19+ va MongoDB kerak. Backend papkasida `npm ci` bajaring. `.env.example` faylidan `.env` yarating va `JWT_SECRET` uchun `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` buyrug‘i bilan kalit yarating. `MONGO_URI` manzilidagi MongoDB ishlayotganida `npm run dev` backendni 8000-portda ishga tushiradi.

Brauzerdan to‘g‘ridan-to‘g‘ri keladigan so‘rovlar uchun `CLIENT_ORIGINS` qiymatiga frontend manzillarini vergul bilan ajratib yozish mumkin. Standart ro‘yxat lokal Vite va loyihaning Vercel manzillarini o‘z ichiga oladi.

MongoDB SRV so‘rovlariga maxsus DNS serverlari kerak bo‘lsa, ularning manzillarini `MONGO_DNS_SERVERS` orqali vergul bilan ajratib kiriting.

Hosting bazasida admin hisobi kerak bo‘lsa, `ADMIN_BOOTSTRAP_NAME` va scrypt formatidagi `ADMIN_BOOTSTRAP_PASSWORD_HASH` environment qiymatlarini sozlang. Server hisob yo‘qligida bir marta yaratadi. Parolni admin paneldan keyinchalik o‘zgartirish mumkin.

## Hisob va chat API

- `POST /register` — `{ "username": "ali", "password": "..." }`. Nom atrofi bo‘shliqlardan tozalanadi va 1–50 belgidan iborat bo‘lishi kerak. Parol 8–128 belgidan iborat bo‘lishi kerak. Muvaffaqiyatda `201` va `{ "userId", "username", "role", "token", "expiresAt" }` qaytadi. `expiresAt` Unix vaqtini millisekundda bildiradi. Yangi hisobning roli `user`. Band nom uchun `409`, yaroqsiz ma’lumot uchun `400` qaytadi.
- `POST /login` — `{ "username", "password" }`. Muvaffaqiyatda `200` va registratsiyadagi sessiya ma’lumotlari qaytadi. Eski hisob paroli ilk muvaffaqiyatli kirishda xeshlanadi.
- `POST /user/create` — faqat admin uchun. Registratsiyadagi nom va parol qoidalari amal qiladi. Muvaffaqiyatda `201` va `{ "message", "user": { "_id", "username" } }` qaytadi.
- `POST /user/change-password` — faqat admin uchun `{ "currentPassword", "newPassword" }`. Joriy parol tekshiriladi, yangi parol 8–128 belgi bo‘lishi kerak. Muvaffaqiyatda `200` va yangilangan sessiya qaytadi. Eski sessiyalar bekor qilinadi.
- `GET /user/all` — kirgan foydalanuvchi uchun `{ "_id", "username", "role" }` yozuvlari.
- `GET /messages/:receiverId` — sessiyadagi foydalanuvchi va ko‘rsatilgan foydalanuvchi o‘rtasidagi xabarlar.
- Socket.IO ulanishida `auth: { token }` beriladi. `message` hodisasi `{ "receiverId", "message" }` qabul qiladi. Jo‘natuvchi sessiyadan aniqlanadi va muvaffaqiyatli saqlangan xabar ikkala tomonga yuboriladi.

Himoyalangan HTTP so‘rovlarga `Authorization: Bearer <token>` sarlavhasini qo‘shing. Token 8 soat amal qiladi. Eski frontend sessiyasidan keyin qayta kirish kerak.

## Registratsiya sinovlari

Backendni sinov bazasi bilan ishga tushiring va `postman collection run postman/collections/registration --no-report-events` buyrug‘ini bajaring. Har safar kolleksiya sinov bazasida alohida vaqtinchalik hisob yaratadi.
