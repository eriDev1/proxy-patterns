const fs = require('fs')
const path = require('path')
const {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun, LevelFormat,
  Packer, PageBreak, PageNumber, Paragraph, ShadingType, Table, TableCell, TableOfContents, TableRow,
  TextRun, WidthType, VerticalAlign,
} = require('docx')

const REPO = path.join(__dirname, '..', '..')
const DATA = path.join(__dirname, 'data')
const FIGURES = path.join(__dirname, '..', 'figures')
const OUT = path.join(__dirname, '..', 'Dokumentimi - Caching Proxy.docx')

const FONT = 'Times New Roman'
const MONO = 'Courier New'
const BODY = 20
const CONTENT_WIDTH = 9360
const MAX_IMAGE_PX = 600

const FIGURE_ORDER = [
  'hierarchy', 'architecture', 'classes', 'sequenceMiss', 'sequenceHit', 'log',
  'dashboard', 'lab', 'chain', 'openLibrary', 'settings', 'tests', 'benchmark',
]
const TABLE_ORDER = ['roles', 'eviction', 'technologies', 'api', 'tests', 'books', 'openLibrary', 'benchmark']

const figRef = (key) => `Figura ${FIGURE_ORDER.indexOf(key) + 1}`
const tableRef = (key) => `Tabela ${TABLE_ORDER.indexOf(key) + 1}`

const children = []
let figureNumber = 0
let tableNumber = 0
function runs(text, base = {}) {
  const parts = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push(new TextRun({ text: text.slice(last, match.index), ...base }))
    const token = match[0]
    if (token.startsWith('**')) parts.push(new TextRun({ text: token.slice(2, -2), bold: true, ...base }))
    else if (token.startsWith('`')) parts.push(new TextRun({ text: token.slice(1, -1), font: MONO, size: 18, ...base }))
    else parts.push(new TextRun({ text: token.slice(1, -1), italics: true, ...base }))
    last = match.index + token.length
  }
  if (last < text.length) parts.push(new TextRun({ text: text.slice(last), ...base }))
  return parts
}

function p(text, options = {}) {
  children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: runs(text), ...options }))
}

function bullets(items) {
  for (const item of items) {
    children.push(new Paragraph({ numbering: { reference: 'bullets', level: 0 }, alignment: AlignmentType.JUSTIFIED, children: runs(item), spacing: { after: 40 } }))
  }
}

function h1(text) {
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] }))
}

function h2(text) {
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] }))
}

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

function figure(key, file, caption, widthPx = MAX_IMAGE_PX) {
  figureNumber += 1
  if (FIGURE_ORDER[figureNumber - 1] !== key) throw new Error(`Figure order mismatch: ${key}`)
  const { width, height } = pngSize(file)
  const w = Math.min(widthPx, MAX_IMAGE_PX)
  const h = Math.round((height / width) * w)
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext: true,
    spacing: { before: 120, after: 60 },
    children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width: w, height: h } })],
  }))
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 160 },
    children: [new TextRun({ text: `Figura.${figureNumber}. ${caption}`, italics: true, size: 18 })],
  }))
  return figureNumber
}

function code(lines, caption) {
  const shading = { type: ShadingType.CLEAR, color: 'auto', fill: 'F4F4F5' }
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'D4D4D8', space: 4 }
  lines.forEach((line, index) => {
    children.push(new Paragraph({
      shading,
      keepNext: index >= lines.length - 4,
      spacing: { after: 0, line: 228 },
      indent: { left: 120, right: 120 },
      border: { left: border, right: border, ...(index === 0 ? { top: border } : {}), ...(index === lines.length - 1 ? { bottom: border } : {}) },
      children: [new TextRun({ text: line.length ? line : ' ', font: MONO, size: 16 })],
    }))
  })
  if (caption) {
    children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 160 }, children: [new TextRun({ text: caption, italics: true, size: 18 })] }))
  } else {
    children.push(new Paragraph({ spacing: { after: 80 }, children: [] }))
  }
}

function table(key, headers, rows, widths, caption) {
  tableNumber += 1
  if (TABLE_ORDER[tableNumber - 1] !== key) throw new Error(`Table order mismatch: ${key}`)
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'A1A1AA' }
  const borders = { top: border, bottom: border, left: border, right: border }
  const cell = (text, width, header) => new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    shading: header ? { type: ShadingType.CLEAR, color: 'auto', fill: 'E4E4E7' } : undefined,
    margins: { top: 30, bottom: 30, left: 90, right: 90 },
    children: [new Paragraph({ spacing: { after: 0 }, children: runs(text, { size: 18, ...(header ? { bold: true } : {}) }) })],
  })
  children.push(new Paragraph({ keepNext: true, spacing: { before: 120, after: 60 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Tabela ${tableNumber}. ${caption}`, italics: true, size: 18 })] }))
  children.push(new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((row) => new TableRow({ cantSplit: true, children: row.map((c, i) => cell(c, widths[i], false)) })),
    ],
  }))
  children.push(new Paragraph({ spacing: { after: 80 }, children: [] }))
}

function source(file, from, to) {
  const lines = fs.readFileSync(path.join(REPO, file), 'utf8').split('\n')
  const start = from ? lines.findIndex((l) => l.includes(from)) : 0
  const endIndex = to ? lines.findIndex((l, i) => i > start && l.includes(to)) : lines.length
  const slice = lines.slice(start, endIndex)
  while (slice.length && slice[slice.length - 1].trim() === '') slice.pop()
  return slice
}

const FIG = (name) => path.join(FIGURES, name)

const measurements = JSON.parse(fs.readFileSync(path.join(DATA, 'measurements.json'), 'utf8'))
const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length
const decimal = (value, digits) => value.toFixed(digits).replace('.', ',')
const thousands = (value) => Math.round(value).toLocaleString('de-DE')
const seconds = (ms) => `${decimal(ms / 1000, 2)} s`

const booksMiss = average(measurements.books.map((row) => row.miss))
const booksHit = average(measurements.books.flatMap((row) => [row.hit1, row.hit2]))
const openLibraryMiss = average(measurements.openLibrary.map((row) => row.miss))
const openLibraryHit = average(measurements.openLibrary.map((row) => row.hit))
const { proxy, direct, config } = measurements.benchmark
const swr = measurements.staleWhileRevalidate
const testFiles = fs.readFileSync(path.join(DATA, 'tests.txt'), 'utf8')
const testCount = Number((testFiles.replace(/\u001b\[[0-9;]*m/g, '').match(/Tests\s+(\d+) passed/) ?? [])[1] ?? 0)

h1('1. Hyrje')
h2('1.1 Hyrje në projekt')
p('Aplikacionet e sotme rrallë punojnë vetëm me të dhënat e tyre. Ato marrin informacion nga baza të dhënash në cloud, shërbime të jashtme dhe API të palëve të treta. Këto burime shpesh janë të ngadalta, kushtojnë për çdo kërkesë ose kanë kufizime në numrin e thirrjeve. Kur i njëjti informacion kërkohet vazhdimisht, sistemi humb kohë dhe burime duke e pyetur sërish burimin për një përgjigje që e ka marrë vetëm pak sekonda më parë.')
p('Ky projekt e trajton këtë problem përmes modelit të dizajnit **Proxy**, konkretisht variantit **Caching Proxy** [1][2]. Thelbi i tij është klasa `CacheProxy`, e cila qëndron para një `DataFetcher`-i të ngadaltë, i ruan përgjigjet sipas çelësit të kërkesës për një kohë të konfigurueshme (TTL), regjistron çdo _hit_ dhe _miss_ dhe është plotësisht transparente për thirrësin: kodi që e përdor nuk e di nëse po komunikon me burimin real apo me proxy-n.')
p('Projekti shkon përtej kërkesës minimale. Rreth burimit real ndërtohet një **zinxhir prej tre llojesh proxy-sh**: një proxy për ruajtje (caching), një proxy mbrojtës që kufizon numrin e kërkesave (rate limiting) dhe një proxy që mat kohën e çdo thirrjeje (smart reference). I njëjti zinxhir përdoret për dy burime krejt të ndryshme: një katalog librash në Supabase PostgreSQL me vonesë të simuluar dhe API-në publike, realisht të ngadaltë, të **Open Library**. Një panel kontrolli web (dashboard) e bën gjithë këtë të dukshme në kohë reale, ndërsa një modul _benchmark_ mat përfitimin real të modelit.')
h2('1.2 Përshkrimi i problemit')
p('Kërkesa e detyrës është: “Një CacheProxy që mbështjell një DataFetcher të ngadaltë (vonesa simulohet me time.sleep). Përgjigjet ruhen sipas çelësit të kërkesës me TTL të konfigurueshëm. Hit-et dhe miss-et regjistrohen; sjellja duhet të jetë transparente për thirrësin.”')
p(`Në projektin tonë, çdo kërkim në katalogun e librave kalon nëpër një vonesë të simuluar prej 1,5 sekondash dhe pastaj nëpër një thirrje reale drejt Supabase, ndërsa një kërkim në Open Library zgjat mesatarisht ${seconds(openLibraryMiss)} vetëm për shkak të rrjetit dhe serverit të jashtëm. Nëse dhjetë përdorues kërkojnë të njëjtin autor brenda pak sekondash, pa proxy do të kishim dhjetë thirrje të ngadalta drejt burimit; me proxy kemi vetëm një. Nga kjo rrjedhin kërkesat konkrete:`)
bullets([
  '**Ruajtja sipas çelësit** – dy kërkesa me të njëjtët parametra marrin të njëjtin çelës, pavarësisht renditjes së parametrave.',
  '**TTL i konfigurueshëm** – çdo hyrje skadon pas një kohe të caktuar, e cila ndryshohet pa rinisur serverin.',
  '**Logimi i hit/miss** – çdo vendim i proxy-t regjistrohet në log, në statistika dhe dërgohet live në ndërfaqe.',
  '**Transparenca** – çdo proxy ka të njëjtin interfejs dhe të njëjtin tip rezultati si burimi real dhe nuk i fsheh gabimet.',
])
p('Detyra përmend `time.sleep` nga Python. Projekti është ndërtuar në TypeScript mbi Node.js, i cili ekzekuton kodin në një thread të vetëm me event loop [11]. Një pritje bllokuese do ta ngrinte të gjithë serverin, prandaj vonesa simulohet me `await sleep(ms)`, një funksion asinkron i bazuar në `setTimeout`. Efekti për thirrësin është i njëjtë: kërkesa vonohet, por serveri vazhdon t’u shërbejë kërkesave të tjera.')
h2('1.3 Objektivat')
p('Objektivat kryesore të projektit janë:')
bullets([
  'Të implementojmë modelin Proxy sipas përkufizimit klasik [1], me role të ndara qartë: Subject, RealSubject, Proxy dhe Client.',
  'Të tregojmë tre lloje proxy-sh (caching, protection dhe smart reference) dhe t’i kombinojmë në një zinxhir, sepse të gjithë ndajnë të njëjtin interfejs.',
  'Të ndërtojmë një cache me TTL, stale-while-revalidate, çelës stabil dhe strategji të ndërrueshme largimi (LRU, LFU, FIFO).',
  'Të shmangim kërkesat e dyfishta paralele (request coalescing) dhe të mbrojmë burimin e jashtëm me kufizim kërkesash.',
  'Të vërtetojmë parimin Open/Closed duke vendosur një burim të dytë real pas të njëjtës klasë pa e ndryshuar atë.',
  'Të regjistrojmë dhe të transmetojmë çdo ngjarje përmes modelit Observer dhe Server-Sent Events.',
  'Të verifikojmë sjelljen me teste të automatizuara dhe të masim përfitimin me një benchmark të përsëritshëm.',
])

h1('2. Përshkrimi i zgjidhjes dhe arkitektura')
h2('2.1 Modeli Proxy')
p('Proxy është një model strukturor dizajni që ofron një zëvendësues për një objekt tjetër, me qëllim që të kontrollojë qasjen në të [1]. Klienti punon me një interfejs të përbashkët dhe nuk e di nëse pas tij qëndron objekti real apo zëvendësuesi. Proxy-ja mban një referencë te objekti real dhe mund të shtojë sjellje para ose pas delegimit [7].')
p(`Literatura dallon disa lloje proxy-sh: _remote proxy_, _virtual proxy_, _protection proxy_, _caching proxy_ dhe _smart reference_ [1][2]. Projekti ynë përdor tre prej tyre njëkohësisht. Ndryshe nga modeli Decorator, i cili ka strukturë të ngjashme, qëllimi i proxy-t nuk është të shtojë funksionalitet biznesi, por të kontrollojë kur, sa shpesh dhe me çfarë kostoje thirret objekti real [2]. ${tableRef('roles')} tregon si janë shpërndarë rolet në kod.`)
table('roles', ['Roli', 'Klasa në projekt', 'Përgjegjësia'], [
  ['Subject', '`IDataFetcher<TQuery, TResult>`', 'Interfejsi i përbashkët me metodën e vetme `fetch(query)`.'],
  ['Caching proxy', '`CacheProxy`', 'Ruan përgjigjet me TTL, shërben vlera të vjetra gjatë rifreskimit, bashkon kërkesat paralele.'],
  ['Protection proxy', '`RateLimitProxy`', 'Lejon vetëm një numër të caktuar thirrjesh në sekondë drejt burimit (token bucket).'],
  ['Smart reference', '`MetricsProxy` (×2)', 'Mat kohën e çdo thirrjeje: një herë te klienti (edge), një herë te burimi (origin).'],
  ['RealSubject', '`BookCatalogFetcher`, `OpenLibraryFetcher`', 'Lexojnë të dhënat nga Supabase dhe nga openlibrary.org.'],
  ['Client', '`bookRoutes`, `openLibraryRoutes`', 'Thërrasin `fetch()` pa ditur sa proxy ka në mes.'],
], [1900, 3200, 4260], 'Rolet e modelit Proxy në projekt')
h2('2.2 Zinxhiri i proxy-ve')
p(`Meqë çdo proxy e implementon `+"`IDataFetcher`"+` dhe pranon në konstruktor një tjetër `+"`IDataFetcher`"+`, proxy-të mund të futen njëri brenda tjetrit si kukulla ruse (${figRef('hierarchy')}). Për çdo burim, funksioni `+"`createSource`"+` ndërton këtë zinxhir: Client → MetricsProxy (edge) → CacheProxy → RateLimitProxy → MetricsProxy (origin) → RealSubject. Klienti merr vetëm shtresën e jashtme dhe nuk mund ta dallojë nga burimi real.`)
figure('hierarchy', FIG('02-hierarkia-idatafetcher.png'), 'Të gjitha proxy-të dhe burimet reale implementojnë IDataFetcher')
p('Renditja e shtresave është vendim i qëllimshëm. Kufizimi i kërkesave qëndron pas cache-it, kështu që vetëm miss-et shpenzojnë “tokena”: një hit nuk e prek kurrë burimin e mbrojtur, prandaj vetë cache-i e mbron burimin. E njëjta klasë `MetricsProxy` përdoret dy herë: në skaj mat atë që ndjen përdoruesi, në origjinë mat koston reale; diferenca mes tyre është puna që kursen cache-i.')
h2('2.3 Caching Proxy: çelësi, TTL, rifreskimi dhe largimi')
p('**Çelësi i kërkesës.** Funksioni `buildCacheKey(namespace, query)` i rendit fushat e kërkesës sipas emrit, i injoron vlerat bosh dhe krijon një tekst të qëndrueshëm, p.sh. `books:page=1&pageSize=10&search=tolkien`. Renditja garanton që e njëjta kërkesë me parametra në renditje tjetër të japë të njëjtin çelës.')
p('**TTL dhe stale-while-revalidate.** Çdo hyrje ruan `storedAt` dhe `expiresAt = storedAt + TTL`. Para skadimit hyrja është e freskët (_hit_). Nëse është aktivizuar dritarja _stale-while-revalidate_ [12], për një kohë pas skadimit vlera e vjetër kthehet menjëherë, ndërsa një rifreskim i vetëm nis në sfond; përdoruesi nuk pret kurrë burimin e ngadaltë. Pas dritares, hyrja fshihet dhe kërkesa trajtohet si _miss_. Ky është i njëjti kompromis mes freskisë dhe shpejtësisë që përshkruan standardi i caching-ut në HTTP [5].')
p(`**Kapaciteti dhe strategjitë e largimit.** Kur cache-i arrin numrin maksimal të hyrjeve, një strategji vendos cilën hyrje të largojë (${tableRef('eviction')}). Strategjitë implementojnë interfejsin `+"`IEvictionPolicy`"+` (modeli Strategy [1]) dhe mund të ndërrohen gjatë ekzekutimit pa humbur hyrjet ekzistuese.`)
table('eviction', ['Strategjia', 'Cilën hyrje largon', 'Kur është e përshtatshme'], [
  ['LRU', 'Atë që nuk është lexuar për më gjatë', 'Kërkesa të kohëve të fundit përsëriten shpesh'],
  ['LFU', 'Atë me më pak lexime (më e vjetra në barazim)', 'Disa kërkesa janë vazhdimisht të njohura (shpërndarje Zipf)'],
  ['FIFO', 'Më të vjetrën, pavarësisht leximeve', 'Të dhëna që vjetrohen sipas kohës, jo sipas përdorimit'],
], [1500, 3900, 3960], 'Strategjitë e largimit të hyrjeve')
h2('2.4 Arkitektura e sistemit')
p(`Sistemi përbëhet nga një frontend React dhe një backend Fastify (${figRef('architecture')}). Backend-i është i ndarë sipas rolit në model: `+"`proxy/`"+` përmban vetë modelin dhe nuk di asgjë për librat; `+"`sources/`"+` ndërton zinxhirin për çdo burim; `+"`catalog/`"+` dhe `+"`openlibrary/`"+` përmbajnë burimet reale; `+"`http/`"+` përmban rrugët që luajnë rolin e klientit; `+"`benchmark/`"+` mat performancën. Të gjitha objektet krijohen në një vend të vetëm, `+"`main.ts`"+`, që njihet si _composition root_ [3][4].`)
figure('architecture', FIG('01-arkitektura.png'), 'Arkitektura e sistemit dhe zinxhiri i proxy-ve')
p('Leximet kalojnë gjithmonë nëpër zinxhir, ndërsa burimi real thirret vetëm në rast _miss_. Shkrimet kalojnë nëpër `CatalogEditor`, i cili pas çdo shkrimi të suksesshëm e invalidon cache-in. Proxy-ja njofton vëzhguesit për çdo ngjarje; njëri prej tyre i ruan ngjarjet dhe ua transmeton shfletuesve përmes Server-Sent Events [13].')
h2('2.5 Diagrami i klasave')
p(`${figRef('classes')} paraqet strukturën e brendshme të `+"`CacheProxy`"+`. Klasa është gjenerike dhe varet vetëm nga abstraksione: `+"`ICacheStore`"+` për ruajtjen, `+"`IEvictionPolicy`"+` për strategjinë e largimit, `+"`ICacheObserver`"+` për njoftimet dhe `+"`IClock`"+` për kohën. Falë kësaj, çdo pjesë mund të zëvendësohet ose të testohet veçmas.`)
figure('classes', FIG('03-diagrami-i-klasave.png'), 'Diagrami i klasave të CacheProxy (UML)')
h2('2.6 Rrjedha e kërkesës: miss, hit dhe coalescing')
p(`${figRef('sequenceMiss')} tregon rastin _miss_. Proxy-ja ndërton çelësin, nuk gjen hyrje, njofton vëzhguesit me `+"`MISS`"+`, regjistron kërkesën në hartën `+"`inFlight`"+` dhe e delegon te shtresa e radhës. Kur rezultati kthehet, ruhet me `+"`expiresAt = now + TTL`"+`, emetohet `+"`STORE`"+` dhe klientit i kthehet i njëjti objekt që do ta kthente burimi real.`)
figure('sequenceMiss', FIG('04-sekuenca-miss.png'), 'Diagrami i sekuencës për rastin miss', 520)
p(`${figRef('sequenceHit')} tregon dy rastet e tjera. Në rastin _hit_, vlera kthehet menjëherë. Në rastin _coalescing_, një klient i dytë kërkon të njëjtin çelës ndërsa kërkesa e parë është ende në rrugë; proxy-ja i kthen të njëjtin `+"`Promise`"+` nga `+"`inFlight`"+`, kështu që burimi thirret vetëm një herë (problemi i _cache stampede_). Nëse cache-i invalidohet ndërsa një kërkesë është në rrugë, numëruesi `+"`generation`"+` pengon që përgjigja e vjetër të ruhet pas invalidimit.`)
figure('sequenceHit', FIG('05-sekuenca-hit-coalescing.png'), 'Diagrami i sekuencës për hit dhe coalescing', 520)
h2('2.7 Parimet e dizajnit')
p('Zgjidhja ndjek parimet SOLID [3] dhe disa modele ndihmëse:')
bullets([
  '**Single Responsibility** – çdo klasë ka një detyrë: ruajtja, vendimi, kufizimi, matja, logimi dhe numërimi janë në klasa të veçanta.',
  '**Open/Closed** – burimi Open Library u shtua pa ndryshuar asnjë rresht në `proxy/`; mjafton `createSource` me një RealSubject të ri.',
  '**Liskov Substitution** – çdo proxy mund të zëvendësojë burimin real kudo, sepse kthen të njëjtin tip dhe i përcjell gabimet pa i ndryshuar.',
  '**Interface Segregation** – `CatalogEditor` varet vetëm nga `ICacheInvalidator`, dashboard-i nga `IManagedCache`.',
  '**Dependency Inversion** – klasat varen nga interfejse; implementimet zgjidhen vetëm në `main.ts` përmes injektimit në konstruktor.',
  '**Strategy dhe Observer** – strategjitë e largimit janë të ndërrueshme; proxy-ja vetëm njofton vëzhguesit, pa ditur si logohen, numërohen apo transmetohen ngjarjet [1].',
])

h1('3. Implementimi')
h2('3.1 Teknologjitë e përdorura')
p(`Projekti është zhvilluar me teknologjitë e paraqitura në ${tableRef('technologies')}. Gjuha e përbashkët për backend dhe frontend është TypeScript.`)
table('technologies', ['Teknologjia', 'Roli në projekt'], [
  ['TypeScript 5 / Node.js 24', 'Gjuha dhe mjedisi i ekzekutimit për backend-in.'],
  ['Fastify 5 [6]', 'Serveri HTTP, validimi me JSON Schema dhe Server-Sent Events.'],
  ['Supabase PostgreSQL [8]', 'Baza e të dhënave e katalogut të librave.'],
  ['Open Library Search API [14]', 'Burimi i dytë real, publik dhe i ngadaltë.'],
  ['React 19, TanStack Start, Router dhe Query [9]', 'Dashboard-i, navigimi dhe marrja e të dhënave.'],
  ['Tailwind CSS 4', 'Stilimi, me temë të çelur dhe të errët.'],
  ['Vitest 3 [10]', 'Testet e njësive dhe të integrimit.'],
], [3700, 5660], 'Teknologjitë e përdorura')
h2('3.2 Struktura e projektit')
p('Struktura e dosjeve pasqyron rolet e modelit, kështu që vetë emrat e dosjeve e shpjegojnë dizajnin. Testet ndjekin të njëjtën strukturë.')
code([
  'backend/src/',
  '  main.ts             composition root',
  '  proxy/              modeli, i pavarur nga çdo domen',
  '    IDataFetcher.ts   Subject',
  '    CacheProxy.ts     caching proxy',
  '    RateLimitProxy.ts protection proxy',
  '    MetricsProxy.ts   smart reference',
  '    store/ eviction/ rate-limit/ metrics/ events/',
  '  sources/            createSource (zinxhiri), SourceRegistry',
  '  catalog/            libra në Supabase (RealSubject, CatalogEditor)',
  '  openlibrary/        openlibrary.org (RealSubject)',
  '  benchmark/          ngarkesa dhe matësi',
  '  http/               rrugët Fastify (klienti)',
  'frontend/src/',
  '  routes/ features/ layout/ ui/',
])
h2('3.3 Subject dhe RealSubject')
p('Interfejsi `IDataFetcher` është kontrata që ndajnë të gjithë. `BookCatalogFetcher` pret vonesën e simuluar dhe lexon faqen nga repository-ja e Supabase. `OpenLibraryFetcher` ndërton URL-në e kërkimit dhe e kthen përgjigjen JSON në objekte të pastra; funksioni HTTP i injektohet në konstruktor, kështu që testohet pa internet.')
code([
  ...source('backend/src/proxy/IDataFetcher.ts'),
  '',
  ...source('backend/src/catalog/BookCatalogFetcher.ts', 'export class'),
], 'Listimi 1. Subject (IDataFetcher) dhe RealSubject (BookCatalogFetcher)')
h2('3.4 CacheProxy')
p('Metoda `fetch` ka katër dalje: _hit_ (hyrje e freskët), _stale_ (vlera e vjetër dhe rifreskim në sfond), _coalesced_ (kërkesë identike në rrugë) dhe _miss_ (delegim). Metoda `lookup` vendos gjendjen e hyrjes duke krahasuar kohën aktuale me `expiresAt` dhe me fundin e dritares stale. Rezultati ruhet vetëm kur thirrja ka sukses, kështu që një gabim i kalon thirrësit i pandryshuar dhe nuk ruhet kurrë.')
code([
  ...source('backend/src/proxy/CacheProxy.ts', 'async fetch(query', '  invalidate(): void'),
  '',
  ...source('backend/src/proxy/CacheProxy.ts', 'private lookup(key', 'private staleUntil('),
], 'Listimi 2. Metodat fetch dhe lookup të CacheProxy')
h2('3.5 RateLimitProxy, MetricsProxy dhe ndërtimi i zinxhirit')
p('`RateLimitProxy` përdor algoritmin _token bucket_ [15]: kova mbush tokena me një ritëm të caktuar deri në një kufi (burst); çdo thirrje merr një token, dhe kur kova është bosh, kërkesa refuzohet me gabimin `RateLimitExceededError` (HTTP 429) dhe emetohet ngjarja `THROTTLED`. `MetricsProxy` mat kohën e çdo thirrjeje dhe e ruan në `LatencyRecorder`, i cili llogarit p50, p95 dhe p99.')
code(source('backend/src/proxy/RateLimitProxy.ts', '  fetch(query: TQuery)').slice(0, -1), 'Listimi 3. RateLimitProxy: protection proxy')
p('Funksioni `createSource` i lidh të gjitha shtresat. Kjo është e vetmja pikë ku ndërtohet zinxhiri; burimi i dytë (Open Library) u shtua duke e thirrur këtë funksion me një RealSubject tjetër.')
code(source('backend/src/sources/createSource.ts', 'const origin = new MetricsProxy', '  return {'), 'Listimi 4. Ndërtimi i zinxhirit në createSource')
h2('3.6 Logimi i ngjarjeve me Observer dhe Server-Sent Events')
p(`Proxy-të emetojnë një ngjarje për çdo vendim (`+"`HIT`, `MISS`, `STALE`, `REFRESH`, `COALESCED`, `STORE`, `EXPIRED`, `EVICT`, `INVALIDATE`, `THROTTLED`, `ERROR`"+`). `+"`LoggerCacheObserver`"+` i shkruan në log, `+"`StatsCacheObserver`"+` i numëron për çdo burim, ndërsa `+"`EventHistoryCacheObserver`"+` i ruan dhe ua transmeton menjëherë abonentëve; rruga `+"`/events/stream`"+` i dërgon në shfletues si Server-Sent Events. ${figRef('log')} tregon log-un real të serverit gjatë seancës së matjeve: miss dhe hit, coalescing në Open Library, stale-while-revalidate, largimi FIFO dhe kufizimi i kërkesave.`)
figure('log', FIG('06-log-ngjarjet.png'), 'Log-u i serverit me ngjarjet e proxy-ve (ekzekutim real)')
h2('3.7 API dhe dashboard-i')
p(`Backend-i ekspozon API-në e paraqitur në ${tableRef('api')}.`)
table('api', ['Metoda', 'Rruga', 'Përshkrimi'], [
  ['GET', '`/books`, `/openlibrary/search`', 'Leximet përmes zinxhirit të proxy-ve.'],
  ['POST · DELETE', '`/books`, `/books/:id`', 'Shkrime që e invalidojnë cache-in.'],
  ['GET', '`/sources`, `/sources/:name/entries`', 'Cilësimet, statistikat, latenca dhe hyrjet aktive.'],
  ['PUT', '`/sources/:name/settings`', 'TTL, SWR, kapaciteti, strategjia, vonesa, kufiri i kërkesave.'],
  ['GET', '`/events`, `/events/stream`', 'Historia e ngjarjeve dhe transmetimi live (SSE).'],
  ['POST', '`/benchmark`', 'Ekzekuton një ngarkesë me ose pa proxy.'],
], [1500, 3500, 4360], 'API-ja e backend-it')
p(`Ndërfaqja është ndërtuar si panel kontrolli me shirit anësor, kërkim të shpejtë (⌘K) dhe temë të çelur e të errët. Faqja kryesore (${figRef('dashboard')}) tregon për të gjitha burimet numrin e kërkesave, raportin e hit-eve, thirrjet e kursyera drejt burimit, trafikun live për sekondë dhe një tabelë për çdo zinxhir.`)
figure('dashboard', FIG('08-dashboard.png'), 'Dashboard-i: treguesit live për të gjitha burimet', 430)
p(`Në **Cache Lab** (${figRef('lab')}) përdoruesi dërgon kërkime, sheh kohën e matur në shfletues, rrugën që ndoqi kërkesa, ngjarjet dhe hyrjet me shiritin e TTL-së. Butoni “Burst ×10” dërgon dhjetë kërkesa njëkohësisht për të demonstruar coalescing-un.`)
figure('lab', FIG('09-cache-lab.png'), 'Cache Lab: rruga e kërkesës, statistikat dhe kohët e përgjigjes', 460)
p(`Faqja **Proxy Chain** (${figRef('chain')}) shfaq çdo shtresë të zinxhirit me numëruesit e saj live, ndërsa faqja **Open Library** (${figRef('openLibrary')}) përdor API-në publike me kopertina librash: kërkimi i parë zgjat sekonda, përsëritja rreth një milisekondë.`)
figure('chain', FIG('10-proxy-chain.png'), 'Proxy Chain: shtresat e zinxhirit me numëruesit live', 500)
figure('openLibrary', FIG('12-open-library.png'), 'Open Library: burimi i dytë real pas të njëjtës klasë CacheProxy', 470)
p(`Në **Settings** (${figRef('settings')}) çdo parametër ndryshohet gjatë ekzekutimit: TTL, dritarja stale-while-revalidate, kapaciteti, strategjia e largimit, vonesa e simuluar dhe kufiri i kërkesave. Gjatë testimit zbuluam se Chrome i mban në pritje kërkesat GET identike për shkak të cache-it të vet, gjë që e fshihte coalescing-un; klienti HTTP përdor `+"`cache: \"no-store\"`"+`. Gjithashtu, lidhjet SSE mbyllen në ngjarjen `+"`pagehide`"+`, që të mos zënë lidhjet e kufizuara të shfletuesit.`)
figure('settings', FIG('13-settings.png'), 'Settings: konfigurimi i çdo zinxhiri gjatë ekzekutimit', 350)
h2('3.8 Testimi')
p(`Backend-i ka ${testCount} teste të automatizuara me Vitest [10], në të njëjtën strukturë si kodi (${tableRef('tests')}). Testet e proxy-ve përdorin një orë të rreme (`+"`FakeClock`"+`), kështu që skadimi, rifreskimi dhe mbushja e tokenave testohen pa pritur realisht. Testet e integrimit ngrenë një instancë të vërtetë Fastify me `+"`app.inject()`"+` dhe verifikojnë transparencën në nivel HTTP.`)
table('tests', ['Fusha', 'Çfarë verifikohet'], [
  ['CacheProxy (10)', 'Rezultat identik me burimin; miss/hit; skadimi; coalescing (10 → 1); invalidimi; mbrojtja `generation`; gabimet nuk ruhen.'],
  ['Stale-while-revalidate (5)', 'Vlera e vjetër kthehet menjëherë; një rifreskim i vetëm; gabimi në sfond nuk e prish cache-in.'],
  ['Strategjitë e largimit (6)', 'Renditja LRU, LFU dhe FIFO; ndërrimi gjatë ekzekutimit; pastrimi.'],
  ['RateLimitProxy (5)', 'Burst dhe rimbushja; 429 me `retryAfterMs`; ndryshimi i kufijve.'],
  ['MetricsProxy (5)', 'Matja e kohës, gabimet, percentilet p50/p95/p99.'],
  ['Zinxhiri (3)', 'Renditja e shtresave; hit-et nuk shpenzojnë tokena; refuzimi nuk ruhet.'],
  ['Open Library, benchmark, rrugët (17)', 'Ndërtimi i URL-së; ngarkesa e përsëritshme; konkurrenca; API-ja HTTP dhe validimi.'],
  ['Të tjera (8)', 'Çelësi, cilësimet, statistikat, CatalogEditor.'],
], [3000, 6360], 'Përmbledhja e testeve të automatizuara')
figure('tests', FIG('07-testet.png'), `Rezultati i testeve: ${testCount} nga ${testCount} kaluan`, 420)
h2('3.9 Rezultatet e matjeve')
p(`Të gjitha matjet u kryen kundrejt burimeve reale. Për katalogun e librave (vonesë e simuluar 1 500 ms), kërkesa e parë zgjati mesatarisht ${thousands(booksMiss)} ms, ndërsa përsëritjet ${decimal(booksHit, 2)} ms, pra rreth **${thousands(booksMiss / booksHit)} herë më shpejt** (${tableRef('books')}).`)
table('books', ['Kërkimi', 'Miss (ms)', 'Hit 1 (ms)', 'Hit 2 (ms)'], [
  ...measurements.books.map((row) => [row.search, thousands(row.miss), decimal(row.hit1, 2), decimal(row.hit2, 2)]),
  ['**Mesatarja**', `**${thousands(booksMiss)}**`, `**${decimal(booksHit, 2)}**`, '–'],
], [3000, 2120, 2120, 2120], 'Katalogu i librave: koha e përgjigjes me dhe pa cache')
p(`Te Open Library vonesa nuk simulohet: ajo vjen nga interneti dhe serveri i jashtëm (${tableRef('openLibrary')}). Dhjetë kërkesa paralele për të njëjtin kërkim përfunduan së bashku për ${seconds(measurements.burst.totalMs)} me një thirrje të vetme drejt openlibrary.org. Me kufirin 1 kërkesë/sekondë, nga tre kërkime të reja paralele vetëm njëri kaloi, ndërsa dy u refuzuan me 429 pa e prekur API-në.`)
table('openLibrary', ['Kërkimi', 'Miss (ms)', 'Hit (ms)'], [
  ...measurements.openLibrary.map((row) => [row.search, thousands(row.miss), decimal(row.hit, 2)]),
  ['**Mesatarja**', `**${thousands(openLibraryMiss)}**`, `**${decimal(openLibraryHit, 2)}**`],
], [3800, 2780, 2780], 'Open Library: koha e përgjigjes me dhe pa cache')
p(`Me stale-while-revalidate (TTL 2 s, dritare 20 s), kërkesa pas skadimit u kthye për ${decimal(swr.stale, 1)} ms në vend të ${thousands(swr.miss)} ms, ndërsa rifreskimi ndodhi në sfond.`)
p(`Benchmark-u dërgoi ${config.requests} kërkime me ${config.concurrency} punëtorë paralelë, mbi ${config.uniqueQueries} kërkime të ndryshme me shpërndarje Zipf (disa kërkime janë shumë më të njohura se të tjerat), një herë përmes zinxhirit dhe një herë direkt te burimi real (${tableRef('benchmark')}, ${figRef('benchmark')}).`)
table('benchmark', ['Treguesi', 'Me proxy', 'Direkt', 'Raporti'], [
  ['Koha totale', seconds(proxy.durationMs), seconds(direct.durationMs), `${decimal(direct.durationMs / proxy.durationMs, 1)}×`],
  ['Kërkesa në sekondë', decimal(proxy.throughputRps, 1), decimal(direct.throughputRps, 1), `${decimal(proxy.throughputRps / direct.throughputRps, 1)}×`],
  ['Latenca mesatare', `${thousands(proxy.latency.avgMs)} ms`, `${thousands(direct.latency.avgMs)} ms`, `${decimal(direct.latency.avgMs / proxy.latency.avgMs, 1)}×`],
  ['Mediana (p50)', `${decimal(proxy.latency.p50Ms, 2)} ms`, `${thousands(direct.latency.p50Ms)} ms`, `${thousands(direct.latency.p50Ms / proxy.latency.p50Ms)}×`],
  ['p95', `${thousands(proxy.latency.p95Ms)} ms`, `${thousands(direct.latency.p95Ms)} ms`, `${decimal(direct.latency.p95Ms / proxy.latency.p95Ms, 1)}×`],
  ['Thirrje drejt burimit', String(proxy.originCalls), String(direct.originCalls), `−${direct.originCalls - proxy.originCalls}`],
], [2900, 2160, 2160, 2140], 'Benchmark: zinxhiri i proxy-ve kundrejt thirrjes direkte')
p(`Mediana është mijëra herë më e mirë, sepse shumica e kërkesave shërbehen nga memoria (${proxy.cache.hits} hit, ${proxy.cache.coalesced} të bashkuara, ${proxy.cache.misses} miss). p95 mbetet afër burimit real, sepse 10% e kërkesave janë miss-e të pashmangshme me cache të zbrazët; ky është një përfundim i rëndësishëm: cache-i e ul koston mesatare dhe ngarkesën e burimit, por kërkesa e parë mbetet e ngadaltë.`)
figure('benchmark', FIG('11-benchmark.png'), 'Benchmark-u në dashboard: krahasimi i percentileve', 430)
h2('3.10 Kontributet e ekipit')
p('Puna u nda sipas dy pjesëve kryesore të sistemit, ndërsa vendimet e dizajnit dhe dokumentimi u bënë së bashku:')
bullets([
  '**Erind Avdiu** – backend-i: zinxhiri i proxy-ve (CacheProxy, RateLimitProxy, MetricsProxy), strategjitë e largimit, stale-while-revalidate, burimet Supabase dhe Open Library, benchmark-u, API-ja, SSE dhe testet.',
  '**Vedat Aliu** – frontend-i: dashboard-i me temë të çelur dhe të errët, Cache Lab, Proxy Chain, Benchmark, Open Library, Event stream, Settings dhe paleta e komandave.',
])

h1('4. Përfundimi')
p(`Në këtë projekt implementuam modelin Proxy në variantin Caching Proxy dhe e zgjeruam në një zinxhir me tre lloje proxy-sh mbi dy burime reale. Të gjitha kërkesat e detyrës u plotësuan: proxy-ja mbështjell një burim të ngadaltë, ruan përgjigjet sipas çelësit me TTL të konfigurueshëm, regjistron çdo hit dhe miss dhe është transparente për thirrësin. Matjet reale treguan se një hit është mijëra herë më i shpejtë se një miss, se coalescing-u i bashkon kërkesat paralele në një thirrje të vetme dhe se, në një ngarkesë realiste, zinxhiri e ul kohën totale ${decimal(direct.durationMs / proxy.durationMs, 1)} herë dhe thirrjet drejt burimit nga ${direct.originCalls} në ${proxy.originCalls}.`)
p('Gjatë punës mësuam se modeli Proxy është i thjeshtë në strukturë, por fuqia e tij vjen nga kompozimi: meqë të gjithë proxy-të ndajnë të njëjtin interfejs, mund t’i kombinojmë si blloqe ndërtimi dhe renditja e tyre ka kuptim. Mësuam gjithashtu se detajet kanë rëndësi: ora e injektueshme për testim, mbrojtja nga përgjigjet e vonuara pas invalidimit dhe ndikimi i shfletuesit (cache-i i Chrome dhe kufiri i lidhjeve) në sjelljen që shohim.')
p('Zgjidhja ka edhe kufizime. Cache-i ruhet në memorien e një procesi të vetëm, kështu që me disa instanca të serverit secila do të kishte cache-in e vet, dhe të dhënat humbin pas rinisjes. Nëse baza ndryshohet jashtë aplikacionit, të dhënat mund të jenë të vjetra deri në skadimin e TTL-së. Në të ardhmen, `ICacheStore` mund të implementohet mbi Redis pa ndryshuar `CacheProxy`, mund të shtohet invalidimi sipas etiketave dhe TTL i ndryshëm sipas llojit të kërkesës.')

h1('5. Referencat')
const references = [
  'Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). Design patterns: Elements of reusable object-oriented software. Addison-Wesley.',
  'Freeman, E., & Robson, E. (2020). Head First design patterns (2nd ed.). O’Reilly Media.',
  'Martin, R. C. (2017). Clean architecture: A craftsman’s guide to software structure and design. Prentice Hall.',
  'Fowler, M. (2002). Patterns of enterprise application architecture. Addison-Wesley.',
  'Fielding, R., Nottingham, M., & Reschke, J. (2022). HTTP caching (RFC 9111). Internet Engineering Task Force. Retrieved from [Online] https://www.rfc-editor.org/rfc/rfc9111',
  'Fastify. (2026). Fastify documentation. Retrieved from [Online] https://fastify.dev/docs/latest/',
  'Shvets, A. (2026). Proxy. Refactoring.Guru. Retrieved from [Online] https://refactoring.guru/design-patterns/proxy',
  'Supabase. (2026). Supabase documentation. Retrieved from [Online] https://supabase.com/docs',
  'TanStack. (2026). TanStack Query documentation. Retrieved from [Online] https://tanstack.com/query/latest',
  'Vitest. (2026). Vitest documentation. Retrieved from [Online] https://vitest.dev/',
  'OpenJS Foundation. (2026). The Node.js event loop. Retrieved from [Online] https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick',
  'Nottingham, M. (2010). HTTP cache-control extensions for stale content (RFC 5861). Internet Engineering Task Force. Retrieved from [Online] https://www.rfc-editor.org/rfc/rfc5861',
  'MDN Web Docs. (2026). Using server-sent events. Retrieved from [Online] https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events',
  'Internet Archive. (2026). Open Library search API. Retrieved from [Online] https://openlibrary.org/dev/docs/api/search',
  'Tanenbaum, A. S., & Wetherall, D. J. (2011). Computer networks (5th ed.). Pearson.',
]
references.forEach((reference, index) => {
  children.push(new Paragraph({ alignment: AlignmentType.LEFT, indent: { left: 440, hanging: 440 }, spacing: { after: 80 }, children: [new TextRun(`[${index + 1}]. ${reference}`)] }))
})

function tableOfContents() {
  return [
    new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Përmbajtja:', bold: true, size: 28 })] }),
    new TableOfContents('Përmbajtja', { hyperlink: true, headingStyleRange: '1-2' }),
  ]
}

function cover() {
  const center = (text, options = {}) =>
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text, ...options })] })
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  const borders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder }
  const cell = (lines, alignment) =>
    new TableCell({
      borders,
      width: { size: CONTENT_WIDTH / 2, type: WidthType.DXA },
      children: lines.map((line, index) => new Paragraph({ alignment, spacing: { after: 80 }, children: [new TextRun({ text: line, size: 24, bold: index === 0 })] })),
    })
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new ImageRun({ type: 'png', data: fs.readFileSync(FIG('ubt-logo.png')), transformation: { width: 110, height: 110 } })],
    }),
    center('University for Business and Technology', { size: 36, bold: true }),
    center('Shkenca Kompjuterike dhe Inxhinieri', { size: 28 }),
    center('MSc.', { size: 28 }),
    new Paragraph({ spacing: { before: 700 }, children: [] }),
    center('Programimi i Avancuar', { size: 40, bold: true }),
    center('-Proxy Pattern – Caching Proxy-', { size: 32, italics: true }),
    center('Zinxhir proxy-sh për burime të ngadalta të dhënash', { size: 24 }),
    new Paragraph({ spacing: { before: 1100 }, children: [] }),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [CONTENT_WIDTH / 2, CONTENT_WIDTH / 2],
      borders,
      rows: [
        new TableRow({
          children: [
            cell(['Studentët:', 'Vedat Aliu – id. 212257264', 'Erind Avdiu – id. 212255982'], AlignmentType.LEFT),
            cell(['Profesori:', 'Prof. Dr. Lavdim Halilaj'], AlignmentType.RIGHT),
          ],
        }),
      ],
    }),
    new Paragraph({ spacing: { before: 700 }, children: [] }),
    center('Dhjetor, 2026.', { size: 24 }),
  ]
}

const page = { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } }

const doc = new Document({
  creator: 'Vedat Aliu; Erind Avdiu',
  title: 'Proxy Pattern – Caching Proxy',
  description: 'Dokumentimi i projektit – Programimi i Avancuar',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: BODY }, paragraph: { spacing: { after: 100, line: 276 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true }, paragraph: { spacing: { before: 240, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 22, bold: true }, paragraph: { spacing: { before: 180, after: 80 }, keepNext: true, outlineLevel: 1 } },
      { id: 'TOC1', name: 'toc 1', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: BODY, bold: true }, paragraph: { spacing: { before: 80, after: 40 } } },
      { id: 'TOC2', name: 'toc 2', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: BODY }, paragraph: { indent: { left: 360 }, spacing: { after: 40 } } },
    ],
  },
  numbering: {
    config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }],
  },
  sections: [
    { properties: { page }, children: cover() },
    {
      properties: { page: { ...page, pageNumbers: { start: 1 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
      children: [...tableOfContents(), new Paragraph({ children: [new PageBreak()] }), ...children],
    },
  ],
})

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(OUT, buffer)
  console.log('wrote', OUT, 'figures', figureNumber, 'tables', tableNumber)
})
