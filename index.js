require('./env'); // يقرأ .env
const fs = require('fs');
const path = require('path');
const {
  Client, GatewayIntentBits, EmbedBuilder, SlashCommandBuilder, PermissionFlagsBits, MessageFlags, Options
} = require('discord.js');

/* تقليل استهلاك الذاكرة: ما نخزّن إلا اللي يحتاجه البوت فعلاً */
const LEAN = {
  makeCache: Options.cacheWithLimits({ MessageManager: 0, GuildEmojiManager: 0, GuildStickerManager: 0, StageInstanceManager: 0, GuildScheduledEventManager: 0, GuildInviteManager: 0, GuildBanManager: 0, PresenceManager: 0, ReactionManager: 0, ReactionUserManager: 0, GuildMemberManager: { maxSize: 100, keepOverLimit: m => m.id === m.client.user?.id } }),
  sweepers: { users: { interval: 3600, filter: () => u => u.id !== u.client.user?.id } },
};


const TOKEN = process.env.DISCORD_TOKEN;
if (!TOKEN) {
  console.error('❌ لازم تعيّن DISCORD_TOKEN');
  process.exit(1);
}

// MessageContent لازم يكون مفعّل من Developer Portal > Bot > Privileged Gateway Intents
const client = new Client({ ...LEAN,
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

// ---- تخزين الردود في ملف JSON: db[guildId] = { next, rules: [{ id, trigger, response, match }] } ----
const FILE = path.join(__dirname, 'replies.json');
let db = {};
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
const save = () => {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE); // كتابة آمنة: ما يخرب الملف لو انقطع التشغيل أثناء الحفظ
};
const guildOf = (gid) => (db[gid] ||= { next: 1, rules: [] });

const MAX_RULES = 50;          // أقصى عدد ردود لكل سيرفر
const CHANNEL_COOLDOWN = 8000; // نفس الرد ما يتكرر بنفس الروم قبل 8 ثواني (يمنع السبام)
const lastUsed = new Map();    // "guild:rule:channel" -> وقت آخر رد
setInterval(() => { // تنظيف دوري عشان الذاكرة ما تكبر
  const old = Date.now() - 600e3;
  for (const [k, t] of lastUsed) if (t < old) lastUsed.delete(k);
}, 600e3).unref();

// تطبيع النص: أحرف صغيرة + حذف التشكيل والتطويل + أي رموز تتحول لمسافة
const clean = (s) => String(s || '')
  .toLowerCase().normalize('NFKC')
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

const MATCH_LABELS = { word: 'كلمة/عبارة داخل الرسالة', exact: 'الرسالة كلها', starts: 'تبدأ بـ' };
function matches(rule, text) {
  const t = clean(text);
  const trig = clean(rule.trigger);
  if (!t || !trig) return false;
  if (rule.match === 'exact') return t === trig;
  if (rule.match === 'starts') return t === trig || t.startsWith(trig + ' ');
  return ` ${t} `.includes(` ${trig} `); // كلمة كاملة — "هلا" ما تطابق "هلالي"
}

const fill = (text, m) => text
  .replaceAll('{user}', `<@${m.author.id}>`)
  .replaceAll('{username}', m.author.username)
  .replaceAll('{server}', m.guild.name)
  .replaceAll('{channel}', `<#${m.channelId}>`);

const commands = [
  new SlashCommandBuilder()
    .setName('autoreply')
    .setDescription('إدارة الردود التلقائية (للإدارة)')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('add').setDescription('إضافة رد (أو تعديل رد موجود لنفس الكلمة)')
      .addStringOption((o) => o.setName('trigger').setDescription('الكلمة أو العبارة').setRequired(true).setMaxLength(100))
      .addStringOption((o) => o.setName('response').setDescription('الرد — تقدر تستخدم {user} {username} {server} {channel}').setRequired(true).setMaxLength(1500))
      .addStringOption((o) => o.setName('match').setDescription('طريقة المطابقة (الافتراضي: كلمة/عبارة)').addChoices(
        { name: 'كلمة أو عبارة داخل الرسالة', value: 'word' },
        { name: 'الرسالة كلها تطابق', value: 'exact' },
        { name: 'الرسالة تبدأ بـ', value: 'starts' })))
    .addSubcommand((s) => s.setName('remove').setDescription('حذف رد')
      .addIntegerOption((o) => o.setName('id').setDescription('رقم الرد من /autoreply list').setRequired(true).setMinValue(1)))
    .addSubcommand((s) => s.setName('list').setDescription('عرض كل الردود')),
].map((c) => c.toJSON());

const registerFor = (guild) => guild.commands.set(commands).catch((e) => console.warn('فشل تسجيل الأوامر:', guild.id, e.message));
client.once('ready', async () => {
  for (const guild of client.guilds.cache.values()) await registerFor(guild);
  console.log(`✅ تم تسجيل الدخول: ${client.user.tag}`);
});
client.on('guildCreate', registerFor);

client.on('interactionCreate', async (i) => {
  if (!i.isChatInputCommand() || i.commandName !== 'autoreply' || !i.guild) return;
  const hidden = MessageFlags.Ephemeral;
  const g = guildOf(i.guildId);
  const sub = i.options.getSubcommand();

  if (sub === 'add') {
    const trigger = i.options.getString('trigger').trim();
    const response = i.options.getString('response').trim();
    const match = i.options.getString('match') || 'word';
    if (!clean(trigger)) return i.reply({ content: '❌ الكلمة لازم تحتوي حروف أو أرقام.', flags: hidden });
    const old = g.rules.find((r) => clean(r.trigger) === clean(trigger) && r.match === match);
    if (old) {
      old.response = response; old.trigger = trigger; save();
      return i.reply({ content: `✏️ تم تعديل الرد #${old.id}`, flags: hidden });
    }
    if (g.rules.length >= MAX_RULES) return i.reply({ content: `❌ وصلت الحد الأقصى (${MAX_RULES} رد). احذف ردود قديمة أول.`, flags: hidden });
    const rule = { id: g.next++, trigger, response, match };
    g.rules.push(rule); save();
    return i.reply({ content: `✅ تمت إضافة الرد #${rule.id}`, flags: hidden });
  }

  if (sub === 'remove') {
    const id = i.options.getInteger('id');
    const idx = g.rules.findIndex((r) => r.id === id);
    if (idx < 0) return i.reply({ content: `ما لقيت الرد #${id}.`, flags: hidden });
    g.rules.splice(idx, 1); save();
    return i.reply({ content: `🗑️ تم حذف الرد #${id}`, flags: hidden });
  }

  // list
  if (!g.rules.length) return i.reply({ content: 'ما فيه ردود بعد. أضف أول رد بـ `/autoreply add`', flags: hidden });
  const lines = g.rules.map((r) => `**#${r.id}** \`${r.trigger}\` ← ${r.response.slice(0, 60)}${r.response.length > 60 ? '…' : ''} _(${MATCH_LABELS[r.match]})_`);
  const embed = new EmbedBuilder().setColor(0xf0b232).setTitle('🤖 الردود التلقائية').setDescription(lines.join('\n').slice(0, 4000));
  return i.reply({ embeds: [embed], flags: hidden });
});

client.on('messageCreate', async (m) => {
  if (!m.guild || m.author.bot || m.system || m.webhookId || !m.content) return;
  const g = db[m.guildId];
  if (!g || !g.rules.length) return;
  const rule = g.rules.find((r) => matches(r, m.content));
  if (!rule) return;

  const key = `${m.guildId}:${rule.id}:${m.channelId}`;
  const now = Date.now();
  if (now - (lastUsed.get(key) || 0) < CHANNEL_COOLDOWN) return;
  lastUsed.set(key, now);

  // parse: [] = الردود ما تمنشن @everyone ولا رتب ولا أحد (حتى لو كتبها الأدمن بالرد)
  await m.reply({ content: fill(rule.response, m), allowedMentions: { parse: [], repliedUser: false } })
    .catch((e) => console.warn('فشل الرد:', e.message));
});

process.on('unhandledRejection', (e) => console.error('unhandledRejection:', e));
client.login(TOKEN);
