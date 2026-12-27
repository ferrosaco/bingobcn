/**
 * Licencias ya anunciadas. El título tiene que coincidir con el texto de la casilla,
 * sin importar mayúsculas ni espacios al principio o al final. La editorial, si se
 * indica, igual: mismas letras, sin distinguir mayúsculas.
 *
 * Ejemplo:
 * { title: "Frieren: Beyond Journey's End", editorial: "Norma Editorial" }
 */
export type LicenseAnswer = {
  title: string;
  editorial?: string;
  /** Portada de AniList, o una ruta local si no está allí. No puntúa. */
  coverUrl?: string;
  /** Texto corto sobre la portada, por ejemplo una edición. No puntúa. */
  coverBadge?: string;
};

export const LICENSES: LicenseAnswer[] = [
  {
    title: "Gusha no Hoshi",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx113649-S4ibREe5eLJi.jpg",
  },
  {
    title: "Shinsoku no Cyborg 009",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx205901-qEc9ffNT87Hk.jpg",
  },
  {
    title: "Ryle to Louis",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx100892-XgOod5qiEiM1.jpg",
  },
  {
    title: "Boku to Mimosa no 75-nichi",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx160506-QjTbsE0URvD8.png",
  },
  {
    title: "The Mercenary and the Novelist",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx139122-QtBOjWZpsFJ3.jpg",
  },
  {
    title: "Nijiiro Game Maker",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx138964-twG5kBWY93Qu.png",
  },
  {
    title: "Desperate Zombie",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/n106535-xWZ9pwzYUJyw.png",
  },
  {
    title: "Imperfect Girl",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx87015-nrGlPo2tdOKZ.png",
  },
  {
    title: "Black Sheep: Choujou Kimitsu Bunsekibu",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187580-z76OMERdLa2q.jpg",
  },
  {
    title: "King in Limbo",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx113424-A7uKg7sDYNes.jpg",
  },
  {
    title: "Brothers of Japan",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/17139.jpg",
  },
  {
    title: "Tsugumi Project",
    editorial: "Distrito Manga",
    coverUrl: "/covers/tsugumi-project.jpg",
  },
  {
    title: "Kinato's Magic",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx207142-T7DIOPtJLk50.jpg",
  },
  {
    title: "Kujaku no Dance, Dare ga Mita?",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx156914-FQ2uMjiiD2tp.png",
  },
  {
    title: "The Trembling Right Hand",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx206011-QzwDCDS2lT1g.jpg",
  },
  {
    title: "Engraved on My Heart",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b124156-JzgroDGautHq.jpg",
  },
  {
    title: "Tokkyuu α no Aishita Ω",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx196118-LZ5KWHQt6gKD.jpg",
  },
  {
    title: "Love Tattoo",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187110-wOssS45WzZot.png",
  },
  {
    title: "The Hero’s Bereaved Family",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx207086-KzvY1LDR4BNq.jpg",
  },
  {
    title: "The Witch and the Mercenary",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b174233-VVAJkWx1XwCh.jpg",
  },
  {
    title: "La Vie en rose",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx165250-pBzUu9LY6X5B.jpg",
  },
  {
    title: "Los diarios de la boticaria (Artbook)",
    editorial: "Distrito Manga",
    coverUrl: "/covers/los-diarios-de-la-boticaria-artbook.jpg",
  },
  {
    title: "Kinnikuman",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx32845-3rW9mwDBv4I5.png",
  },
  {
    title: "Saint Seiya: Kaiou Saiki RERISE OF POSEIDON",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx153824-BAwyIcBbKauq.jpg",
  },
  {
    title: "Magic Kaito",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/magic-kaito.jpg",
  },
  {
    title: "Someone Hertz",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx198817-6WrNkObMtjkN.jpg",
  },
  {
    title: "Stitch!",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b48309-UtGP1lJSgtYX.jpg",
  },
  {
    title: "Crayon Shinchan",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx32435-9lY7xiwr7VQL.jpg",
  },
  {
    title: "The Ghost in the Shell",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx31023-iozeApEMjmPP.jpg",
  },
  {
    title: "Kirio Fan Club",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx171282-wyRy9kzuhfUF.jpg",
  },
  {
    title: "Sand Chronicles",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx31506-rcaneDALwrqC.png",
  },
  {
    title: "Belladonna's Lover",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx188747-GQ1Xi971VWxo.jpg",
  },
  {
    title: "Rainy Day Serenade",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx104233-MPvyQqzG6jbm.jpg",
  },
  {
    title: "Hana-Kimi: For You in Full Blossom",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30057-j84ueZYLxdoC.jpg",
  },
  {
    title: "Soon the Fog Clears",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx127965-RiSDg32JRFu1.png",
  },
  {
    title: "Little Mushroom",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b168843-k8r2I9zLc9ks.jpg",
  },
  {
    title: "Codename: Anastasia",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx164535-8R8PDrHh0soj.jpg",
  },
  {
    title: "Initial D",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx30375-YFIIOwp5kSqW.jpg",
  },
  {
    title: "Blue Spring",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx33824-egwLWnpR5wZ9.png",
  },
  {
    title: "Sunny",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx53571-7EjpSQ9lOosx.png",
  },
  {
    title: "Remina",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx33992-rKmmZbGfXqMZ.png",
  },
  {
    title: "The Liminal Zone",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx120031-YLjqFKjm9Glm.jpg",
  },
  {
    title: "Choudouryoku Mouko Daishuurai",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx87168-RZyEdq3Q18MC.jpg",
  },
  {
    title: "Kijin Gahou",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx62891-MLiABEFAoMsp.png",
  },
  {
    title: "Odoru! Kremlin Kyuuden",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx38434-oqtA2lDwrMAq.png",
  },
  {
    title: "Kasutoro Shiki",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/23778.jpg",
  },
  {
    title: "The Marshal King",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx186517-AP09vY1BVb1E.jpg",
  },
  {
    title: "NBC: Battle for Pumpkin King",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/nfc-battle-for-pumpkin-king.jpg",
  },
  {
    title: "Star Wars Thrawn",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/star-wars-thrawn.jpg",
  },
  {
    title: "Star Wars Jedi: Fallen Order",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/star-wars-jedi-fallen-order.jpg",
  },
  {
    title: "Avengers: Rise of Ronin",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/avengers-rise-of-ronin.jpg",
  },
  {
    title: "The Art of Masamune Shirow",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/the-art-of-masamune-shirow.jpg",
  },
  {
    title: "The Thief Inoue Akikazu",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b52250-25nrOHPHIjBC.jpg",
  },
  {
    title: "Melody of Iron",
    editorial: "Planeta Cómic",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx55224-LUCkvJXyqnyi.jpg",
  },
  {
    title: "Gray Paradigma",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/gray-paradigma.jpg",
  },
  {
    title: "Red Rain",
    editorial: "Planeta Cómic",
    coverUrl: "/covers/red-rain.jpg",
  },
  {
    title: "Cake Dog Caramelized",
    editorial: "Panini Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187644-nJXPnapm8AgT.jpg",
  },
  {
    title: "Tengoku Paraiso",
    editorial: "Panini Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx141837-sKkXb6CxGJps.jpg",
  },
  {
    title: "Smoke",
    editorial: "Panini Manga",
    coverUrl: "/covers/smoke.jpg",
  },
  {
    title: "Wicked Spot",
    editorial: "Panini Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx182947-ivoxOcE5pcrf.png",
  },
  {
    title: "Otaku Vampire’s Love Bite",
    editorial: "Panini Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx156481-vIJIPMrtPFNB.jpg",
  },
  {
    title: "Neoege Hago Sipeun Mal",
    editorial: "Kibook Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx100567-mxrcdpsBfBHA.png",
  },
  {
    title: "Pokémon: Mewtwo Strikes Back—Evolution",
    editorial: "Norma Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx114318-85NGUUYuZfY0.png",
  },
  {
    title: "BEYBLADE X",
    editorial: "Norma Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx165050-2KPEzHj1Zu2n.jpg",
  },
  {
    title: "Blue Heaven",
    editorial: "Norma Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx31479-019VLzHhhptB.png",
  },
  {
    title: "Miharu no Senjou",
    editorial: "Norma Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187670-wnUIdohf47ae.jpg",
  },
  {
    title: "Chernobyl no Inori",
    editorial: "Norma Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx163840-Z19m6t2fjeRS.jpg",
  },
  {
    title: "Mignon",
    editorial: "Norma Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx206974-Xk51sJIJeqt9.png",
  },
  {
    title: "CTRL+T",
    editorial: "Norma Editorial",
    coverUrl: "/covers/ctrl-t.jpg",
  },
  {
    title: "¿Sueñas con ser mangaka?",
    editorial: "Norma Editorial",
    coverUrl: "/covers/suenas-con-ser-mangaka.jpg",
  },
  {
    title: "31% Akemi",
    editorial: "Norma Editorial",
    coverUrl: "/covers/31-akemi-full.jpg",
  },
  {
    title: "The Art of Solo Leveling",
    editorial: "Norma Editorial",
    coverUrl: "/covers/the-art-of-solo-leveling.jpg",
  },
  {
    title: "Body in Peril",
    editorial: "Ooso Còmic",
    coverUrl: "/covers/body-in-peril.jpg",
  },
  {
    title: "The Crown of Rutile Quartz",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx198910-IMfTN1Kng7S9.jpg",
  },
  {
    title: "El cantar del semidragón",
    editorial: "Sekai Editorial",
    coverUrl: "/covers/el-cantar-del-semidragon.jpg",
  },
  {
    title: "Remia no Tsubasa: Ten to mori no kotowari",
    editorial: "Sekai Editorial",
    coverUrl: "/covers/remia-no-tsubasa.jpg",
  },
  {
    title: "Shayou ni Kou",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx213223-6eDoWnIEhYdy.jpg",
  },
  {
    title: "K-ON! HIGH SCHOOL",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx81857-2b8nQpFggNug.png",
  },
  {
    title: "Nanji, Ankun wo Aiseyo",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx217090-BMiVMZfcnlWz.jpg",
  },
  {
    title: "The Blood Blooms in the Barrens",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx128769-APDTSWupyQhw.jpg",
  },
  {
    title: "I'm In Love With the Villainess: Come on and Notice Me Already",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx206023-i36yP4yEH3Zs.jpg",
  },
  {
    title: "BLADE & BASTARD",
    editorial: "Sekai Editorial",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx153615-cIROQ9ZJzBXq.jpg",
  },
  {
    title: "SHAM",
    editorial: "Arechi Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx112209-c8E9ogHeQTsy.jpg",
  },
  {
    title: "Yorumoto Satsuko no Koufukuron",
    editorial: "Arechi Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx204049-26FTGLMngZGf.jpg",
  },
  {
    title: "The Echo Before Dawn",
    editorial: "Arechi Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx203190-gHYVYVdl4iCf.jpg",
  },
  {
    title: "Legend of the Galactic Heroes",
    editorial: "Arechi Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx41941-psPwjqsasYfG.png",
  },
  {
    title: "Wizardry Variants Daphne: Namonaki Saigo no Bouken",
    editorial: "Ediciones Babylon",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx205533-N9Pug3TxiMfF.jpg",
  },
  {
    title: "Now That We Draw",
    editorial: "Ediciones Babylon",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx161433-BJ3aSWX8CYwx.jpg",
  },
  {
    title: "Kamakura Shiyakusho Fuureki-ka",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx190603-ImH6zPQuCVnN.jpg",
  },
  {
    title: "Interstellar Violin",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx196441-xLpT2JGhJ9Wq.jpg",
  },
  {
    title: "Holiday Junction",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx102913-WRqyM6ydsW8e.jpg",
  },
  {
    title: "Chuck and the Girl",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx179374-HDoBI7W5hIgL.jpg",
  },
  {
    title: "Namima no Kodomo-tachi",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx132582-RBf1Kzh0SDFt.jpg",
  },
  {
    title: "Kyokuhoku no Geroy: 8-gatsu 17-nichi no Kaisen",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx196352-Y4liKdMxtvf8.jpg",
  },
  {
    title: "Marriage Laundry",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx182902-OfN8rN2tmS0m.jpg",
  },
  {
    title: "Tamon-san no Okashi na Tomodachi",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx190083-J88OeFaEunKw.jpg",
  },
  {
    title: "Myther",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx188600-by9WX0QetqTN.jpg",
  },
  {
    title: "Snow Globe Town",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx201386-YxnGtw5coiP0.jpg",
  },
  {
    title: "Hajime no Yuujin",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx202710-G5OtBdZNBmMO.jpg",
  },
  {
    title: "Sins",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx210967-mKJfOSK09LxD.jpg",
  },
  {
    title: "Si Land",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx199494-RsX8zwz8o1cE.png",
  },
  {
    title: "The Serenade of Spring Thunder",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx189489-0kaFcCFK2Poi.jpg",
  },
  {
    title: "Perfectly Fine on My Own, So My Fiancé Can Twist in the Wind",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187039-40X9G40Ek0WA.jpg",
  },
  {
    title: "Hoteri Hotette First Kiss",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx148414-tcZY7kWS1uFN.jpg",
  },
  {
    title: "The Happiest In The World!",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx206887-XmolgAW52WSv.png",
  },
  {
    title: "Color Collection: PARADE",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx176165-D8f6MUIcoOrd.jpg",
  },
  {
    title: "Only My Psycho",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx185157-pdpBglhLymIi.png",
  },
  {
    title: "Toudaimori to Kamome no Ko",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx166478-EeDZgfJoj13Y.png",
  },
  {
    title: "Barefoot Angel",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx136134-VovRmVxc8lao.jpg",
  },
  {
    title: "Tarou DON'T ESCAPE!",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx203532-qEzpSgdWyiSK.jpg",
  },
  {
    title: "Sound of a Blink",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx185523-jqY20TjJlMMK.jpg",
  },
  {
    title: "Delicious in Dungeon: The Adventurer's Bible",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx137907-sXmGOKbkvpVY.jpg",
  },
  {
    title: "The Summer Hikaru Died",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx190970-k3dpZS7OSQD7.jpg",
  },
  {
    title: "Suiheisen no Nella",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx186986-6O9VT7Fcr2tb.jpg",
  },
  {
    title: "Mushishi",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30418-8unnG2Y01lXX.jpg",
  },
  {
    title: "7-kakan Gentei Kanojo",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx180657-XasMggJrnTf6.jpg",
  },
  {
    title: "Girl Crush",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx128406-RnfgWNZFmgpF.jpg",
  },
  {
    title: "Yuzu the Pet Vet",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx105103-fiJinfcnoZNo.jpg",
  },
  {
    title: "Historie",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx32924-LIMg9fDPBi28.png",
  },
  {
    title: "THE ISEKAI DOCTOR: Any sufficiently advanced medical science is indistinguishable from magic.",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx144599-FXY0u4YOfcsm.jpg",
  },
  {
    title: "Prisoners of Twilight Town",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx196790-XN0TSuFEdcIx.jpg",
  },
  {
    title: "The Eminence in Shadow",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx106758-jtXpQYQqyNJv.jpg",
  },
  {
    title: "WITCHRIV",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx199999-O8TW8Ufc3sXv.png",
  },
  {
    title: "Kimi wa Boku no Risou no Kareshi",
    editorial: "Pika Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx195020-sX04PPkpUOPp.jpg",
  },
  {
    title: "Ganbarisugi Jigoku kara Dasshutsu Shimashita Report",
    editorial: "Fandogamia",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx205428-dwtvwFqzUYew.jpg",
  },
  {
    title: "Usagi no Princess",
    editorial: "Fandogamia",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx200399-2rS1WTXsowOO.jpg",
  },
  {
    title: "Kyatapi Land",
    editorial: "Fandogamia",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx188328-W0QDqEVlp25h.jpg",
  },
  {
    title: "Kutsu no Oto",
    editorial: "Devir Manga",
    coverUrl: "/covers/kutsu-no-oto.jpg",
  },
  {
    title: "The Failure at God School",
    editorial: "Devir Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx137526-YmxMhAo9VDFw.jpg",
  },
  {
    title: "Nippon Sangoku",
    editorial: "Devir Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx142098-ApKdONCkvE7V.jpg",
  },
  {
    title: "Kemushi",
    editorial: "Devir Manga",
    coverUrl: "/covers/kemushi.jpg",
  },
  {
    title: "What Six Survivors Told…",
    editorial: "Devir Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx121415-TCokScMGsyET.jpg",
  },
  {
    title: "Kamui Gaiden",
    editorial: "Devir Manga",
    coverUrl: "/covers/kamui-gaiden.jpg",
  },
  {
    title: "Haimiya Is Scary Cute",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx201773-ecGmhCRhfu05.jpg",
  },
  {
    title: "El arte de hacer villanos",
    editorial: "Ivrea",
    coverUrl: "/covers/el-arte-de-hacer-villanos.jpg",
  },
  {
    title: "Saint Seiya: The Lost Canvas - Meiou Shinwa Gaiden",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx55916-7nUoJsXCWa32.jpg",
  },
  {
    title: "Chainsmoker Cat",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx162552-WKi8h70EIdSX.jpg",
  },
  {
    title: "Shijou Saikyou no Deshi Kenichi",
    editorial: "Ivrea",
    coverUrl: "/covers/shijou-saikyou-no-deshi-kenichi.jpg",
  },
  {
    title: "The Greatest Estate Developer",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx140407-fJQr0fmqq1IO.png",
  },
  {
    title: "Chijou 100 meter de, Aimashou",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx116314-kS684PrAlI8j.png",
  },
  {
    title: "Yametai Futari",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx196741-rL5wuE3za009.jpg",
  },
  {
    title: "Mermaid Observation Diary",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx194325-o6vLyjjbA1TI.jpg",
  },
  {
    title: "Containment Zone Management",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187327-rbuNYq5n6wqk.jpg",
  },
  {
    title: "Just for Tonight: A One-Night Stand Yuri Anthology",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx199947-yd5RVhpmtDkV.jpg",
  },
  {
    title: "On the Way to Meet Mom",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187189-B5zA4zPh3UJA.jpg",
  },
  {
    title: "All Greens",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx196765-KpNh6wcX3Ui6.jpg",
  },
  {
    title: "Witching Hour",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx183054-va1wloRxLj4e.jpg",
  },
  {
    title: "Lost in the Cloud",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx131640-pkggtmw8VUwa.jpg",
  },
  {
    title: "Maison and the Man-Eating Apartment",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187845-Rl8bOJrlPj2W.jpg",
  },
  {
    title: "Vagabond: Perfect Edition",
    editorial: "Ivrea",
    coverUrl: "/covers/vagabond-perfect-edition.jpg",
  },
  {
    title: "Puella Magi Madoka Magica",
    editorial: "Ivrea",
    coverUrl: "/covers/puella-magi-madoka-magica.jpg",
  },
  {
    title: "Mahou Shoujo Madoka☆Magica: Walpurgis no Kaiten",
    editorial: "Ivrea",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx216205-HuroiAdsx7Kn.jpg",
  },
];

/**
 * Licencia cero. El nombre exacto de una editorial, como en la lista de
 * editoriales. Su tarjeta sale en Aciertos con el aviso de que no ha anunciado
 * novedades, sin portadas. No puntúa. Si esa editorial tiene títulos en
 * LICENSES, se muestran las portadas y este aviso no.
 */
export const ZERO_LICENSES: string[] = [
  "Ediciones Tomodomo",
  "Mangaline Ediciones",
  "Satori Ediciones",
];

/**
 * Aciertos provisionales de 2027, solo para probar el bingo y la lista.
 * Los títulos coinciden con el nombre en inglés de AniList.
 */
export const LICENSES_2027: LicenseAnswer[] = [
  {
    title: "Chainsaw Man",
    editorial: "Distrito Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx105778-euxXZEIfDY2u.png",
  },
  {
    title: "SPY x FAMILY",
    editorial: "Distrito Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx108556-NHjkz0BNJhLx.jpg",
  },
  {
    title: "Jujutsu Kaisen",
    editorial: "Distrito Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx101517-H3TdM3g5ZUe9.jpg",
  },
  {
    title: "One-Punch Man",
    editorial: "Distrito Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx74347-sZpmNJ5xLwRK.jpg",
  },
  {
    title: "Attack on Titan",
    editorial: "Distrito Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx53390-1RsuABC34P9D.jpg",
  },
  {
    title: "Frieren: Beyond Journey’s End",
    editorial: "Milky Way Ediciones",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx118586-CXKgWikBFQgS.jpg",
  },
  {
    title: "Delicious in Dungeon",
    editorial: "Milky Way Ediciones",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx86082-MXizJxzbijdd.jpg",
  },
  {
    title: "Mushishi",
    editorial: "Milky Way Ediciones",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30418-8unnG2Y01lXX.jpg",
  },
  {
    title: "Berserk",
    editorial: "Arechi Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30002-Cul4OeN7bYtn.jpg",
  },
  {
    title: "Legend of the Galactic Heroes",
    editorial: "Arechi Manga",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx41941-psPwjqsasYfG.png",
  },
  {
    title: "One Piece",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30013-BeslEMqiPhlk.jpg",
  },
  {
    title: "Naruto",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx30011-9yUF1dXWgDOx.jpg",
  },
  {
    title: "Demon Slayer: Kimetsu no Yaiba",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx87216-c9bSNVD10UuD.png",
  },
  {
    title: "My Hero Academia",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx85486-INqnYx8gL3eX.jpg",
  },
  {
    title: "Tokyo Ghoul",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx63327-glC9cDxYBja9.png",
  },
  {
    title: "Death Note",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30021-FE6kmrfpuKyb.jpg",
  },
  {
    title: "Fullmetal Alchemist",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30025-mpPVpCKFTowt.png",
  },
  {
    title: "Hunter x Hunter",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30026-uCvXMudMzmwI.jpg",
  },
  {
    title: "Bleach",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30012-1epmVfTSv2rr.png",
  },
  {
    title: "Vinland Saga",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30642-0mjRDkf4THpo.jpg",
  },
  {
    title: "Monster",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30001-Knby7l1jevE7.jpg",
  },
  {
    title: "Vagabond",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30656-9mW113O7rDnA.png",
  },
  {
    title: "Slam Dunk",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30051-5KJyPlO7z5F4.png",
  },
  {
    title: "20th Century Boys",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30003-E84fwIh22LAQ.jpg",
  },
  {
    title: "Nana",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30028-VJqBC1ar6AxE.png",
  },
  {
    title: "Haikyu!!",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx65243-mR4MnJFmfaOF.png",
  },
  {
    title: "Blue Lock",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx106130-yPNeuSu75ey1.jpg",
  },
  {
    title: "Dandadan",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx132029-prGF4gePdSKv.jpg",
  },
  {
    title: "Solo Leveling",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx105398-b673Vt5ZSuz3.jpg",
  },
  {
    title: "The Apothecary Diaries",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx99022-Hh2WdyNgR8HM.jpg",
  },
  {
    title: "Witch Hat Atelier",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx98263-kIeaTXrAbGkj.jpg",
  },
  {
    title: "Dragon Ball",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30042-4SetGiEbGc9x.jpg",
  },
  {
    title: "Akira",
    editorial: "Ediciones Tomodomo",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30664-JJq9tosQvlpW.jpg",
  },
  {
    title: "The 100 Girlfriends Who Really, Really, Really, Really, Really Love You",
    editorial: "Sekai Editorial",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx114416-XtRJ8tI9GtuI.jpg",
  },
  {
    title: "THE BREAKER",
    editorial: "Sekai Editorial",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx38586-F697FlJkHF9z.jpg",
  },
  {
    title: "Popotan",
    editorial: "Ivrea",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b51233-AibfkEYtxfZA.jpg",
  },
  {
    title: "Sgt Frog",
    editorial: "Ivrea",
    coverUrl: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30390-DdNDUiL4CYCJ.png",
  },
];

export const NO_NEWS = "Esta editorial no ha anunciado nuevas licencias.";

export type PublisherHits = {
  editorial: string;
  items: LicenseAnswer[];
  quiet: boolean;
};

export function licensesByPublisher(
  licenses: LicenseAnswer[] = LICENSES,
  quietPublishers: string[] = ZERO_LICENSES,
): PublisherHits[] {
  const groups = new Map<string, LicenseAnswer[]>();
  for (const license of licenses) {
    const editorial = license.editorial?.trim() ?? "";
    const title = license.title.trim();
    if (!editorial || !title) continue;
    const list = groups.get(editorial) ?? [];
    list.push(license);
    groups.set(editorial, list);
  }
  for (const name of quietPublishers) {
    const editorial = name.trim();
    if (!editorial || groups.has(editorial)) continue;
    groups.set(editorial, []);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "es"))
    .map(([editorial, items]) => ({
      editorial,
      items: [...items].sort((a, b) => a.title.localeCompare(b.title, "es")),
      quiet: items.length === 0,
    }));
}
