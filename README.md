# Heitto

Selainpeli, jossa puhelin heitetään ilmaan ja otetaan kiinni. Puhelin mittaa kiihtyvyysanturillaan, kauanko se oli ilmassa, ja siitä lasketaan korkeus. Jokainen sentti on 10 pistettä, ja kieppumisesta saa temppukertoimia, jotka tunnistetaan gyroskoopista.

Peli on suomeksi ja englanniksi. Kieli valitaan laitteen kielen mukaan, ja sen voi vaihtaa valikon oikeasta yläkulmasta (EN · FI).

## Pelaaminen

- **Heitä puhelinta:** heitä puhelin suoraan ylös ja ota kiinni. Seuraavan heiton voi heittää heti, kun tulos näkyy. Ensimmäisellä kerralla peli näyttää turvallisuusohjeet.
- **Harjoitus:** pyyhkäise ruudun puhelinta ylöspäin (toimii myös tietokoneella hiirellä). Ylä- tai alapäästä tarttumalla tulee voltti, sivusta hyrrä, ja vino pyyhkäisy pyörittää tynnyriä. Harjoituksen ennätykset pidetään erillään oikeista heitoista.
- **Temput:** kaikki temput, niiden bonukset ja tehdyt temput (13 kpl).
- **Anturit:** näyttää anturien taajuuden, kiihtyvyyden ja kiertonopeudet. Ruudun puhelin kääntyy samoin kuin oikea, joten sillä näkee, että gyroskooppi toimii.

Liikeanturit toimivat vain https-osoitteessa (esimerkiksi GitHub Pages). iPhone kysyy luvan, kun Heitä puhelinta -nappia painetaan.

## Pisteet

- **Korkeus ilmassaoloajasta:** puhelin on vapaassa lennossa painoton, joten kiihtyvyysanturi näyttää lähes nollaa. Peli mittaa ajan T, jonka puhelin on irti kädestä, ja laskee korkeuden h = g·T²/8 (puolet ajasta ylös, puolet alas). Esimerkiksi 0,90 s ilmassa = 0,99 m. Tulos näyttää sekä korkeuden että ilmassaoloajan.
- **Korkeuspisteet:** 1 cm = 10 pistettä (1 mm = 1 piste).
- **Kerroin:** 1 + temppujen bonukset. **Pisteet** = korkeuspisteet × kerroin.

Kieppuvassa puhelimessa kiihtyvyysanturi tuntee myös pyörimisen, koska se ei ole puhelimen painopisteessä. Peli sovittaa lennon aikana anturin paikan (pienimmän neliösumman sovitus kaavaan a = ω×(ω×r) + α×r), joten kova kieppuminenkaan ei sotke ajanottoa. Pelkkä pudotus ilman heittoliikettä ei ole heitto.

Kädenheilautus voi hetken tuntua anturista painottomalta. Siksi lennosta mitataan vielä kolme asiaa:

- **Työntö:** oikeassa heitossa puhelin lähtee kädestä nopeudella g·T/2. Peli laskee kiihtyvyydestä, paljonko vauhtia työntö antoi ylöspäin, ja sen pitää olla 75–130 % siitä, mitä lentoaika vaatii.
- **Kiinniotto:** puhelin palaa käteen samalla nopeudella alaspäin. Kiinnioton jarrutuksen pitää olla 70–140 % siitä.
- **Puhdas vapaa lento:** ilmassa anturin pitää näyttää lähes nollaa. Kädessä oleva puhelin tärisee: jos lennon aikainen selittämätön kiihtyvyys on yli 0,07 g (kova kieppuminen saa hieman väljemmän rajan), puhelin oli yhä kädessä.

Rajat on toistaiseksi viritetty vain simuloiduilla heitoilla, ja oikeilla puhelimilla ne hylkäsivät oikeitakin heittoja. Siksi tarkistukset vain mitataan eikä niiden perusteella hylätä mitään (`DET.enforce: false`). Tuloksen alla näkyy rivi ”Tarkistus: työntö … · koppi … · tärinä …”, ja Anturit-sivulla on 20 viimeisen lennon luvut (myös versiot ilman gyroskooppia). Kun oikeista heitoista ja heilautuksista on lukuja, rajat viritetään niiden mukaan ja hylkäys otetaan käyttöön. Silloin peli kertoo: ”Ei laskettu: puhelin ei näyttänyt olleen irti kädestä.”

## Temput

Puhelimen akselit: **x** kulkee näytön poikki, **y** näytön pituussuunnassa ja **z** näytöstä ulos. Temppu lasketaan niistä akseleista, joiden ympäri on tullut vähintään neljännes koko kiertymisestä. Täysi kierros lasketaan jo 310 asteesta.

| Temppu | Mitä | Bonus |
|---|---|---|
| Voltti (tupla-, tripla-) | Kieppuu päästä päähän (x) | +1,0 / kierros |
| Tynnyri | Pyörii pituusakselinsa ympäri kuin kaulin (y) | +0,5 / kierros |
| Hyrrä 180, 360, 540… | Pyörii näytön tasossa kuin lautanen (z) | +0,25 / 180° |
| Korkkiruuvi | Voltti ja tynnyri yhtä aikaa | +1,0 / kierros |
| Tuulimylly | Voltti ja hyrrä yhtä aikaa | +1,0 / kierros |
| Varial | Tynnyri ja hyrrä yhtä aikaa | +0,75 / kierros |
| Pesukone, Linkous, Turbolinkous | Kaikkien kolmen akselin ympäri | +1,25 / kierros |
| Puhdas voltti | Voltti, jonka jälkeen näyttö osoittaa samaan suuntaan kuin heittäessä | +1,5 |
| Mailavoltti | Voltti, jonka aikana puhelin kääntyi itsestään ympäri | +0,25 |
| Telemark | Palaa käteen samassa asennossa kuin lähti, vähintään kierroksen jälkeen | +0,5 |
| Hissi | Suoraan ylös ja alas lähes kääntymättä, vähintään 30 cm | +1,0 |
| Turbo | Yli kolme kierrosta sekunnissa | +0,5 |
| Pehmeä koppi | Kiinniotto joustaen (puhelin pysähtyy vähintään 30 cm:n matkalla), vähintään 30 cm:n heitosta | +0,25 |

Puhdas voltti ja mailavoltti perustuvat oikeaan fysiikkaan. Pyöriminen puhelimen keskimmäisen akselin (x) ympäri on epävakaata (tennismailailmiö eli Džanibekovin efekti), joten volttaava puhelin kääntyy yleensä itsestään ympäri. Voltin saaminen puhtaaksi on siksi vaikeaa.

Kaikki tunnistuksen raja-arvot ovat `heitto.html`:n `DET`-taulukossa ja temppujen säännöt `judge`-funktiossa. Ne kannattaa hienosäätää oikeilla heitoilla (erityisesti `softDist` ja `edge`).

## Anturit eri laitteissa

Selaimet ilmoittavat kiertonopeuden (`rotationRate`) akseleittain alpha = x, beta = y, gamma = z. Standardissa järjestys on joskus ollut z, x, y. Peli tarkistaa järjestyksen itse: kun puhelinta käännetään kädessä, kiihtyvyysanturin näkemä painovoiman suunta kääntyy, ja vain oikea järjestys ennustaa sen. Samalla huomataan, jos gyroskooppi antaa radiaaneja sekunnissa asteiden sijaan. Tulos tallennetaan, ja se näkyy Anturit-näkymässä. Jos gyroskooppia ei ole, korkeus mitataan mutta temppuja ei tunnisteta.

## Tiedostot

- `heitto.html`: koko peli ilman `<html>`/`<head>`-runkoa. Muutokset tehdään tähän.
- `index.html`: täysi verkkosivu GitHub Pagesia varten. `sh build.sh` tekee sen `heitto.html`:stä.
- `tools/testi.js`, `tools/testi.sh`: tunnistuksen testit.

## Testaus

`sh tools/testi.sh` tekee testisivun `_testi.html`. Avaa se selaimessa ja aja konsolissa `heittoTesti()`, tai avaa `_testi.html?auto`, jolloin testit ajetaan heti ja raportti näkyy sivun alareunassa.

Testit heittävät pelin omalla simulaattorilla (`HEITTO.simulate`). Se mallintaa käden työnnön, vapaan lennon jäykän kappaleen liikeyhtälöillä ja kiinnioton, ja tuottaa samanlaiset anturilukemat kuin oikea puhelin. Testattavat asiat:

- korkeus eri heittonopeuksilla ja näytteenottotaajuuksilla (50, 60 ja 100 Hz)
- korkeus ja temput, kun puhelin kieppuu kunkin akselin ympäri ja anturi on eri kohdissa puhelinta
- iOS:n käänteinen kiihtyvyysanturi ja puhelin ilman gyroskooppia
- pudotus ei ole heitto, eikä vauhdinoton notkahdus syö heittoa
- minuutin heiluttelu kädessä ei tuota heittoja
- kädenheilautukset, joissa puhelin on hetken lähes painoton mutta pysyy kädessä, eivät ole heittoja, ja kohinaiset ja kovaa kieppuvat oikeat heitot hyväksytään
- temppujen säännöt yksitellen

Ajoitus on 60 Hz:n näytteillä noin ±15 ms, eli metrin heitossa noin ±3 cm.

## Android

Tulossa. Sovellus tehdään samalla tavalla kuin Pisarassa: Capacitor näyttää pelin `www/`-kansiosta, ja GitHub Actions rakentaa APK:n ja Play-kaupan AAB:n. Peli tunnistaa jo sovellusympäristön (`IN_APP`), pitää näytön päällä KeepAwake-liitännäisellä ja käsittelee Androidin takaisin-napin.
