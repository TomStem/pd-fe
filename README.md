# Pour Decisions

Website van de whiskyclub Pour Decisions: proeverijen, whiskyreizen en alles eromheen (landen, regio's, distilleries, whisky's met proefnotities). Puur informatief: geen aanmelding, betalingen, inlog of formulieren. Taal van de site: Nederlands.

## Stack

- Nuxt 4 (Vue 3, Nitro) + TypeScript, Tailwind CSS v4, `@nuxt/image`, `@nuxt/fonts` (Fraunces + Inter), `@nuxtjs/sitemap`
- Contentful als headless CMS (`contentful` SDK, rich text server-side naar HTML)
- MapLibre GL voor kaarten (OpenStreetMap-rastertegels, geen API-key)
- Vitest voor unit tests, ESLint via `@nuxt/eslint`
- **Node 22.12+ vereist** (`.nvmrc` = 24). Nuxt 4 draait niet op Node 20.10: de Nuxt CLI gebruikt `util.styleText` (Node 20.12+) en Nuxt vereist 20.19+/22.12+.

## Lokaal draaien

```bash
nvm use            # Node 24
npm install
npm run dev        # http://localhost:3000
```

Zonder Contentful-gegevens gebruikt de site automatisch de voorbeeldcontent in `content/fixtures/*.json`.

| Script | Doel |
| --- | --- |
| `npm run dev` / `build` / `preview` | ontwikkelen, bouwen, build bekijken |
| `npm run lint` | ESLint |
| `npm run typecheck` | `nuxt typecheck` (vue-tsc) |
| `npm test` | Vitest |

## Omgevingsvariabelen

Zie `.env.example`. Tokens zijn alleen server-side (privé `runtimeConfig`), nooit committen.

| Variabele | Omschrijving |
| --- | --- |
| `NUXT_PUBLIC_SITE_URL` | publieke URL (canonical, sitemap, Open Graph) |
| `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ENVIRONMENT` | space en environment (standaard `master`) |
| `CONTENTFUL_DELIVERY_TOKEN` | Content Delivery API-token (gepubliceerde content) |
| `CONTENTFUL_PREVIEW_TOKEN` + `CONTENTFUL_USE_PREVIEW=true` | concepten bekijken via de Preview API |

Staan `CONTENTFUL_SPACE_ID` en een token niet beide ingesteld, dan worden de fixtures getoond.

## Contentful koppelen

De site past zich aan jouw bestaande content models aan; de site maakt of wijzigt niets in Contentful (alleen de read-only Delivery/Preview API).

1. Maak in je space (*Settings → API keys*) een Delivery- en Preview-token. De site leest de default locale (nu `en-US`).
2. Kopieer `.env.example` naar `.env` en vul `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ENVIRONMENT`, `CONTENTFUL_DELIVERY_TOKEN` (en optioneel `CONTENTFUL_PREVIEW_TOKEN`) in.
3. Start de site opnieuw: de content komt nu uit Contentful. Zonder afbeelding toont de site een kleurverloop.
4. Webhook: *Settings → Webhooks → Add webhook*, URL = de Netlify build hook (zie hieronder), trigger op *Publish* en *Unpublish* van Entry en Asset. Zo staat gepubliceerde content binnen een paar minuten live.

De site vraagt eerst de beschikbare content types op en leest alleen de types die bestaan. Een ontbrekend type (bijvoorbeeld `trips`) geeft dus geen fout, maar lege content.

### Wat de site leest

Content type id's en velden (`*` = verplicht in Contentful):

| Content type | Velden |
| --- | --- |
| `company` (let op: enkelvoud) | `name`*, `slug`*, `logo` (asset), `description` (rich text), `founded` (getal), `website`. Het grote concern (Suntory, Diageo, …). Heeft een eigen pagina `/companies/<slug>` (zie hieronder) |
| `brands` | `name`*, `slug`*, `country` (→ countries), `company` (→ company), `description` (rich text), `logo` (asset), `website`, `founded` |
| `bottlers` | `name`*, `slug`*, `country`, `company`, `description`, `logo`, `website`, `founded` (zelfde velden als `brands`; staat alleen op de whisky, nog geen pagina's) |
| `countries` | `name`*, `description` (rich text) |
| `regions` | `name` (voorheen `regionName`, dat blijft als terugval werken), `slug`*, `country`* (→ countries), `description` (rich text) |
| `distilleries` | `name`*, `slug`*, `country`* (→ countries), `region` (→ regions), `town`, `location` (Location), `company` (→ company), `founded`, `description`, `website`, `visitable`, `featuredImage` (asset; voorheen `image`, dat blijft als terugval werken), `images` (assets = galerij) |
| `whiskies` | `name`*, `slug`*, `distilleries`* (lijst → distilleries), `brand` (→ brands), `bottler` (→ bottlers), `image` (asset), `age`, `isNas`*, `alcoholPercentage`*, `description` (rich text, intro), `notes` (rich text, proefnotities), `cask` (lijst), `caskFinish` (lijst, werkt precies als `cask`), `country` (→ countries), `region` (→ regions) |
| `tastings` | `tastingId`* (geheel getal), `name`*, `slug`*, `date`* (zie [Tijdzone](#tijdzone-en-datums)), `description` (rich text), `featuredImage`, `images` (assets), `whiskies` (→ whiskies), `location` |
| `reviews` | `title`*, `description` (rich text), `whisky`* (→ whiskies), `rating`* (1 tot 5) |
| `trips` | zie [Trips-model](#trips-model) |

Hoe dat op de site terechtkomt:

- **Slugs**: heeft een entry geen `slug`-veld, dan wordt die afgeleid van de naam (kleine letters, zonder accenten en `#`, met streepjes): "United States" wordt `united-states`, "#11 Cask finishes" wordt `11-cask-finishes`. Hebben twee entries van hetzelfde type dezelfde slug, dan houdt de entry met een eigen `slug` (of anders de oudste) de slug en krijgen de andere een stuk van hun entry-id erachter (`peaty-party-ab12cd`). **Let op:** een afgeleide slug is de URL van de pagina. Hernoem je een entry zonder `slug`-veld, dan verandert de URL. Voeg een `slug`-veld toe om URL's vast te zetten.
- **Landnamen en regionamen** worden getoond zoals ze in Contentful staan (nu Engels: "Scotland").
- **Vlaggen** komen uit een vaste lijst op Engelse landnaam (de tien landen die er nu in staan plus Taiwan, Sweden, Australia, Canada, England, Wales, Finland, Denmark, Switzerland, Italy, Austria, South Africa en New Zealand). Onbekend land: geen vlag.
- **Samenvattingen** van proeverijen, landen, regio's en distilleries zijn een korte tekst (±140 tekens) uit de `description`, tenzij er een `summary` is.
- **Omslagfoto van een proeverij**: `featuredImage`, anders de eerste afbeelding van `images`, anders een (per proeverij vaste) illustratie van een glas whisky.
- **Whisky**: ABV, leeftijd of "NAS" (als `isNas` aan staat), vaten als chips, `description` als introtekst direct onder de titel en pillen (vóór de omslagfoto; zonder beschrijving verschijnt er niets, de lege-melding blijft voor de proefnotities) en `notes` als aparte sectie "Tasting notes". `description` is dus de algemene tekst over de whisky zelf, `notes` de proefnotities; de beschrijving wordt ook de meta-description (eerste ±140 tekens, anders "naam by brand") en is doorzoekbaar in de lijst. Land en regio komen uit de whisky zelf én uit zijn distillery (zonder dubbelen). De distilleries komen uitsluitend uit het veld `distilleries`; het oude losse veld `distillery` wordt niet meer gelezen en kan in Contentful worden verwijderd. Dubbelen worden verwijderd; meer dan één distillery = blend. Een whisky zonder distillery wordt niet getoond. `brand` is optioneel (een verwijzing naar een `brands`-entry; een link naar iets anders of een niet-gepubliceerde entry wordt genegeerd) en staat op kaarten boven de naam; zonder brand staat daar de distillery. `bottler` staat alleen op de whisky-pagina (zie Bottler). `caskFinish` wordt getoond als aparte chips "Cask finish" naast "Cask" en is een eigen filtergroep. Het oude veld `sl` wordt niet gelezen (ongebruikt; verwijder het in Contentful).
- **Brand en company**: een brand hoort bij maximaal één company; een distillery heeft optioneel een company. De brands van een distillery worden afgeleid via zijn whisky's (met aantal). Een brand zonder zichtbare whisky's wordt verborgen (lijst, pagina en sitemap): zo lekken whisky's van aankomende proeverijen niet via een brand-pagina.
- **Pagina's voor brands**: `/brands` (zoeken, filters op land en company, sorteren op naam, aantal whisky's of datum toegevoegd) en `/brands/<slug>` (logo, company, oprichtingsjaar, website, beschrijving, whisky's en de distilleries erachter; JSON-LD `Brand`). Zonder logo toont de site een monogram. "Brands" staat in de navigatie (kop, mobiel menu en footer) tussen Distilleries en Whiskies. Overal waar een company staat (distillery, brand, whisky, kaarten) is de naam een link naar de company-pagina.
- **Company-pagina's**: `/companies/<slug>` (logo of monogram, oprichtingsjaar, website als externe link, beschrijving, secties "Brands" en "Distilleries"; JSON-LD `Organization`). Er is bewust géén `/companies`-overzicht en géén menu- of footerlink: je komt er via de vermeldingen. Zichtbaarheid: een company heeft alleen een pagina (en staat in de sitemap) als er minstens één distillery (met bekend land) of één brand met een zichtbare whisky aan hangt; anders 404. Een company die alleen aan een bottler hangt blijft dus verborgen, en wordt dan als gewone tekst getoond (geen link; veld `hasPage` op de company in de API). Secties zonder inhoud verdwijnen.
- **Distillery-pagina**: toont de company (link naar de company-pagina), een sectie "Brands" (afgeleid uit de whisky's) en een fotogalerij uit `images`; de distillery-lijst heeft filters op company en brand.
- **Doorklikbaar**: elke vermelding van een land, regio, distillery, brand, company, whisky, proeverij of trip is een link naar zijn pagina (kaarten, kopregels, chips, feitenblokken, broodkruimels en de cijfers op de home). Kaarten hebben één grote klikzone (`stretched-link` op de titel); secundaire links in een kaart (land/regio, company, brand, plaats-chips) zijn echte links erboven (`relative z-10`) met eigen hover- en focusstijl en nooit genest in een andere `<a>`. Bewust niet gelinkt: de vrije tekst `location` van een proeverij (geen entiteit) en bottlers (geen pagina's). De website van een company/brand/distillery is een externe link (`rel="noopener noreferrer"`, "opens in a new tab" voor schermlezers) alleen in het feitenblok.
- **Broodkruimels volgen het pad van de bezoeker**: kom je vanaf `/distilleries` bij Tobermory, dan zie je `Distilleries › Tobermory Distillery`; vanaf de landpagina `Countries › Scotland › Tobermory Distillery`; vanaf een whisky `Whiskies › Oban 14 › Oban distillery`. Een klik op een lijstpagina (menu, footer, logo of een sectie-overzicht zoals `/brands`) begint opnieuw; een pagina die al in het pad staat knipt het pad erop terug (geen lussen). Een lijst-crumb bewaart de filters (`/distilleries?country=…`). Het pad zit per geschiedenis-item in `sessionStorage` (alleen in de browser, `app/utils/breadcrumbTrail.ts` + `app/composables/useBreadcrumbTrail.ts`), dus Terug/Vooruit en een harde refresh geven hetzelfde pad terug. Een directe bezoek, gedeelde link of crawler krijgt het standaardpad: `Distilleries › Naam` (idem whiskies, brands, tastings, trips), `Countries › Land`, `Countries › Land › Regio`, en voor een company `Home › Company` (er is geen overzicht). Lange paden worden `eerste › … › laatste twee` (op mobiel al vanaf 4 crumbs, op desktop vanaf 5); de rij is altijd één regel met afgekapte labels. De server rendert en de JSON-LD `BreadcrumbList` bevatten altijd het standaardpad, zodat SEO stabiel blijft; de browser wisselt na het laden naar het pad van de bezoeker.
- **Bottler**: wordt alleen op de whisky-pagina getoond ("Bottled by …", platte tekst); er zijn geen bottler-pagina's.
- **Trips**: tonen hun `country` (vlag en naam) op kaart en pagina; `featuredImage` is de omslagfoto, anders de eerste afbeelding van `images`.
- **Proeverijnummer**: `tastingId` is het nummer (#19). De titel (`name`) bevat het nummer niet meer; de site toont het als `#19` voor de datum en als `Tasting #19` boven de kop, en in paginatitel, broodkruimels en alt-teksten als `#19 Spice It Up`. Je kunt zoeken op "19" of "#19".
- **Distillery zonder regio** staat onder het land (`/countries/<land>`, filters en kaart).
- **Home**: hero, proeverijen, trips, "Latest whiskies" en de cijfers. "Latest whiskies" toont de 3 laatst toegevoegde whisky's: nieuwste eerst op aanmaakdatum van het Contentful-entry (`sys.createdAt`; in de fixtures het optionele veld `addedAt`; zonder datum komt een whisky achteraan, daarna op naam). Alleen whisky's die ook in de whiskylijst staan (dezelfde zichtbaarheidsregel: minstens één bestaande distillery).
- **Sorteren op datum toegevoegd**: `/whiskies`, `/brands`, `/tastings` en `/distilleries` hebben de sorteeropties "Recently added" (`?sort=added-desc`) en "Oldest added" (`?sort=added-asc`), naast de bestaande opties; de standaard blijft ongewijzigd (proeverijen: nieuwste datum eerst). "Toegevoegd" is de aanmaakdatum van het Contentful-entry (`sys.createdAt`, bij een proeverij dus niet de datum van de proeverij zelf); in de fixtures het optionele veld `addedAt`. Zonder datum staat een item in beide richtingen achteraan, bij gelijke datum op naam A–Z. `/distilleries` kreeg een sorteerkeuze: "Name A–Z" (standaard), "Recently added", "Oldest added"; een ongeldige `sort` valt terug op de standaard.
- **Reviews** verschijnen op de whisky-pagina met sterren en het gemiddelde; zonder reviews is het blok verborgen. Aankomende proeverijen tonen nooit hun whisky's.

### Optionele velden

Voeg je deze velden toe in Contentful, dan pakt de site ze zonder codewijziging op:

| Content type | Veld | Effect |
| --- | --- | --- |
| alle types | `seoTitle`, `seoDescription` | eigen paginatitel en -omschrijving |
| alle types | `ogImage` (asset) | afbeelding bij delen op social media |
| `countries`, `regions`, `tastings` | `slug` | vaste URL |
| `countries`, `regions`, `distilleries`, `tastings` | `summary` | korte tekst in plaats van de afgeleide |
| `countries` | `flag` | emoji-vlag als het land niet in de lijst staat |
| `countries`, `regions` | `image` (asset) | omslagfoto |
| `regions` | `flavourProfile` (lijst van korte teksten) | smaakprofiel-chips |
| `tastings` | `countries` (Reference, many, alleen entries van type `countries`), `regions` (Reference, many, alleen entries van type `regions`) | waar het thema over gaat: geen, één of meer landen en regio's. De proeverij toont voor alle gekoppelde plekken een chip en verschijnt op die land- en regiopagina's (en op de landpagina van elke gekoppelde regio) |
| `tastings` | `featuredImage` (Media, één bestand) | omslagfoto voor kaart en pagina; `images` blijft de galerij. Zonder omslagfoto wordt de eerste afbeelding van `images` gebruikt, en zonder afbeeldingen een whisky-illustratie |
| `tastings` | `report` (rich text) | verslag na afloop |
| `distilleries` | `description` (rich text), `town`, `founded` (getal), `website`, `visitable` (boolean) | verschijnt op de distillery-pagina; zonder deze velden worden de onderdelen verborgen |

### Trips-model

Maak handmatig het content type `trips` aan om reisverslagen te tonen. Gebruik exact deze veld-id's:

| Veld | Type |
| --- | --- |
| `name` | Short text (verplicht) |
| `slug` | Short text (uniek) |
| `startDate` | Date (zonder tijd of "date & time without timezone") |
| `endDate` | Date, idem |
| `summary` | Short text |
| `report` | Rich text |
| `images` | Media, many files (voorheen `photos`, dat blijft als terugval werken) |
| `country` | Reference → countries |
| `regions` | Reference, many → regions |
| `distilleries` | Reference, many → distilleries |
| `seoDescription` | Short text |

De eerste foto is de omslagfoto. Reizen zonder `startDate` worden overgeslagen. Optioneel: `itinerary` (JSON) met een dagverslag, `[{ "day": 1, "title": "…", "text": "…" }]`.

### Tijdzone en datums

De club gebruikt voor **alle** datums en tijden `Europe/Amsterdam` (constante `CLUB_TIME_ZONE` in `shared/utils/clubTime.ts`). In Contentful typ je dus gewoon de tijd zoals die in Amsterdam op de klok staat: 17:00 is 17:00, zomer- of wintertijd. Zet het veld bij voorkeur op **"date & time without timezone"**; de API geeft dan `2026-11-14T17:00`. De mapper zet elke invoer om naar een absoluut tijdstip (ISO, UTC):

- met offset of `Z` (`2026-11-14T17:00+01:00`): ongewijzigd;
- zonder offset (`2026-11-14T17:00`): Amsterdamse klokketijd, met juiste zomer-/wintertijd;
- alleen een datum (`2026-09-12`, ook voor trips): middernacht in Amsterdam;
- klokwissel (naïeve invoer): een tijd die niet bestaat (02:30 op de dag dat de klok vooruit gaat) wordt 03:30; een tijd die twee keer voorkomt (02:30 in oktober) is de eerste, de zomertijd.

Alles wat getoond wordt (kaarten, jaarfilter, reisduur, footer) gebruikt Amsterdam, ongeacht de tijdzone van de server (UTC op Vercel) of de bezoeker. Aankomend blijft een proeverij tot het starttijdstip.

## Deploy naar Netlify

1. Nieuwe site vanuit deze repository; `netlify.toml` bevat het build-commando (`npm run build`), publish-map (`dist`) en `NODE_VERSION=24`.
2. Zet de omgevingsvariabelen uit het kopje hierboven in Netlify (*Site configuration → Environment variables*).
3. Maak een build hook (*Build & deploy → Build hooks*) en gebruik die URL in de Contentful-webhook.

### Snel online zonder GitHub (statisch)

`npm run generate:static` maakt een volledig statische site in `.output/public`. Sleep die map (of een zip ervan) naar https://app.netlify.com/drop. Content en aankomend/archief liggen dan vast op het moment van genereren; bij elke wijziging opnieuw genereren en uploaden. Voor automatische updates vanuit Contentful gebruik je de deploy hierboven.

Rendering: alleen `/about` en `/contact` worden bij de build geprerenderd (`nitro.prerender` in `nuxt.config.ts`); ze tonen geen Contentful-content. Alle andere pagina's worden bij elk bezoek opnieuw opgebouwd en er is geen cache: bij elke paginaweergave wordt de content vers uit Contentful opgehaald (gelijktijdige bezoekers delen één ophaalactie, en alleen als Contentful faalt wordt de laatst bekende content getoond). Een gepubliceerde wijziging staat dus na een refresh online, binnen de eigen vertraging van de Contentful CDN (enkele seconden). De site blijft portable: Nitro kiest het juiste preset automatisch (Netlify, Vercel) en voor andere hosts volstaat `NITRO_PRESET`.

## Contentmodel

Het domeinmodel (`shared/types/content.ts`) is onafhankelijk van Contentful; `server/utils/content/contentful.ts` vertaalt de velden hierboven daarnaar. Verwijzingen lopen via slugs.

```text
company <- brand <-- whisky (brand optioneel) --> bottler (optioneel) ;  company <- distillery
country <- region <- distillery <- whisky (distilleries[], blend bij > 1) <- review
                          ^           ^
trip  --regions[]--> region          |
trip  --distilleries[]--> distillery |
tasting --whiskies[]--> whisky (alleen na afloop),  tasting --countries[]/regions[] (optioneel)--> country/region
```

- **tasting**: `date` bepaalt aankomend vs. archief (afgeleid bij elk verzoek, nooit handmatig). `whiskies[]` en `report` vul je pas na afloop in: de contentlaag haalt de whisky's van aankomende proeverijen uit alle API-output, ook als het veld al gevuld is.
- **trip**: een reisverslag van iets wat de club al gedaan heeft; alle reizen staan nieuwste eerst. Heeft een `country`.
- **distillery**: `location` is een Contentful Location-veld en voedt de kaart; distilleries zonder locatie staan niet op de kaart.
- Omgekeerde verwijzingen (whisky's van een distillerie, proeverijen van een land of regio of met een whisky, reizen langs een distillerie of regio) en gemiddelde review-scores worden in de contentlaag berekend (`server/utils/content/queries.ts`).

## Structuur

```text
app/            pages, components, composables, utils (Nuxt 4 app-map)
server/api/     Nitro API-routes (lijsten + op slug, 404 bij onbekende slug)
server/utils/   content provider: Contentful of fixtures, zelfde API
shared/         domeintypes en views, gedeelde helpers
content/fixtures/   voorbeeldcontent (fictieve data, prijzen en teksten)
tests/          Vitest
```

## Aandachtspunten

- Kaarttegels komen van de publieke OpenStreetMap-tileserver (met bronvermelding). Gebruik bij veel verkeer een eigen tileprovider.
- Contactgegevens op `/contact` en de teksten op `/about` zijn placeholders.
- Afbeeldingen: er worden geen auteursrechtelijk beschermde beelden meegeleverd. Het veld `image` accepteert een Contentful-asset-URL (`images.ctfassets.net`).
