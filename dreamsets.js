/* dreamsets.js: every pack he can dream of, for the All packs page (dream.js). Loads before dream.js.
   One line per pack: set id | name | cards | year. The cards themselves come from the card library when a pack is opened,
   and brand new sets are added by recentSets(), so this list only needs a line once a set is no longer one of the newest.
   Left out: theme decks, trainer kits and energy sets (never packs), and McDonald's 2014, 2015, 2017 and 2018, because
   neither card library has pictures of those cards. */
const DR_ERAS=[
 ['me','Mega Evolution',`me6|Delta Reign|141|2026
me55|30th Celebration|191|2026
me5|Pitch Black|120|2026
me4|Chaos Rising|122|2026
me3|Perfect Order|124|2026
me2pt5|Ascended Heroes|295|2026
me2|Phantasmal Flames|130|2025
me1|Mega Evolution|188|2025`],
 ['sv','Scarlet & Violet',`zsv10pt5|Black Bolt|172|2025
rsv10pt5|White Flare|173|2025
sv10|Destined Rivals|244|2025
sv9|Journey Together|190|2025
sv8pt5|Prismatic Evolutions|180|2025
sv8|Surging Sparks|252|2024
sv7|Stellar Crown|175|2024
sv6pt5|Shrouded Fable|99|2024
sv6|Twilight Masquerade|226|2024
sv5|Temporal Forces|218|2024
sv4pt5|Paldean Fates|245|2024
sv4|Paradox Rift|266|2023
sv3pt5|151|207|2023
sv3|Obsidian Flames|230|2023
sv2|Paldea Evolved|279|2023
sv1|Scarlet & Violet|258|2023`],
 ['swsh','Sword & Shield',`swsh12pt5|Crown Zenith|230|2023
swsh12|Silver Tempest|245|2022
swsh11|Lost Origin|247|2022
pgo|Pokémon GO|88|2022
swsh10|Astral Radiance|246|2022
swsh9|Brilliant Stars|216|2022
swsh8|Fusion Strike|284|2021
cel25|Celebrations|50|2021
swsh7|Evolving Skies|237|2021
swsh6|Chilling Reign|233|2021
swsh5|Battle Styles|183|2021
swsh45|Shining Fates|195|2021
swsh4|Vivid Voltage|203|2020
swsh35|Champion's Path|80|2020
swsh3|Darkness Ablaze|201|2020
swsh2|Rebel Clash|209|2020
swsh1|Sword & Shield|216|2020`],
 ['sm','Sun & Moon',`sm12|Cosmic Eclipse|272|2019
sm115|Hidden Fates|163|2019
sm11|Unified Minds|261|2019
sm10|Unbroken Bonds|238|2019
det1|Detective Pikachu|18|2019
sm9|Team Up|198|2019
sm8|Lost Thunder|240|2018
sm75|Dragon Majesty|80|2018
sm7|Celestial Storm|187|2018
sm6|Forbidden Light|150|2018
sm5|Ultra Prism|178|2018
sm4|Crimson Invasion|126|2017
sm35|Shining Legends|81|2017
sm3|Burning Shadows|177|2017
sm2|Guardians Rising|180|2017
sm1|Sun & Moon|173|2017`],
 ['xy','XY',`xy12|Evolutions|113|2016
xy11|Steam Siege|116|2016
xy10|Fates Collide|129|2016
g1|Generations|117|2016
xy9|BREAKpoint|126|2016
xy8|BREAKthrough|165|2015
xy7|Ancient Origins|101|2015
xy6|Roaring Skies|112|2015
dc1|Double Crisis|34|2015
xy5|Primal Clash|164|2015
xy4|Phantom Forces|124|2014
xy3|Furious Fists|114|2014
xy2|Flashfire|110|2014
xy1|XY|146|2014`],
 ['bw','Black & White',`bw11|Legendary Treasures|140|2013
bw10|Plasma Blast|105|2013
bw9|Plasma Freeze|122|2013
bw8|Plasma Storm|138|2013
bw7|Boundaries Crossed|153|2012
dv1|Dragon Vault|21|2012
bw6|Dragons Exalted|128|2012
bw5|Dark Explorers|111|2012
bw4|Next Destinies|103|2012
bw3|Noble Victories|102|2011
bw2|Emerging Powers|98|2011
bw1|Black & White|115|2011`],
 ['hgss','HeartGold & SoulSilver',`col1|Call of Legends|106|2011
hgss4|Triumphant|103|2010
hgss3|Undaunted|91|2010
hgss2|Unleashed|96|2010
hgss1|HeartGold & SoulSilver|124|2010`],
 ['dp','Diamond, Pearl & Platinum',`pl4|Arceus|111|2009
pl3|Supreme Victors|153|2009
pl2|Rising Rivals|120|2009
pl1|Platinum|133|2009
dp7|Stormfront|106|2008
dp6|Legends Awakened|146|2008
dp5|Majestic Dawn|100|2008
dp4|Great Encounters|106|2008
dp3|Secret Wonders|132|2007
dp2|Mysterious Treasures|124|2007
dp1|Diamond & Pearl|130|2007`],
 ['ex','Ruby, Sapphire & EX',`ex16|Power Keepers|108|2007
ex15|Dragon Frontiers|101|2006
ex14|Crystal Guardians|100|2006
ex13|Holon Phantoms|111|2006
ex12|Legend Maker|93|2006
ex11|Delta Species|114|2005
ex10|Unseen Forces|145|2005
ex9|Emerald|107|2005
ex8|Deoxys|108|2005
ex7|Team Rocket Returns|111|2004
ex6|FireRed & LeafGreen|116|2004
ex5|Hidden Legends|102|2004
ex4|Team Magma vs Team Aqua|97|2004
ex3|Dragon|100|2003
ex2|Sandstorm|100|2003
ex1|Ruby & Sapphire|109|2003`],
 ['e','Legendary & e-Card',`ecard3|Skyridge|182|2003
ecard2|Aquapolis|182|2003
ecard1|Expedition Base Set|165|2002
base6|Legendary Collection|110|2002`],
 ['neo','Neo',`neo4|Neo Destiny|113|2002
neo3|Neo Revelation|66|2001
neo2|Neo Discovery|75|2001
neo1|Neo Genesis|111|2000`],
 ['base','The very first sets',`gym2|Gym Challenge|132|2000
gym1|Gym Heroes|132|2000
base5|Team Rocket|83|2000
base4|Base Set 2|130|2000
base3|Fossil|62|1999
base2|Jungle|64|1999
base1|Base|102|1999`],
 ['mini','Small packs',`mcd22|McDonald's Collection 2022|15|2022
mcd21|McDonald's Collection 2021|25|2021
fut20|Pokémon Futsal Collection|5|2020
mcd19|McDonald's Collection 2019|12|2019
mcd16|McDonald's Collection 2016|12|2016
mcd12|McDonald's Collection 2012|12|2012
mcd11|McDonald's Collection 2011|12|2011
ru1|Pokémon Rumble|16|2009
pop9|POP Series 9|17|2009
pop8|POP Series 8|17|2008
pop7|POP Series 7|17|2008
pop6|POP Series 6|17|2007
pop5|POP Series 5|17|2007
pop4|POP Series 4|17|2006
pop3|POP Series 3|17|2006
pop2|POP Series 2|17|2005
pop1|POP Series 1|17|2004
bp|Best of Game|9|2002
si1|Southern Islands|18|2001`],
 ['promo','Promo cards',`svp|Scarlet & Violet Black Star Promos|200|2023
swshp|SWSH Black Star Promos|304|2019
smp|SM Black Star Promos|251|2017
xyp|XY Black Star Promos|216|2013
bwp|BW Black Star Promos|101|2011
hsp|HGSS Black Star Promos|25|2010
dpp|DP Black Star Promos|56|2007
np|Nintendo Black Star Promos|40|2003
basep|Wizards Black Star Promos|53|1999`],
].map(([k,name,L])=>({k,name,sets:L.split('\n').map(l=>{const [id,name,total,year]=l.split('|');return {id,name,total:+total,year,era:k}})}));
// extra cards that came inside another set's packs are found in those packs, not in packs of their own
const DR_SUB={'swsh9tg':'swsh9','swsh10tg':'swsh10','swsh11tg':'swsh11','swsh12tg':'swsh12','swsh12pt5gg':'swsh12pt5','sma':'sm115','swsh45sv':'swsh45','cel25c':'cel25','me55c':'me55'};
// sets that had a 1st Edition printing in English: the same cards with the "Edition 1" stamp. Their ids end in ~1, so they fill an album of their own
const DR_1ST=['base1','base2','base3','base5','gym1','gym2','neo1','neo2','neo3','neo4'];
