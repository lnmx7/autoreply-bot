# Auto Reply Bot — Keyword Triggers & Slash Management

> A Discord bot that replies automatically to the words you choose: add replies with /autoreply add and pick the match mode (word or phrase, whole message, or starts with), and use variables like {user} and {server}. It ignores Arabic diacritics and letter case, has a per-channel cooldown against spam, and replies never ping @everyone.

[🌐 Live page / صفحة المشروع](https://ahmadds.qzz.io/w/autoreply-bot) · [⬇️ Download / تحميل](https://ahmadds.qzz.io/files/autoreply_bot.zip)

**Version:** 1.0.0  
**Language:** JavaScript  
`Discord` `Bot` `JavaScript` `Node.js` `Auto Reply` `Slash Commands` `discord.js` `Dark Studio`

## 🚀 Setup
1. Download the project and extract it, then install Node.js (18 or newer) on your PC, or make sure it's on your hosting
2. Create a bot in the Discord Developer Portal and enable «Message Content Intent» under Bot (required to read messages)
3. Invite it to your server with the `bot` and `applications.commands` scopes plus View Channel, Send Messages and Read Message History
4. Set the token in `DISCORD_TOKEN`
5. Open a terminal in the project folder, then install the packages with the {{Install packages command}}
6. Start it with the {{Run command}}
7. Staff (Manage Server): `/autoreply add` with the trigger, the response and the match mode, `/autoreply list` to see replies and `/autoreply remove` to delete one
8. Replies are saved in replies.json, with a maximum of 50 replies per server

```bash
# Install packages command
npm install
# Run command
node index.js
```

## 🚀 طريقة التشغيل
1. نزّل المشروع وفك الضغط عنه، وثبّت Node.js (الإصدار 18 أو أحدث) على جهازك أو تأكد إنه مثبت على الاستضافة
2. أنشئ بوتًا من Discord Developer Portal، وفعّل «Message Content Intent» من قسم Bot (مطلوب لقراءة الرسائل)
3. ادعُ البوت للسيرفر بصلاحيتي `bot` و`applications.commands` مع صلاحيات View Channel وSend Messages وRead Message History
4. أضف التوكن إلى `DISCORD_TOKEN`
5. افتح الـ cmd داخل مجلد المشروع، ثم نزّل الحزم عن طريق {{أمر تثبيت الحزم}}
6. شغّل المشروع عن طريق {{أمر التشغيل}}
7. للإدارة (صلاحية Manage Server): `/autoreply add` مع الكلمة والرد وطريقة المطابقة، و`/autoreply list` لعرض الردود، و`/autoreply remove` لحذف رد
8. الردود تتحفظ في ملف replies.json، وأقصى عدد 50 رد لكل سيرفر

## 📝 بالعربي

**بوت ردود تلقائية**

بوت ديسكورد يرد تلقائياً على الكلمات اللي تحددها: تضيف الرد من أمر /autoreply add مع اختيار طريقة المطابقة (كلمة أو عبارة، الرسالة كلها، أو تبدأ بـ)، وتستخدم متغيرات مثل {user} و{server}. يتجاهل التشكيل وحالة الأحرف، فيه كولداون لكل روم يمنع السبام، والردود ما تمنشن @everyone.

---
Made with ❤️ — more projects at https://ahmadds.qzz.io

📦 [All versions / كل الإصدارات](https://github.com/lnmx7/autoreply-bot/releases)
