const fs = require('fs')
const path = require('path')
const {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun, LevelFormat,
  Packer, PageBreak, PageNumber, Paragraph, ShadingType, Table, TableCell, TableRow,
  Tab, TabStopType, TextRun, WidthType, VerticalAlign,
} = require('docx')

const REPO = '/Users/erindavdiu/projects/proxy-patterns'
const DATA = path.join(__dirname, 'data')
const FIGURES = path.join(__dirname, '..', 'figures')
const OUT = path.join(__dirname, '..', 'Dokumentimi - Caching Proxy.docx')
const TOC_PAGES = JSON.parse(fs.readFileSync(path.join(DATA, 'toc-pages.json'), 'utf8'))

const FONT = 'Times New Roman'
const MONO = 'Courier New'
const BODY = 20
const CONTENT_WIDTH = 9360
const MAX_IMAGE_PX = 600

const children = []
const tocEntries = []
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
  tocEntries.push({ level: 1, text })
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] }))
}

function h2(text) {
  tocEntries.push({ level: 2, text })
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] }))
}

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

function figure(file, caption, widthPx = MAX_IMAGE_PX) {
  figureNumber += 1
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

function table(headers, rows, widths, caption) {
  tableNumber += 1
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

const results = fs.readFileSync(path.join(DATA, 'results.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(','))
const ms = (seconds) => (Number(seconds) * 1000)
const avg = (values) => values.reduce((a, b) => a + b, 0) / values.length
const missAvg = avg(results.map((r) => ms(r[1])))
const hitAvg = avg(results.flatMap((r) => [ms(r[2]), ms(r[3])]))
const speedup = Math.round(missAvg / hitAvg)
const fmt = (value, digits) => value.toFixed(digits).replace('.', ',')

h1('1. Hyrje')
h2('1.1 Hyrje në projekt')
p('Aplikacionet e sotme rrallë punojnë vetëm me të dhënat e tyre. Ato marrin informacion nga baza të dhënash në cloud, shërbime të jashtme dhe API të palëve të treta. Këto burime shpesh janë të ngadalta, kushtojnë për çdo kërkesë ose kanë kufizime në numrin e thirrjeve. Kur i njëjti informacion kërkohet vazhdimisht, sistemi humb kohë dhe burime duke e pyetur sërish burimin për një përgjigje që e ka marrë vetëm pak sekonda më parë.')
p('Ky projekt e trajton këtë problem përmes modelit të dizajnit **Proxy**, konkretisht variantit **Caching Proxy** [1][2]. Kemi ndërtuar një `CacheProxy` që qëndron para një `DataFetcher`-i të ngadaltë: një katalogu librash të ruajtur në Supabase PostgreSQL, të cilit i shtohet një vonesë e simuluar. Proxy-ja i ruan përgjigjet sipas çelësit të kërkesës për një kohë të konfigurueshme (TTL), regjistron çdo _hit_ dhe _miss_ dhe është plotësisht transparente për thirrësin: kodi që e përdor nuk e di nëse po komunikon me burimin real apo me proxy-n.')
p('Për ta bërë sjelljen e modelit të dukshme gjatë prezantimit, projekti përfshin edhe një ndërfaqe web, **Cache Lab**, e cila shfaq në kohë reale statistikat, ngjarjet e cache-it, hyrjet aktive me kohën e mbetur dhe kohën e përgjigjes për çdo kërkesë, si dhe një faqe katalogu ku mund të shtohen dhe fshihen libra.')
h2('1.2 Përshkrimi i problemit')
p('Kërkesa e detyrës është: “Një CacheProxy që mbështjell një DataFetcher të ngadaltë (vonesa simulohet me time.sleep). Përgjigjet ruhen sipas çelësit të kërkesës me TTL të konfigurueshëm. Hit-et dhe miss-et regjistrohen; sjellja duhet të jetë transparente për thirrësin.”')
p('Në implementimin tonë, çdo kërkim në katalog kalon nëpër një vonesë të simuluar prej 1,5 sekondash dhe pastaj nëpër një thirrje reale në rrjet drejt Supabase. Nëse dhjetë përdorues kërkojnë të njëjtin autor brenda pak sekondash, pa proxy do të kishim dhjetë thirrje të ngadalta drejt bazës së të dhënave; me proxy kemi vetëm një. Nga kjo rrjedhin kërkesat konkrete të sistemit:')
bullets([
  '**Ruajtja sipas çelësit** – dy kërkesa me të njëjtët parametra duhet të marrin të njëjtin çelës, pavarësisht renditjes së parametrave.',
  '**TTL i konfigurueshëm** – çdo hyrje skadon pas një kohe të caktuar, e cila mund të ndryshohet pa rinisur serverin.',
  '**Logimi i hit/miss** – çdo vendim i proxy-t regjistrohet në log dhe në statistika.',
  '**Transparenca** – proxy-ja ka të njëjtin interfejs dhe të njëjtin tip rezultati si burimi real, dhe nuk i fsheh gabimet.',
])
p('Detyra përmend `time.sleep` nga Python. Projekti është ndërtuar në TypeScript mbi Node.js, i cili ekzekuton kodin në një thread të vetëm me event loop [11]. Një pritje bllokuese do ta ngrinte të gjithë serverin, prandaj vonesa simulohet me `await sleep(ms)`, një funksion asinkron i bazuar në `setTimeout`. Efekti për thirrësin është i njëjtë: kërkesa vonohet, por serveri vazhdon t’u shërbejë kërkesave të tjera.')
h2('1.3 Objektivat')
p('Objektivat kryesore të projektit janë:')
bullets([
  'Të implementojmë modelin Proxy sipas përkufizimit klasik [1], me role të ndara qartë: Subject, RealSubject, Proxy dhe Client.',
  'Të ndërtojmë një cache me TTL, çelës stabil dhe kufi kapaciteti me largimin e hyrjes më pak të përdorur (LRU).',
  'Të shmangim kërkesat e dyfishta paralele drejt burimit të ngadaltë (request coalescing).',
  'Të sigurojmë që cache-i invalidohet sa herë që të dhënat ndryshojnë.',
  'Të regjistrojmë hit-et dhe miss-et dhe të mbledhim statistika përmes modelit Observer.',
  'Të verifikojmë sjelljen me teste të automatizuara dhe të masim përfitimin real në performancë.',
  'Të ofrojmë një ndërfaqe vizuale që e bën modelin të kuptueshëm gjatë demonstrimit.',
])

h1('2. Përshkrimi i zgjidhjes dhe arkitektura')
h2('2.1 Modeli Proxy')
p('Proxy është një model strukturor dizajni që ofron një zëvendësues për një objekt tjetër, me qëllim që të kontrollojë qasjen në të [1]. Klienti punon me një interfejs të përbashkët dhe nuk e di nëse pas tij qëndron objekti real apo zëvendësuesi. Proxy-ja mban një referencë te objekti real dhe mund të shtojë sjellje para ose pas delegimit, si kontroll qasjeje, inicializim të vonuar ose ruajtje të rezultateve [7].')
p('Literatura dallon disa lloje proxy-sh: _remote proxy_ (përfaqëson një objekt në një proces tjetër), _virtual proxy_ (e shtyn krijimin e një objekti të shtrenjtë), _protection proxy_ (kontrollon të drejtat e qasjes) dhe _caching proxy_ (ruan rezultatet e operacioneve të shtrenjta) [1][2]. Projekti ynë është një caching proxy. Ndryshe nga modeli Decorator, i cili ka strukturë të ngjashme, qëllimi i proxy-t nuk është të shtojë funksionalitet të ri biznesi, por të kontrollojë kur dhe sa shpesh thirret objekti real [2]. Tabela 1 tregon si janë shpërndarë rolet në kod.')
table(['Roli', 'Klasa në projekt', 'Përgjegjësia'], [
  ['Subject', '`IDataFetcher<TQuery, TResult>`', 'Përcakton metodën e vetme `fetch(query)`.'],
  ['RealSubject', '`BookCatalogFetcher`', 'Pret vonesën e simuluar dhe lexon faqen e librave nga Supabase.'],
  ['Proxy', '`CacheProxy<TQuery, TResult>`', 'Kontrollon cache-in dhe delegon te RealSubject vetëm kur është e nevojshme.'],
  ['Client', '`bookRoutes`', 'Thërret `fetch()` pa e ditur se ka një proxy në mes.'],
], [1700, 3300, 4360], 'Rolet e modelit Proxy në projekt')
h2('2.2 Caching Proxy, TTL dhe çelësi i kërkesës')
p('**Çelësi i kërkesës.** Funksioni `buildCacheKey(namespace, query)` i rendit fushat e kërkesës sipas emrit, i injoron vlerat bosh dhe krijon një tekst të qëndrueshëm, p.sh. `books:page=1&pageSize=10&search=tolkien`. Renditja garanton që `{ page: 1, search: "tolkien" }` dhe `{ search: "tolkien", page: 1 }` të japin të njëjtin çelës. Para kësaj, shtresa HTTP e pastron kërkimin nga hapësirat, kështu që “ tolkien ” dhe “tolkien” përdorin të njëjtën hyrje.')
p('**Koha e jetës (TTL).** Çdo hyrje ruan kohën e ruajtjes `storedAt` dhe kohën e skadimit `expiresAt = storedAt + TTL`. Gjatë leximit, nëse `expiresAt <= now`, hyrja fshihet, emetohet ngjarja `EXPIRED` dhe kërkesa trajtohet si _miss_. TTL lexohet nga variabla `CACHE_TTL_MS` dhe mund të ndryshohet gjatë ekzekutimit përmes `PUT /cache/settings`; vlera e re aplikohet për hyrjet që ruhen pas ndryshimit. Ky është i njëjti kompromis mes freskisë dhe shpejtësisë që përshkruan edhe standardi i caching-ut në HTTP [5].')
p('**Kapaciteti dhe LRU.** Cache-i ka një numër maksimal hyrjesh (`CACHE_MAX_ENTRIES`). Ruajtja bazohet në një `Map` të JavaScript, i cili ruan renditjen e futjes. Çdo lexim e zhvendos hyrjen në fund të listës; kur kapaciteti tejkalohet, largohet hyrja e parë, pra ajo më pak e përdorur, dhe emetohet ngjarja `EVICT`.')
h2('2.3 Arkitektura e sistemit')
p('Sistemi përbëhet nga një frontend React dhe një backend Fastify që komunikojnë përmes HTTP (Figura 1). Backend-i është i ndarë në katër dosje sipas rolit që luajnë në model: `proxy/` përmban vetë modelin dhe nuk di asgjë për librat; `catalog/` përmban burimin e ngadaltë (RealSubject) dhe logjikën e shkrimit; `http/` përmban rrugët (routes) që luajnë rolin e klientit; `shared/` përmban ndihmës të përbashkët si ora dhe pritja. Të gjitha objektet krijohen dhe lidhen në një vend të vetëm, `main.ts`, që njihet si _composition root_ [3][4].')
figure(FIG('01-arkitektura.png'), 'Arkitektura e sistemit dhe rrjedha e të dhënave')
p('Leximet (`GET /books`) kalojnë gjithmonë nëpër `CacheProxy`, ndërsa thirrja drejt `BookCatalogFetcher` ndodh vetëm në rast _miss_. Shkrimet (`POST` dhe `DELETE /books`) kalojnë nëpër `CatalogEditor`, i cili pas çdo shkrimi të suksesshëm e invalidon cache-in. Proxy-ja njofton tre vëzhgues (observers) për çdo ngjarje, ndërsa `cacheRoutes` i ekspozon statistikat dhe ngjarjet për dashboard-in.')
h2('2.4 Diagrami i klasave')
p('Figura 2 paraqet diagramin UML të klasave. Pika kryesore është se si `CacheProxy` ashtu edhe `BookCatalogFetcher` e implementojnë të njëjtin interfejs `IDataFetcher`; kjo i bën ata të zëvendësueshëm për klientin. `CacheProxy` është gjenerik (`<TQuery, TResult>`) dhe varet vetëm nga abstraksione: `ICacheStore` për ruajtjen, `ICacheObserver` për njoftimet dhe `IClock` për kohën.')
figure(FIG('02-diagrami-i-klasave.png'), 'Diagrami i klasave (UML)')
h2('2.5 Rrjedha e kërkesës: miss, hit dhe coalescing')
p('Figura 3 tregon rastin _miss_. Proxy-ja ndërton çelësin, kontrollon ruajtjen dhe nuk gjen hyrje, njofton vëzhguesit me `MISS`, regjistron kërkesën në hartën `inFlight` dhe e delegon te `BookCatalogFetcher`. Pas vonesës dhe leximit nga Supabase, rezultati ruhet me `expiresAt = now + TTL`, emetohet `STORE` me kohëzgjatjen e matur dhe klientit i kthehet i njëjti objekt `BookPage` që do ta kthente edhe burimi real.')
figure(FIG('03-sekuenca-miss.png'), 'Diagrami i sekuencës për rastin miss', 520)
p('Figura 4 tregon dy rastet e tjera. Në rastin _hit_, hyrja ekziston dhe nuk ka skaduar, kështu që vlera kthehet menjëherë, pa prekur burimin e ngadaltë. Në rastin _coalescing_, një klient i dytë kërkon të njëjtin çelës ndërsa kërkesa e parë është ende në rrugë. Në vend që të nisë një thirrje të dytë, proxy-ja i kthen të njëjtin `Promise` nga harta `inFlight`. Kështu, edhe nëse dhjetë përdorues kërkojnë njëkohësisht, baza e të dhënave thirret vetëm një herë. Ky problem njihet si _cache stampede_.')
figure(FIG('04-sekuenca-hit-coalescing.png'), 'Diagrami i sekuencës për hit dhe coalescing', 520)
p('Një rast më delikat është kur cache-i invalidohet ndërsa një kërkesë e ngadaltë është ende në rrugë. Pa mbrojtje, përgjigja e vjetër do të ruhej pas invalidimit dhe do të shërbehej si e freskët. Proxy-ja mban një numërues `generation` që rritet në çdo invalidim; një përgjigje ruhet vetëm nëse numëruesi nuk ka ndryshuar që nga fillimi i kërkesës.')
h2('2.6 Parimet e dizajnit')
p('Zgjidhja ndjek parimet SOLID [3] dhe disa modele ndihmëse:')
bullets([
  '**Single Responsibility** – çdo klasë ka një detyrë: `InMemoryCacheStore` ruan, `CacheProxy` vendos, `StatsCacheObserver` numëron, `LoggerCacheObserver` logon.',
  '**Open/Closed** – `CacheProxy` është gjenerik; një burim i ri i ngadaltë mund të vendoset pas tij pa ndryshuar asnjë rresht në dosjen `proxy/`.',
  '**Liskov Substitution** – proxy-ja mund të zëvendësojë burimin real kudo, sepse kthen të njëjtin tip dhe i përcjell gabimet pa i ndryshuar.',
  '**Interface Segregation** – `CatalogEditor` varet vetëm nga `ICacheInvalidator` (një metodë), jo nga i gjithë proxy-ja.',
  '**Dependency Inversion** – klasat varen nga interfejse; implementimet konkrete zgjidhen vetëm në `main.ts` përmes injektimit në konstruktor.',
  '**Observer** – proxy-ja nuk di si logohen apo numërohen ngjarjet; ajo vetëm i njofton vëzhguesit e regjistruar [1].',
])

h1('3. Implementimi')
h2('3.1 Teknologjitë e përdorura')
p('Projekti është zhvilluar me teknologjitë e paraqitura në Tabelën 2. Gjuha e përbashkët për backend dhe frontend është TypeScript, gjë që lejon tipe të sakta nga baza e të dhënave deri te ndërfaqja.')
table(['Teknologjia', 'Roli në projekt'], [
  ['TypeScript 5 / Node.js 24', 'Gjuha dhe mjedisi i ekzekutimit për backend-in.'],
  ['Fastify 5 [6]', 'Serveri HTTP, rrugët dhe validimi i hyrjeve me JSON Schema.'],
  ['Supabase PostgreSQL [8]', 'Baza e të dhënave e katalogut të librave (tabela `books`).'],
  ['React 19, TanStack Start, Router dhe Query [9]', 'Ndërfaqja web, navigimi dhe marrja e të dhënave me rifreskim të vazhdueshëm.'],
  ['Tailwind CSS 4', 'Stilimi i ndërfaqes.'],
  ['Vitest 3 [10]', 'Testet e njësive dhe testet e integrimit për backend-in.'],
], [3600, 5760], 'Teknologjitë e përdorura')
h2('3.2 Struktura e projektit')
p('Struktura e dosjeve pasqyron rolet e modelit, kështu që vetë emrat e dosjeve e shpjegojnë dizajnin. Testet pasqyrojnë të njëjtën strukturë.')
code([
  'backend/src/',
  '  main.ts                composition root: krijon dhe lidh të gjitha objektet',
  '  proxy/                 modeli Proxy, i pavarur nga librat',
  '    IDataFetcher.ts      Subject',
  '    CacheProxy.ts        Proxy',
  '    cacheKey.ts          çelësi i qëndrueshëm i kërkesës',
  '    CacheSettings.ts     TTL dhe kapaciteti',
  '    store/               ICacheStore, InMemoryCacheStore (LRU)',
  '    events/              CacheEvent dhe vëzhguesit',
  '  catalog/               RealSubject dhe domeni i librave',
  '  http/                  bookRoutes, cacheRoutes',
  '  shared/                IClock, SystemClock, sleep',
  'backend/test/            proxy/, catalog/, http/',
  'frontend/src/',
  '  routes/                / (Cache Lab) dhe /books (Katalogu)',
  '  features/cache, books  API, hooks dhe komponentë sipas veçorisë',
  '  ui/                    komponentët bazë të ndërfaqes',
])
h2('3.3 Subject dhe RealSubject')
p('Interfejsi `IDataFetcher` është kontrata që ndajnë burimi real dhe proxy-ja. `BookCatalogFetcher` e implementon atë: fillimisht pret vonesën e simuluar dhe pastaj lexon faqen e kërkuar nga repository-ja e Supabase. Vonesa është e konfigurueshme gjatë ekzekutimit përmes klasës `SimulatedLatency`.')
code([
  ...source('backend/src/proxy/IDataFetcher.ts'),
  '',
  ...source('backend/src/catalog/BookCatalogFetcher.ts', 'export class'),
], 'Listimi 1. Subject (IDataFetcher) dhe RealSubject (BookCatalogFetcher)')
h2('3.4 CacheProxy')
p('Metoda `fetch` është zemra e modelit. Ajo ka katër dalje të mundshme: _hit_ (hyrje e freskët), _coalesced_ (kërkesë identike në rrugë), _miss_ (delegim te burimi real) dhe, brenda `readFresh`, _expired_ (hyrje e skaduar që fshihet). Vëmendje meriton mënyra si trajtohen gabimet: rezultati ruhet vetëm brenda `.then()`, kështu që një gabim nga burimi real i kalon thirrësit i pandryshuar dhe nuk ruhet kurrë në cache. Blloku `.finally()` e heq kërkesën nga `inFlight` në çdo rast.')
code([
  ...source('backend/src/proxy/CacheProxy.ts', 'async fetch(query', '  invalidate(): void'),
  '',
  ...source('backend/src/proxy/CacheProxy.ts', 'private loadFromRealFetcher', 'private save('),
], 'Listimi 2. Metodat fetch dhe loadFromRealFetcher të CacheProxy')
h2('3.5 Invalidimi pas shkrimeve')
p('Kur një libër shtohet ose fshihet, rezultatet e ruajtura nuk janë më të sakta. Klasa `CatalogEditor` e zgjidh këtë në një vend të vetëm: pas çdo shkrimi të suksesshëm thërret `invalidate()`. Ajo varet vetëm nga interfejsi `ICacheInvalidator`, jo nga `CacheProxy`. Validimi i të dhënave hyrëse bëhet nga Fastify me JSON Schema, ndërsa një ISBN e dyfishtë kthen përgjigjen `409 Conflict`.')
code(source('backend/src/catalog/CatalogEditor.ts', 'export class'), 'Listimi 3. CatalogEditor invalidon cache-in pas shkrimeve')
h2('3.6 Logimi i hit/miss me Observer')
p('Proxy-ja emeton një ngjarje (`HIT`, `MISS`, `COALESCED`, `STORE`, `EXPIRED`, `EVICT`, `INVALIDATE`) për çdo vendim dhe ua dërgon atë të gjithë vëzhguesve. `LoggerCacheObserver` e shkruan ngjarjen në log-un e serverit, `StatsCacheObserver` numëron ngjarjet dhe llogarit raportin e hit-eve dhe koston mesatare të një miss-i, ndërsa `EventHistoryCacheObserver` ruan 100 ngjarjet e fundit për dashboard-in. Figura 5 tregon log-un real të serverit gjatë një seance matjeje: një miss i ndjekur nga hit-e, dhjetë kërkesa paralele ku nëntë bashkohen me të parën, dhe një hyrje që skadon pas TTL-së.')
figure(FIG('05-log-hit-miss.png'), 'Log-u i serverit me ngjarjet e cache-it (ekzekutim real)')
h2('3.7 API dhe ndërfaqja Cache Lab')
p('Backend-i ekspozon API-në e paraqitur në Tabelën 3. Rruga e librave përdor proxy-n, ndërsa rrugët e cache-it përdoren nga dashboard-i për monitorim dhe konfigurim.')
table(['Metoda', 'Rruga', 'Përshkrimi'], [
  ['GET', '`/books?search=&page=&pageSize=`', 'Liston librat përmes CacheProxy.'],
  ['POST', '`/books`', 'Shton një libër dhe invalidon cache-in.'],
  ['DELETE', '`/books/:id`', 'Fshin një libër dhe invalidon cache-in.'],
  ['GET', '`/cache`', 'Konfigurimi aktual dhe statistikat.'],
  ['GET', '`/cache/entries`', 'Hyrjet aktive me kohën e mbetur të TTL-së.'],
  ['GET', '`/cache/events?after=<id>`', 'Ngjarjet e fundit të cache-it.'],
  ['PUT', '`/cache/settings`', 'Ndryshon TTL-në, kapacitetin dhe vonesën.'],
  ['DELETE', '`/cache`, `/cache/stats`', 'Pastron cache-in ose rivendos statistikat.'],
], [1200, 3600, 4560], 'API-ja e backend-it')
p('Faqja **Cache Lab** (Figura 6) e bën modelin të dukshëm. Karta “Request path” ndriçon rrugën e kërkesës së fundit: në rast hit-i, `DataFetcher` mbetet i shuar. Karta e statistikave tregon raportin e hit-eve, numrin e hit-eve, miss-eve dhe kërkesave të bashkuara. Në “Playground” përdoruesi dërgon kërkime dhe sheh kohën e matur në shfletues, ndërsa butoni “Burst ×10” dërgon dhjetë kërkesa njëkohësisht për të demonstruar coalescing-un. Grafiku i kohëve të përgjigjes, log-u i ngjarjeve dhe lista e hyrjeve me shiritin e TTL-së rifreskohen çdo sekondë, dhe konfigurimi mund të ndryshohet pa rinisur serverin.')
figure(FIG('06-cache-lab.png'), 'Ndërfaqja Cache Lab pas një seance demonstrimi me të dhëna reale', 430)
p('Gjatë testimit në shfletues zbuluam se Chrome i mban në pritje kërkesat GET identike derisa të përfundojë e para, për shkak të cache-it të vet HTTP. Kjo e fshihte coalescing-un në server, prandaj klienti HTTP i frontend-it përdor `cache: "no-store"`. Për më tepër, shfletuesi hap deri në gjashtë lidhje njëkohësisht drejt të njëjtit server, kështu që një “Burst ×10” jep zakonisht 1 miss, 5 kërkesa të bashkuara dhe 4 hit-e, ndërsa me `curl` të dhjetë kërkesat arrijnë njëkohësisht (1 miss dhe 9 të bashkuara). Faqja e katalogut (Figura 7) tregon kohën e përgjigjes për çdo faqe dhe lejon shtimin dhe fshirjen e librave, të cilat e invalidojnë cache-in.')
figure(FIG('07-katalogu.png'), 'Faqja e katalogut: lista e librave nga Supabase, kërkimi dhe koha e përgjigjes', 480)
h2('3.8 Testimi')
p('Backend-i ka 20 teste të automatizuara me Vitest [10], të organizuara në të njëjtën strukturë si kodi (Tabela 4). Testet e proxy-t përdorin një orë të rreme (`FakeClock`), kështu që skadimi i TTL-së testohet pa pritur realisht, dhe një burim të rremë që numëron thirrjet. Testet e integrimit ngrenë një instancë të vërtetë Fastify me `app.inject()` dhe verifikojnë transparencën në nivel HTTP: kërkesa e dytë identike kthen të njëjtën përgjigje pa e prekur repository-në.')
table(['Skedari i testeve', 'Çfarë verifikohet'], [
  ['`proxy/CacheProxy.test.ts` (10)', 'Rezultat identik me burimin real; miss pastaj hit; çelësa të ndarë; skadimi i TTL-së; coalescing (10 thirrje → 1); invalidimi; mosruajtja e përgjigjeve të vjetra pas invalidimit; largimi LRU; gabimet nuk ruhen; ndryshimi i TTL-së.'],
  ['`proxy/cacheKey.test.ts` (2)', 'Çelësi nuk varet nga renditja; vlerat bosh injorohen.'],
  ['`proxy/CacheSettings.test.ts` (2)', 'Vlerat e paracaktuara dhe kufizimi i vlerave në interval të sigurt.'],
  ['`proxy/StatsCacheObserver.test.ts` (1)', 'Llogaritja e raportit të hit-eve dhe e kostos mesatare të miss-it.'],
  ['`catalog/CatalogEditor.test.ts` (2)', 'Invalidimi pas shtimit; asnjë invalidim kur nuk fshihet asgjë.'],
  ['`http/bookRoutes.test.ts` (3)', 'Transparenca në HTTP; libri i ri shfaqet menjëherë; hyrja e pavlefshme kthen 400.'],
], [3300, 6060], 'Përmbledhja e testeve të automatizuara')
figure(FIG('08-testet.png'), 'Rezultati i ekzekutimit të testeve: 20 nga 20 kaluan', 360)
h2('3.9 Rezultatet e matjeve')
const latencyFigure = figureNumber + 1
p(`Matjet u kryen kundrejt bazës reale të të dhënave në Supabase, me vonesë të simuluar prej 1 500 ms dhe TTL prej 30 sekondash. Për secilin kërkim u mat koha e kërkesës së parë (miss) dhe e dy kërkesave të menjëhershme pas saj (hit), si kohë totale e kërkesës HTTP nga ana e klientit (Tabela 5).`)

p(`Një kërkesë që shërbehet nga cache-i është mesatarisht rreth **${speedup.toLocaleString('de-DE')} herë më e shpejtë** se një kërkesë që shkon deri te baza e të dhënave. Dhjetë kërkesa paralele për të njëjtin kërkim përfunduan së bashku për 1,77 sekonda me vetëm një thirrje drejt Supabase, në vend të dhjetë. Pas skadimit të TTL-së, kërkesa e radhës u trajtua si miss dhe zgjati 1,73 sekonda, gjë që konfirmon se të dhënat e vjetra nuk shërbehen pas kohës së caktuar. Figura ${latencyFigure} tregon të njëjtin model në ndërfaqe: shtyllat e verdha janë miss-e afër vijës së vonesës së simuluar, ndërsa shtyllat e gjelbra janë hit-e pothuajse të padukshme.`)
table(['Kërkimi', 'Miss (ms)', 'Hit 1 (ms)', 'Hit 2 (ms)'], [
  ...results.map((r) => [r[0], fmt(ms(r[1]), 0), fmt(ms(r[2]), 2), fmt(ms(r[3]), 2)]),
  ['**Mesatarja**', `**${fmt(missAvg, 0)}**`, `**${fmt(hitAvg, 2)}**`, '–'],
], [3000, 2120, 2120, 2120], 'Koha e përgjigjes me dhe pa cache (matje reale)')
figure(FIG('09-kohet-e-pergjigjes.png'), 'Kohët e përgjigjes të matura në shfletues: miss (e verdhë) dhe hit (e gjelbër)', 430)

h2('3.10 Kontributet e ekipit')
p('Puna u nda sipas dy pjesëve kryesore të sistemit, ndërsa vendimet e dizajnit dhe dokumentimi u bënë së bashku:')
bullets([
  '**Erind Avdiu** – backend-i: modeli `CacheProxy` me TTL, LRU, coalescing dhe invalidim, vëzhguesit, katalogu me Supabase, API-ja dhe testet e automatizuara.',
  '**Vedat Aliu** – frontend-i: ndërfaqja Cache Lab, faqja e katalogut, komponentët bazë të ndërfaqes dhe lidhja me API-në.',
])

h1('4. Përfundimi')
p('Në këtë projekt implementuam modelin Proxy në variantin Caching Proxy dhe e integruam në një aplikacion real me bazë të dhënash në cloud. Të gjitha kërkesat e detyrës u plotësuan: proxy-ja mbështjell një burim të ngadaltë, ruan përgjigjet sipas çelësit të kërkesës me TTL të konfigurueshëm, regjistron çdo hit dhe miss dhe është transparente për thirrësin, sepse ndan të njëjtin interfejs dhe të njëjtin tip rezultati me burimin real. Matjet reale treguan se një hit është mbi një mijë herë më i shpejtë se një miss, ndërsa coalescing-u i zvogëlon dhjetë thirrje paralele në një të vetme.')
p('Gjatë punës mësuam se modeli Proxy është i thjeshtë në strukturë, por detajet e tij kanë rëndësi. Skadimi i saktë kërkon një orë të injektueshme për të qenë i testueshëm, invalidimi kërkon mbrojtje nga përgjigjet e vonuara, dhe edhe shfletuesi mund të ndikojë në sjelljen e cache-it, siç e pamë me cache-in e Chrome. Ndarja e kodit sipas roleve të modelit dhe injektimi i varësive e bënë sistemin të lehtë për t’u kuptuar, testuar dhe zgjeruar.')
p('Zgjidhja ka edhe kufizime. Cache-i ruhet në memorien e një procesi të vetëm, kështu që me disa instanca të serverit secila do të kishte cache-in e vet, dhe të dhënat humbin pas rinisjes. Po ashtu, nëse baza ndryshohet jashtë aplikacionit, të dhënat mund të jenë të vjetra deri në skadimin e TTL-së. Në të ardhmen, këto mund të zgjidhen duke implementuar `ICacheStore` mbi Redis, pa ndryshuar `CacheProxy`, si dhe duke shtuar strategjinë _stale-while-revalidate_ dhe TTL të ndryshëm sipas llojit të kërkesës [5].')

h1('5. Referencat')
const refs = [
  '[1]. Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). Design patterns: Elements of reusable object-oriented software. Addison-Wesley.',
  '[2]. Freeman, E., & Robson, E. (2020). Head First design patterns (2nd ed.). O’Reilly Media.',
  '[3]. Martin, R. C. (2017). Clean architecture: A craftsman’s guide to software structure and design. Prentice Hall.',
  '[4]. Fowler, M. (2002). Patterns of enterprise application architecture. Addison-Wesley.',
  '[5]. Fielding, R., Nottingham, M., & Reschke, J. (2022). HTTP caching (RFC 9111). Internet Engineering Task Force. Retrieved from [Online] https://www.rfc-editor.org/rfc/rfc9111',
  '[6]. Fastify. (2026). Fastify documentation. Retrieved from [Online] https://fastify.dev/docs/latest/',
  '[7]. Shvets, A. (2026). Proxy. Refactoring.Guru. Retrieved from [Online] https://refactoring.guru/design-patterns/proxy',
  '[8]. Supabase. (2026). Supabase documentation. Retrieved from [Online] https://supabase.com/docs',
  '[9]. TanStack. (2026). TanStack Query documentation. Retrieved from [Online] https://tanstack.com/query/latest',
  '[10]. Vitest. (2026). Vitest documentation. Retrieved from [Online] https://vitest.dev/',
  '[11]. OpenJS Foundation. (2026). The Node.js event loop. Retrieved from [Online] https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick',
]
for (const ref of refs) {
  children.push(new Paragraph({ alignment: AlignmentType.LEFT, indent: { left: 440, hanging: 440 }, spacing: { after: 80 }, children: [new TextRun(ref)] }))
}

function tocParagraphs() {
  const items = [new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Përmbajtja:', bold: true, size: 28 })] })]
  for (const entry of tocEntries) {
    const pageNo = TOC_PAGES[entry.text] ?? '0'
    items.push(new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_WIDTH, leader: 'dot' }],
      indent: { left: entry.level === 2 ? 360 : 0 },
      spacing: { after: entry.level === 1 ? 80 : 40, before: entry.level === 1 ? 80 : 0 },
      children: [new TextRun({ text: entry.text, bold: entry.level === 1 }), new TextRun({ children: [new Tab(), String(pageNo)], bold: entry.level === 1 })],
    }))
  }
  return items
}

function cover() {
  const center = (text, options = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text, ...options })] })
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  const borders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder }
  const cell = (lines, alignment) => new TableCell({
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
    center('Ruajtja e përkohshme e përgjigjeve për një burim të ngadaltë të dhënash', { size: 24 }),
    new Paragraph({ spacing: { before: 1100 }, children: [] }),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [CONTENT_WIDTH / 2, CONTENT_WIDTH / 2],
      borders,
      rows: [new TableRow({ children: [
        cell(['Studentët:', 'Vedat Aliu – id. 212257264', 'Erind Avdiu – id. 212255982'], AlignmentType.LEFT),
        cell(['Profesori:', 'Prof. Dr. Lavdim Halilaj'], AlignmentType.RIGHT),
      ] })],
    }),
    new Paragraph({ spacing: { before: 700 }, children: [] }),
    center('Dhjetor, 2026.', { size: 24 }),
  ]
}

const doc = new Document({
  creator: 'Vedat Aliu; Erind Avdiu',
  title: 'Proxy Pattern – Caching Proxy',
  description: 'Dokumentimi i projektit – Programimi i Avancuar',
  styles: {
    default: { document: { run: { font: FONT, size: BODY }, paragraph: { spacing: { after: 100, line: 276 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true }, paragraph: { spacing: { before: 240, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 22, bold: true }, paragraph: { spacing: { before: 180, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }],
  },
  sections: [
    {
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
      children: cover(),
    },
    {
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 }, pageNumbers: { start: 1 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
      children: [...tocParagraphs(), new Paragraph({ children: [new PageBreak()] }), ...children],
    },
  ],
})

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(OUT, buffer)
  console.log('wrote', OUT, 'figures', figureNumber, 'tables', tableNumber)
})
