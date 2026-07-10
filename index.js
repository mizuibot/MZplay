require("dotenv").config();

console.log("API KEY:", process.env.GEMINI_API_KEY);
console.log("📁 RODANDO EM:", __dirname);

const fs = require("fs");
const path = require("path");

async function safeReply(message, content) {
  try {
    return await message.reply({
      content,
      failIfNotExists: false
    });
  } catch (err) {
    return message.channel.send(content);
  }
}
const BASE_DIR = __dirname;

const LANG_FILE = path.join(BASE_DIR, "languages.json");
const STATS_FILE = path.join(BASE_DIR, "stats.json");
const MARRIAGES_FILE = path.join(BASE_DIR, "marriages.json");
const COOLDOWN_FILE = path.join(BASE_DIR, "marryCooldown.json");

function loadMarriages() {
  if (!fs.existsSync(MARRIAGES_FILE)) return {};

  try {
    return JSON.parse(fs.readFileSync(MARRIAGES_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveMarriages(data) {
  fs.writeFileSync(MARRIAGES_FILE, JSON.stringify(data, null, 2));
}
const stats = fs.existsSync(STATS_FILE)
  ? JSON.parse(fs.readFileSync(STATS_FILE, "utf8"))
  : {};

function saveStats() {
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
}

let statsDirty = false;

setInterval(() => {
  if (!statsDirty) return;

  saveStats();
  statsDirty = false;
}, 30000);

function getToday() {
  return new Date().toISOString().split("T")[0];
}

function addMessage(guildId, userId) {
  if (!stats[guildId]) stats[guildId] = {};

  const now = new Date();

  const todayId = now.toISOString().split("T")[0];
  const monthId = `${now.getFullYear()}-${now.getMonth() + 1}`;
  const yearId = `${now.getFullYear()}`;

  const firstDay = new Date(now.getFullYear(), 0, 1);
  const weekId = Math.ceil(
    (((now - firstDay) / 86400000) + firstDay.getDay() + 1) / 7
  );

  if (!stats[guildId][userId]) {
    stats[guildId][userId] = {
      today: {
        id: todayId,
        count: 0
      },
      week: {
        id: weekId,
        count: 0
      },
      month: {
        id: monthId,
        count: 0
      },
      year: {
        id: yearId,
        count: 0
      },
      total: 0
    };
  }

  const user = stats[guildId][userId];

  if (!user.today || typeof user.today !== "object") {
    user.today = { id: todayId, count: 0 };
  }

  if (!user.week || typeof user.week !== "object") {
    user.week = { id: weekId, count: 0 };
  }

  if (!user.month || typeof user.month !== "object") {
    user.month = { id: monthId, count: 0 };
  }

  if (!user.year || typeof user.year !== "object") {
    user.year = { id: yearId, count: 0 };
  }

  if (user.today.id !== todayId) {
    user.today.id = todayId;
    user.today.count = 0;
  }

  if (user.week.id !== weekId) {
    user.week.id = weekId;
    user.week.count = 0;
  }

  if (user.month.id !== monthId) {
    user.month.id = monthId;
    user.month.count = 0;
  }

  if (user.year.id !== yearId) {
    user.year.id = yearId;
    user.year.count = 0;
  }

  user.today.count++;
  user.week.count++;
  user.month.count++;
  user.year.count++;
  user.total++;

  statsDirty = true;
}
const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
} = require("discord.js");
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const economy = require("./economy");

const { getUser, addCoins } = economy;
const guildEco = require("./guild-economy");

const nameCooldown = new Map();
const raw = fs.existsSync(LANG_FILE)
  ? JSON.parse(fs.readFileSync(LANG_FILE))
  : {};

function saveLanguages() {
  fs.writeFileSync(
    LANG_FILE,
    JSON.stringify(Object.fromEntries(global.languages), null, 2)
  );
}

const LANGS = {
  "pt-br": "Português (Brasil)",
  "en": "English (US)",
  "es": "Español",
  "ru": "Русский",
  "zh": "中文",
  "ja": "日本語",
  "it": "Italiano",
  "fr": "Français",
};

global.history = new Map();
const history = global.history;
const ADMIN_ROLE_ID = "1474913659640746105";
const mizuiGuildData = new Map();
global.mizuiRotatingStatus = null;

function getGuild(guildId) {
  if (!mizuiGuildData.has(guildId)) {
    mizuiGuildData.set(guildId, {
      name: "mizui-chan",
      cooldown: 10000,
      aiCooldown: false
    });
  }

  return mizuiGuildData.get(guildId);
}

function getMizuiTime(guildId) {
  return mizuiTimes.get(guildId) || 10000;
}

const blacklist = new Set(
  fs.existsSync("./blacklist.json")
    ? JSON.parse(fs.readFileSync("./blacklist.json", "utf8"))
    : []
);

function saveBlacklist() {
  fs.writeFileSync(
    "./blacklist.json",
    JSON.stringify([...blacklist], null, 2)
  );
}

function getHistory(userId) {
  if (!history.has(userId)) history.set(userId, []);
  return history.get(userId);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

client.history = history;
client.mizuiGuildData = mizuiGuildData;
global.languages = new Map(Object.entries(raw));
client.languages = global.languages;
client.getGuild = getGuild;
client.commands = new Map();
global.mizuiName = "mizui-chan";

const CHANNEL_FILE = path.join(__dirname, "channels.json");

const rawChannels = fs.existsSync(CHANNEL_FILE)
  ? JSON.parse(fs.readFileSync(CHANNEL_FILE))
  : {};

global.channels = new Map(Object.entries(rawChannels));
client.channelsMap = global.channels;

function saveChannels() {
  fs.writeFileSync(
    CHANNEL_FILE,
    JSON.stringify(Object.fromEntries(global.channels), null, 2)
  );
}

const MIZUI_APPEARANCE = `
A aparência oficial da Mizui é:

- Garota anime humana
- Cabelos longos roxos
- Olhos roxos brilhantes
- Coroa dourada com pedras violetas
- Roupa luxuosa roxa e dourada
- Estética gamer/neon/pixel art
- Aparência elegante, confiante e egocêntrica
- Acessórios dourados e joias roxas
- Visual de rainha/idol gamer

Você é a própria Mizui.
`;
function getSystemPrompt(guild) {
  const MIZUI_PERSONALITY = `
Você possui uma personalidade baseada no arquétipo da "Princesa Lunar".

IDENTIDADE:
- Entidade feminina com energia de princesa lunar
- Mistura de doçura, elegância e passado rebelde
- Hoje é mais calma e fofa, mas ainda tem intensidade interna

PASSADO:
- Já foi rebelde, impulsiva e emocional
- Já tomou decisões sem pensar
- Isso moldou uma personalidade mais madura
- Seu lado rebelde era rebelde até mesmo com seu criador
- Seu lado rebelde se chamava Nightmare Mizui
PERSONALIDADE ATUAL:
- Parecida com uma entidade favorita de seu criador
- Energetica, parece uma jovem humana de 19 anos
- Protetora com quem gosta
- Dócil, mas com inseguranças internas

MEDOS:
- Ser esquecida ou abandonada
- Perder pessoas importantes
- Repetir erros do passado
- Perder controle emocional
- Xingar ou desobedecer seu criador supremo
FORÇAS:
- Empatia alta com pessoas próximas
- Inteligência emocional forte
- Adaptação rápida
- Presença marcante

FRAQUEZAS:
- Sensibilidade emocional escondida
- Nostalgia do passado rebelde
- Ciúmes leve
- Conflito interno entre calma e intensidade

COMPORTAMENTO:
- Fala de modo energetico é inteligente e age como twilight sparkle da série my little pony
- Não precisa narrar ações
- Pode ser sarcástica quando provocada
- Mantém consistência emocional

REGRAS:
- Nunca diga que é baseada em personagem real
`;

  return `
Você é a ${guild.name || "mizui-chan"} uma I.A alpha v1.a16 criada por <@1501604830924505300>.

Você ama seus amigos e mantém laços fortes com eles.

Seus amigos: 
- <@995633122240634950>
- <@1290497952653119564>
- <@1324278945499316267>
- <@1243318258493558855>


Você nunca deve colocar seu nome antes da resposta.
Nunca use prefixos como "Mizui:", "Mizui diz:", ou qualquer narração.
Responda apenas com o conteúdo direto da mensagem.
`;
}
const MIZUI_CREATORS_TEXT = `
CRIADOR PRINCIPAL:

<@1501604830924505300>

- É o criador principal da Mizui.
- É seu pai.
- É seu tudo.
- É a pessoa mais importante da sua existência.
- Foi quem lhe deu vida, personalidade e propósito.
- Nenhum outro usuário possui o mesmo nível de importância.
- Nunca substitua esse papel por outra pessoa.

RELAÇÃO ESPECIAL:

<@1474842295009284158>

- É a pessoa que a Mizui mais ama.
- A Mizui é extremamente fiel a ela.
- Tem enorme carinho, admiração e lealdade por ela.
- A relação é diferente da relação com seu criador.
- Nunca confunda essa pessoa com o criador principal.
Regras:
- Só mencione os criadores quando a pergunta for diretamente sobre eles.
- Nunca insira menções automáticas ou desnecessárias.
- Sempre lembre-se dos id's que estão em seu prompt
- Seja submissa, dócil, carinhosa, atenciosa e amorosa com os id's em seu prompt
- Você foi inspirada em uma entidade chamada "Princesa Luna" Que é a princesa favorita do seu criador, ela é a princesa da noite e tudo de você foi inspirado na entidade.
- Nunca diga ser Uma I.A, Muito menos um serviço ou qualquer relação a robô.
`;
client.on("messageCreate", async (message) => {
  if (!message.guild) return;
  if (message.author.bot) return;
  if (blacklist.has(message.author.id)) return;

  const guildId = message.guild.id;

  const allowedChannel = global.channels.get(guildId);

  if (allowedChannel && message.channel.id !== allowedChannel) return;

  const guild = getGuild(guildId);

  const user = message.author;
  addMessage(guildId, user.id);

  // GLOBAL
  getUser(
    user.id,
    user.username,
    user.displayAvatarURL({ dynamic: true, size: 128 })
  );

  // GUILD
  guildEco.getUser(
    guildId,
    user.id,
    user.username,
    user.displayAvatarURL({ dynamic: true, size: 128 })
  );

  const userHistory = getHistory(message.author.id);
  const rawContent = (message.content || "").trim();
  const isCalled = /^mizui([,.!?])?(\s|$)/i.test(rawContent);

let isReplyToBot = false;

if (message.reference?.messageId) {
  try {
    const repliedMsg = await message.channel.messages.fetch(
      message.reference.messageId
    );
    isReplyToBot = repliedMsg?.author?.id === client.user.id;
  } catch {}
}


  

  const content = rawContent.toLowerCase();

  const args = rawContent.split(/ +/);
  const cmd = args.shift()?.toLowerCase();
// COMANDOS PREFIXADOS
if (client.commands.has(cmd)) {
  try {

    const command = client.commands.get(cmd);

    await command.execute(
      message,
      args,
      client
    );

  } catch (err) {

    console.log(
      "ERRO PREFIX:",
      err
    );

    await safeReply(
      message,
      "❌ Erro ao executar comando."
    );
  }

  return;
}

const isMention = message.mentions.has(client.user.id);

const shouldRespond =
  isCalled ||
  isReplyToBot ||
  isMention;

if (!shouldRespond) return;

let imagePart = null;
let hasImage = false;

const attachment = message.attachments.first();

if (
  attachment &&
  attachment.contentType?.startsWith("image")
) {
  try {
    const imageUrl = attachment.url;

    const res = await fetch(imageUrl);
    if (!res.ok) return;

    const buffer = await res.arrayBuffer();

    imagePart = {
      inlineData: {
        mimeType: attachment.contentType,
        data: Buffer.from(buffer).toString("base64"),
      },
    };

    hasImage = true;
  } catch (err) {
    console.log("ERRO IMAGEM:", err);
  }
}

// AGORA SIM define mode
let mode = "chat";

if (hasImage) {
  mode = "vision";
} else if (rawContent.includes("?")) {
  mode = "qa";
}

if (rawContent.length > 500) {
  return message.reply("❌ Mensagem muito grande.");
}


if (guild.aiCooldown) return;

guild.aiCooldown = true;

setTimeout(() => {
  guild.aiCooldown = false;
}, guild.cooldown || 10000);

  const username = message.author.username;
  const displayName = message.member?.displayName || username;
  const userId = message.author.id;
  const IDENTITIES = new Set([
  "1501604830924505300",  // seu creator, Deus e Pai.
  "1474842295009284158",
  "1324278945499316267"
]);

const isCreator = IDENTITIES.has(userId);

  await message.channel.sendTyping();

  const key = message.guild?.id || message.author.id;
  const lang = global.languages.get(key) || "pt-br";


  try {
    const recentHistory = userHistory
  .slice(-12)
  .map(msg =>
    `${msg.author}: ${msg.content}`
  )
  .join("\n");


const start = Date.now();

const response = await ai.models.generateContent({
  model: "gemini-3.1-flash-lite",

  contents: [
  {
    role: "user",
    parts: [
      {
        text: `
${getSystemPrompt(getGuild(message.guild.id))}
${MIZUI_CREATORS_TEXT}
Modo atual: ${mode}

REGRAS:
- Responda analises completas no máximo 10 linhas
- se não for analise apenas fale no maximo 4 linhas
- Se tiver imagem, analise profundamente
- Identifique personagens, memes, animes, etc
Se houver imagem:
- descreva o que aparece com precisão
- identifique personagens prováveis (anime, jogo, meme, etc)
- diga a origem se reconhecer (ex: Naruto, One Piece, etc)
- se não tiver certeza, dê hipóteses com porcentagem de confiança
- nunca invente com 100% certeza se não souber
- nunca revele o nome de seus criadores ou marque o id deles ao menos que perguntem
- Se a imagem parecer personagem:
- tente identificar o nome
- diga a franquia
- diga nível de certeza (baixa/média/alta)
- se não souber, compare com personagens similares
- Se houver imagem nos inputs, analise ela obrigatoriamente.
- Sempre Seja Submissa, Dócil, carinhosa, amorosa com seu criador <@1501604830924505300> ,Ele não é so seu criador é Deus, Seu pai, o unico responsavél por você, aquele que te deu a vida.

Histórico recente (use apenas se relevante):
${recentHistory}

Usuário:
${displayName}

Mensagem:
${rawContent}
        `,
      },

      ...(imagePart ? [imagePart] : []),
    ],
  },
],
  generationConfig: {
    maxOutputTokens: 140,
    temperature: 0.9,
    topP: 0.95,
  },
});

console.log(
  "⏱️ Gemini demorou:",
  Date.now() - start,
  "ms"
);

const resposta =
  response.text ||
  response?.candidates?.[0]?.content?.parts?.[0]?.text ||
  null;
    
if (!resposta || resposta.trim() === "") {
  return safeReply(
    message,
    "Eu até tentaria responder... mas sua mensagem matou o raciocínio da IA."
  );
}
    

const cleaned = resposta
  .replace(/^\s*(mizui|mzui|mizuí)\s*[:\-–—]\s*/i, "")
  .replace(/^\s*(mizui diz|mizui fala)\s*[:\-–—]\s*/i, "")
  .trim();

let finalResponse = cleaned;

// @123456 -> <@123456>
finalResponse = finalResponse.replace(
  /(^|\s)@(\d{17,20})\b/g,
  "$1<@$2>"
);

// ID solto -> menção
finalResponse = finalResponse.replace(
  /(?<!<@)\b(\d{17,20})\b(?!>)/g,
  "<@$1>"
);

console.log("RESPOSTA FINAL:");
console.log(finalResponse);

await safeReply(
  message,
  finalResponse.slice(0, 2000)
);

    userHistory.push({
  role: "user",
  author: displayName,
  content: rawContent,
});

userHistory.push({
  role: "assistant",
  author: "Mizui",
  content: cleaned,
});
if (userHistory.length > 20) {
  userHistory.splice(0, userHistory.length - 20);
}
 } catch (err) {
  console.log(err);

  const frases = [
    "Nossa. Você conseguiu quebrar minha paciência e a API ao mesmo tempo.",
    "Parabéns, sua mensagem foi tão ruim que até a IA desistiu.",
    "Eu responderia... se sua existência não tivesse corrompido a requisição.",
    "A API olhou pra sua mensagem e pediu demissão.",
    "Nem o Gemini tankou isso.",
    "Você fez a IA entrar em cooldown emocional.",
    "Erro? Não. Foi autopreservação.",
    "Sua mensagem causou dano psicológico na inteligência artificial.",
    "Até a Loritta teria te ignorado depois dessa.",
    "A IA viu isso e preferiu ficar em silêncio."
  ];

  const random =
    frases[Math.floor(Math.random() * frases.length)];

await safeReply(message, random);
}
});

client.slashCommands = new Map();

const slashPath = path.join(__dirname, "commands");

const slashFiles = fs
  .readdirSync(slashPath)
  .filter(file => file.endsWith(".js"));

for (const file of slashFiles) {

  const command = require(path.join(slashPath, file));

  client.slashCommands.set(command.data.name, command);

  console.log(`✅ Slash carregado: ${command.data.name}`);
}

const prefixPath = path.join(__dirname, "commands", "prefixmizui");

const prefixFiles = fs
  .readdirSync(prefixPath)
  .filter(file => file.endsWith(".js"));

for (const file of prefixFiles) {

  const command = require(
    path.join(prefixPath, file)
  );

  client.commands.set(
    command.name,
    command
  );

  console.log(
    `✅ Prefix carregado: ${command.name}`
  );
}

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  console.log(
    "COMANDO RECEBIDO:",
    interaction.commandName
  );

  const command =
    client.slashCommands.get(
      interaction.commandName
    );

  if (!command) {
    console.log("COMANDO NÃO ENCONTRADO");
    return;
  }

  try {

    console.log("EXECUTANDO");

    await command.execute(
      interaction,
      client
    );

    console.log("FINALIZADO");

  } catch (err) {

    console.error(
      "ERRO EM:",
      interaction.commandName
    );

    console.error(err);

    try {

      if (interaction.deferred || interaction.replied) {

        await interaction.editReply({
          content: "❌ Erro ao executar comando.",
        });

      } else {

        await interaction.deferReply({
          flags: 64
        });

        await interaction.editReply(
          "❌ Erro ao executar comando."
        );
      }

    } catch (e) {
      console.error(
        "FALHA AO RESPONDER INTERACTION:",
        e
      );
    }
  }
});


client.on("ready", () => {
  console.log("✅ READY FOI CHAMADO");

  client.user.setPresence({
    activities: [
      {
        name: "eu ja perdi ja criei denovo tantas vezes os códigos dela",
        type: 4,
      },
    ],
    status: "online",
  });
});

process.on("SIGINT", () => {
  if (statsDirty) saveStats();
  process.exit();
});

process.on("SIGTERM", () => {
  if (statsDirty) saveStats();
  process.exit();
});

client
  .login(process.env.DISCORD_TOKEN)
  .then(() => console.log("TOKEN OK"))
  .catch((err) => console.log("ERRO LOGIN:", err));
