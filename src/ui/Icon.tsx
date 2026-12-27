/** Icons drawn on a 16x16 grid, in the colours of the island. */
const INK: Record<string, string> = {
  w: "#fbf0d8", c: "#d4c5b2", s: "#80758a", b: "#545b7e", d: "#373b60", r: "#cf4035", o: "#ee7440", y: "#fdb04e", l: "#ffe193",
  g: "#4f8148", h: "#98a640", t: "#9d6246", p: "#ee8499", k: "#fcb0ac", a: "#3a8689", f: "#a6d4b2", n: "#95243b",
};

const ART = {
  /** The way between the worlds. */
  globe: ["     aaaaaa     ", "   aahhaaffaa   ", "  ahhhhaaafffa  ", " ahhhhhhaaaafaa ", " aahhhhaaaaaaaa ", "aaaahhaaaahhhaaa", "aaaaahaaahhhhhaa", "afaaaaaaahhhhhaa", "affaahhaaahhhaaa", "aaaahhhhaaahaaaa", " aahhhhhaaaaaaa ", " aaahhhaaaaaffa ", "  aaahhaaaaffa  ", "   aaaaaaaaaa   ", "     aaaaaa     "],
  /** The mark of Vellixel: a V in shrine red that holds a cherry blossom. src/app/icon.svg is the same drawing. */
  logo: ["       kk       ", "oorr kkkkkk rrnn", "oorr kkyykk rrnn", " oorr kyyk rrnn ", " oorr kkkk rrnn ", "  oorr    rrnn  ", "  oorr    rrnn  ", "   oorr  rrnn   ", "   oorr  rrnn   ", "    oorrrrnn    ", "    oorrrrnn    ", "     oorrnn     ", "     oorrnn     ", "      oorr      ", "      oorr      ", "       or       "],
  torii: ["", " bbbbbbbbbbbbbb ", "bbbbbbbbbbbbbbbb", "  rrrrrrrrrrrr  ", "   rr  dd  rr   ", "   rr  dd  rr   ", " oooooooooooooo ", " rrrrrrrrrrrrrr ", "   or      or   ", "   or      or   ", "   or      or   ", "   or      or   ", "   or      or   ", "   or      or   ", "  ssss    ssss  "],
  box: ["", "    rr     ff   ", "   rrrr   faaf  ", "  rrrrrr  faaa  ", "   wwww   faaa  ", "   wdww  yfaaa  ", " tttttttttttttt ", " toooooooooooot ", " tttttttttttttt ", " tooooyyyyoooot ", " tooooyddyoooot ", " tooooyyyyoooot ", " toooooooooooot ", " tttttttttttttt "],
  plain: ["", "     g          ", "    ggg      s  ", "   ggggg    sss ", "   ggggg   sssss", "     t     ccsss", "       ww       ", "       ww       ", "    wwwwwwww    ", "     wwwwww     ", "      wwww      ", "       ww       ", " hhhhhhhhhhhhhh ", "hhhhhhhhhhhhhhhh", "tttttttttttttttt", " tttttttttttttt "],
  clock: ["", "     yyyyyy     ", "   yywwwwwwyy   ", "  ywwwwddwwwwy  ", "  ywwwwddwwwwy  ", " ywwwwwddwwwwwy ", " ywwwwwddwwwwwy ", " ywwwwwddwwwwwy ", " ywwwwwdddddwwy ", " ywwwwwwwwwwwwy ", " ywwwwwwwwwwwwy ", "  ywwwwwwwwwwy  ", "  ywwwwwwwwwwy  ", "   yywwwwwwyy   ", "     yyyyyy     "],
  book: ["", " rrrrrrr  rrrrrr", " rwwwwwwrrwwwwwr", " rwwwwwwwwwwwwwr", " rwsssswwssssswr", " rwwwwwwwwwwwwwr", " rwsssswwsssswwr", " rwwwwwwwwwwwwwr", " rwssswwwssssswr", " rwwwwwwwwwwwwwr", " rwsssswwssswwwr", " rwwwwwwwwwwwwwr", " rrrrrrwwrrrrrrr", "      rrrr      "],
  heart: ["", "   ooo    ooo   ", "  orrro  orrro  ", " orkkrroorrrrro ", " orkrrrrrrrrrro ", " orrrrrrrrrrrro ", " orrrrrrrrrrrno ", "  orrrrrrrrrno  ", "   orrrrrrrno   ", "    orrrrrno    ", "     orrrno     ", "      orno      ", "       oo       "],
  ask: ["", "  wwwwwwwwwwww  ", " wwwwwwwwwwwwww ", " wwwwwwddwwwwww ", " wwwwwwddwwwwww ", " wwwwwwddwwwwww ", " wwwwwwddwwwwww ", " wwwwwwwwwwwwww ", " wwwwwwddwwwwww ", " wwwwwwddwwwwww ", " wwwwwwwwwwwwww ", "  wwwwwwwwwwww  ", "     wwww       ", "     www        ", "     ww         "],
  help: ["", "     wwwwww     ", "    wwwwwwww    ", "   wwww  wwww   ", "   www    www   ", "          www   ", "         wwww   ", "        wwww    ", "       wwww     ", "       www      ", "       www      ", "                ", "       www      ", "       www      ", "       www      "],
  /** Two blocks with a road between them. */
  twin: ["", "", " kkkkkkkkkkkkkk ", " kppkkppkkppkkk ", " kppkkppkkppkkk ", " kkkkkkkkkkkkkk ", "", " wwwwwwwwwwwwww ", " wwwwwwwwwwwwww ", "", " kkkkkkkkkkkkkk ", " kppkkppkkppkkk ", " kppkkppkkppkkk ", " kkkkkkkkkkkkkk "],
  eraser: ["", "          kk    ", "         kkkk   ", "        kkkkkk  ", "       pkkkkkkk ", "      pppkkkkk  ", "     wpppkkk    ", "    wwwppkk     ", "   wwwwwpk      ", "  wwwwwww       ", "  cwwwww        ", "   cwww         ", "    cw          ", "", " ssssssssssssss "],
  undo: ["", "    ww          ", "   www          ", "  wwwwwwwww     ", " wwwwwwwwwwww   ", "  wwwwwwwwwwww  ", "   www     www  ", "    ww      ww  ", "            ww  ", "            ww  ", "           www  ", "    wwwwwwwww   ", "    wwwwwwww    "],
  redo: ["", "          ww    ", "          www   ", "     wwwwwwwww  ", "   wwwwwwwwwwww ", "  wwwwwwwwwwww  ", "  www     www   ", "  ww      ww    ", "  ww            ", "  ww            ", "  www           ", "   wwwwwwwww    ", "    wwwwwwww    "],
  blossom: ["", "      kkkk      ", "     kkkkkk     ", "  kk kkkkkk kk  ", " kkkkkkppkkkkkk ", " kkkkkppppkkkkk ", " kkkkppyyppkkkk ", "  kkppyyyyppkk  ", "    ppyyyypp    ", "   kkppyyppkk   ", "  kkkkppppkkkk  ", "  kkkkkppkkkkk  ", "  kkkkk  kkkkk  ", "   kkk    kkk   "],
  maple: ["       o        ", "      ooo       ", "  o   ooo   o   ", "  oo oorro oo   ", "  ooooorrooooo  ", "   oooorroooo   ", " o ooorrrrooo o ", " ooooorrrrooooo ", "  oorrrrrrrroo  ", "   oorrrrrroo   ", "    oorrrroo    ", "   ooorrrrooo   ", "   oo  tt  oo   ", "       tt       ", "       tt       ", "        tt      "],
  snow: ["       ww       ", "     w ww w     ", "      wwww      ", " w     ww     w ", " ww w  ww  w ww ", "  www  ww  www  ", " wwwww ww wwwww ", "     wwwwww     ", "     wwwwww     ", " wwwww ww wwwww ", "  www  ww  www  ", " ww w  ww  w ww ", " w     ww     w ", "      wwww      ", "     w ww w     ", "       ww       "],
  sun: ["       yy       ", "       yy       ", "  yy        yy  ", "  yy  yyyy  yy  ", "     yllllyy    ", "    ylllllyy    ", "    yllllyyy    ", "yy  yllllyyy  yy", "yy  ylllyyyy  yy", "    yyyyyyyo    ", "    yyyyyyoo    ", "     yyyooo     ", "  yy  oooo  yy  ", "  yy        yy  ", "       yy       ", "       yy       "],
  note: ["", "      pppppppp  ", "      pppppppp  ", "      pp    pp  ", "      pp    pp  ", "      pp    pp  ", "      pp    pp  ", "      pp    pp  ", "      pp    pp  ", "   ppppp ppppp  ", "  pppppppppppp  ", "  kpppp kppppp  ", "  kppp  kpppp   ", "   kk    kk     "],
  camera: ["", "", "    ccccc       ", "   cccccccc     ", " wwwwwwwwwwwwww ", " wwwwwwwwwwwyyw ", " bbbbsdddsbbbbb ", " bbbsdaaadsbbbb ", " bbbdafaaadbbbb ", " bbbdaaaaadbbbb ", " bbbdaaaaadbbbb ", " bbbsdaaadsbbbb ", " bbbbsdddsbbbbb ", " cccccccccccccc "],
  island: ["", "      pppp      ", "    ppkkkppp    ", "    pkkkpppp    ", "    pppppppp    ", "      pttp      ", "       tt       ", "    hhhtthhh    ", "  hhhhhtthhhhh  ", " hhggghhhhhgghh ", " lllllllllllllll", "  ttttttttttt   ", " f ttttttttt f  ", "aafaaatttaaafaaa", " aaaaaaaaaaaaaa ", "   aaaaaaaaaa   "],
  turn: ["", "     wwwwww  w  ", "   wwwwwwwww w  ", "  www     wwww  ", "  ww     wwwww  ", " ww             ", " ww             ", " ww             ", "             ww ", "             ww ", "  wwwww     ww  ", "  wwww     www  ", "  w wwwwwwwww   ", "  w  wwwwww     "],
  pause: ["", "", "", "   wwwww wwwww  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   wwwcs wwwcs  ", "   sssss sssss  "],
  play: ["", "", "    hh          ", "    hhhh        ", "    hhhhhh      ", "    hhhhhhhh    ", "    hhhhhhhhhh  ", "    hhhhhhhhhh  ", "    hhhhhhhggg  ", "    hhhhhggg    ", "    hhhggg      ", "    hggg        ", "    gg          "],
  close: ["", "", "  www      www  ", "  wwww    wwww  ", "   wwww  wwww   ", "    wwwwwwww    ", "     wwwwww     ", "      wwww      ", "      wwww      ", "     wwwwww     ", "    wwwwwwww    ", "   wwww  wwww   ", "  wwww    wwww  ", "  www      www  "],
  plus: ["", "", "", "       ww       ", "       ww       ", "       ww       ", "       ww       ", "   wwwwwwwwww   ", "   wwwwwwwwww   ", "       ww       ", "       ww       ", "       ww       ", "       ww       "],
  minus: ["", "", "", "", "", "", "", "   wwwwwwwwww   ", "   wwwwwwwwww   "],
  bin: ["", "      wwww      ", "  wwwwwwwwwwww  ", "  wwwwwwwwwwww  ", "", "   wwwwwwwwww   ", "   ww ww ww w   ", "   ww ww ww w   ", "   ww ww ww w   ", "   ww ww ww w   ", "   ww ww ww w   ", "   ww ww ww w   ", "   wwwwwwwwww   ", "    wwwwwwww    "],
  coin: ["", "     yyyyyy     ", "   yylllllloo   ", "  yllllllllyoo  ", "  yllyyyyllyoo  ", " yllyddddyllyoo ", " yllyddddyllyoo ", " yllyddddyllyoo ", " yllyddddyllyoo ", "  yllyyyyllyoo  ", "  yllllllllyoo  ", "   yylllllloo   ", "     yooooo     "],
  people: ["", "     dddd       ", "    dddddd      ", "    dkkkkd dd   ", "    dkkkkddddd  ", "     kkkk dkkd  ", "   rrrrrrrkkkk  ", "  rrrrrrrrrkk   ", "  rrwrrrwrraaa  ", "  rrrwwwrrraaaa ", "  rrrrrrrrraaaa ", "  nnnnnnnnnaaaa ", "  rrrrrrrrraaaa ", "  rrrrrrrrraaaa "],
  walk: ["", "      dddd      ", "     dkkkkd     ", "     dkkkk      ", "      kkk       ", "     rrrrr      ", "    rrrrrrr     ", "   kk rrrr kk   ", "   k  rrrr  k   ", "      nnnn      ", "      aaaaa     ", "     aaa aaa    ", "    aaa   aaa   ", "   ddd     dd   ", "   d       ddd  "],
  mood: ["", "     llllll     ", "   llllllllyy   ", "  lllllllllyyy  ", "  lldllllldyyy  ", " llldlllllldyyo ", " lllllllllllyyo ", " lllllllllllyyo ", " lldllllllldyyo ", "  lldlllllldyo  ", "  yyyddddddyyo  ", "   yyyyyyyyoo   ", "     yooooo     "],
  layers: ["", "       hh       ", "     hhhhhh     ", "   hhhhhhhhhh   ", " hhhhhhhhhhhhhh ", "   hhhhhhhhhh   ", " yy  hhhhhh  yy ", " yyyy  hh  yyyy ", "   yyyyyyyyyy   ", " aa  yyyyyy  aa ", " aaaa  yy  aaaa ", "   aaaaaaaaaa   ", "     aaaaaa     ", "       aa       "],
  home: ["", "       tt       ", "     tttttt     ", "   tttttttttt   ", " tttttttttttttt ", "tttttttttttttttt", "  cwwwwwwwwwwc  ", "  cwwwwwwwwwwc  ", "  cwyywwwddwwc  ", "  cwyywwwddwwc  ", "  cwwwwwwddwwc  ", "  cwwwwwwddwwc  ", "  cwwwwwwddwwc  ", "  ssssssssssss  "],
  shop: ["", "  t          t  ", " rrwwrrwwrrwwrr ", " rrwwrrwwrrwwrr ", " rrwwrrwwrrwwrr ", " nnccnnccnnccnn ", "  t          t  ", "  t  gg  yy  t  ", "  t gggg yyy t  ", " tttttttttttttt ", " toooooooooooot ", " toooooooooooot ", " tttttttttttttt ", "  t          t  "],
  work: ["", "   bbbbbbbb     ", "  bbssssssbbb   ", "  bsscccsssbb   ", "  bbssssssbbb   ", "   bbbttbbb     ", "      tt        ", "      tt        ", "      tt        ", "      tt        ", "      tt        ", "      tt        ", "      tt        ", "      tt        "],
  lock: ["", "     ssssss     ", "    ss    ss    ", "    ss    ss    ", "    ss    ss    ", "  yyyyyyyyyyyy  ", "  ylllllllllyo  ", "  yllllddlllyo  ", "  yllllddlllyo  ", "  ylllllddllyo  ", "  yllllddlllyo  ", "  ylllllllllyo  ", "  yooooooooooo  "],
  fire: ["", "       o        ", "       oo       ", "      ooo  o    ", "    o ooo oo    ", "    oooyoooo    ", "   oooyyyoooo   ", "   ooyyyyyooo   ", "  oooyyllyyoo   ", "  ooyylllyyooo  ", "  ooyylllyyooo  ", "   oyyllllyoo   ", "   ooylllyyoo   ", "     oyyyoo     "],
  fast: ["", "", " hh     hh      ", " hhhh   hhhh    ", " hhhhhh hhhhhh  ", " hhhhhhhhhhhhhh ", " hhhhhhhhhhhhhhh", " hhhhhhhgggggggg", " hhhhhg hhhhhg  ", " hhhg   hhhg    ", " hg     hg      "],
  install: ["", "       ww       ", "       ww       ", "       ww       ", "       ww       ", "   ww  ww  ww   ", "   www ww www   ", "    wwwwwwww    ", "     wwwwww     ", "      wwww      ", "       ww       ", "  oo        oo  ", "  oo        oo  ", "  oooooooooooo  ", "  oooooooooooo  "],
  scroll: ["", "  tttttttttttt  ", " tddddddddddddt ", "  tttttttttttt  ", "   wwwwwwwwww   ", "   wsssssswww   ", "   wwwwwwwwww   ", "   wssssssssw   ", "   wwwwwwwwww   ", "   wsssswrrww   ", "   wwwwwwrrww   ", "   wwwwwwwwww   ", "  tttttttttttt  ", " tddddddddddddt ", "  tttttttttttt  "],
  menu: ["", "", "  wwwwwwwwwwww  ", "  wwwwwwwwwwww  ", "", "", "  wwwwwwwwwwww  ", "  wwwwwwwwwwww  ", "", "", "  wwwwwwwwwwww  ", "  wwwwwwwwwwww  "],
  yes: ["", "", "             hh ", "            hhh ", "           hhh  ", "          hhh   ", " hh      hhh    ", " hhh    hhh     ", "  hhh  hhh      ", "   hhhhhh       ", "    hhhh        ", "     hh         "],
  /** The town hall: a keep with two roofs. */
  hall: ["       yy       ", "      bbbb      ", "    bbbbbbbb    ", "  bbbbbbbbbbbb  ", "    wwwwwwww    ", "    wddwwddw    ", "    wwwwwwww    ", "   bbbbbbbbbb   ", " bbbbbbbbbbbbbb ", "   wwwwwwwwww   ", "   wddwddwddw   ", "   wwwwwwwwww   ", "  ssssssssssss  ", " ssssscddcsssss ", " ssssscddcsssss ", "ssssssddddssssss"],
  stats: ["", " s              ", " s          hh  ", " s          hh  ", " s          hh  ", " s      yy  hh  ", " s      yy  hh  ", " s      yy  hh  ", " s  aa  yy  hh  ", " s  aa  yy  hh  ", " s  aa  yy  hh  ", " s  aa  yy  hh  ", " s  aa  yy  hh  ", " ssssssssssssss "],
  storm: ["", "     cccc       ", "   ccccccccc    ", "  ccwwccccccc   ", " cccccccccccccc ", " ssccccccccccss ", "  ssssssssssss  ", "      yyyy      ", "     yyyy       ", "    yyyyyy      ", "      yyy       ", "     yyy        ", "     yy         ", "    yy          ", "    y           "],
  ship: ["", "       t        ", "       twww     ", "    ww twwwww   ", "   www trrwww   ", "  wwww twwwww   ", "  wrrw trrwww   ", "  wwww twwww    ", "       t        ", " tttttttttttttt ", " nttttttttttttn ", "  nttttttttttn  ", "   nnnnnnnnnn   ", " aa  aaa  aaa  a", "aaaaaaaaaaaaaaaa", ""],
  sub: ["", "       ss       ", "       s        ", "       s        ", "     yyyyo      ", "     yyyyo      ", "   yyyyyyyyyo   ", "b yyyyyyyyyyyo  ", "bryaayaayaayyol ", "bryffyffyffyyoll", "bryaayaayaayyol ", "b yyyyyyyyyyyo  ", "   ooooooooo    ", "                ", "  f    f     f  "],
  find: ["", "    yyyyyy      ", "   yyyyyyyy     ", "  yyccccccyy    ", " yyccwwccccyy   ", " yycwwcccccyy   ", " yycwccccccyy   ", " yyccccccccyy   ", " yyccccccccyy   ", "  yyccccccyy    ", "   yyyyyyyyyy   ", "    yyyyyynnnn  ", "           nnnn ", "            nnn ", "             n  "],
  gift: ["", "    yy    yy    ", "   y  y  y  y   ", "   y   yy   y   ", "    yyyyyyyy    ", " rrrrrryyrrrrrr ", " rooooryyroooor ", " rrrrrryyrrrrrr ", "  nnnnnyynnnnn  ", "  rooooyyooorr  ", "  rooooyyooorr  ", "  rooooyyooorr  ", "  rooooyyooorr  ", "  rrrrryyrrrrr  ", "  nnnnnyynnnnn  "],
  beast: ["", "  w          w  ", "  ww        ww  ", "  wwn      nww  ", "   nnnnnnnnnn   ", "  nrrrrrrrrrrn  ", " nrrwwrrrrwwrrn ", " nrrwdrrrrdwrrn ", " nrrrrrrrrrrrrn ", " nrrrroorroorrn ", " nrrrrrrrrrrrrn ", "  nrwdwdwdwdrn  ", "  nrddddddddrn  ", "   nrwdwdwdrn   ", "    nnnnnnnn    "],
  rocket: ["", "       ww       ", "      wwww      ", "     wwwwcc     ", "     wffacc     ", "     wfaacc     ", "     wwwwcc     ", "     wwwwcc     ", "    rwwwwccn    ", "   rrwwwwccnn   ", "   rrwwwwccnn   ", "   rr yyyy nn   ", "      yllo      ", "      ylo       ", "       o        "],
  star: ["", "       yy       ", "       yy       ", "      yllo      ", "      yllo      ", "     yllllo     ", " yyyyllllllyyyo ", "  yllllllllllo  ", "    yllllllo    ", "    yllllllo    ", "   yllloolllo   ", "   yllo  ollo   ", "  yyo      ooo  "],
  /** A ready-made quarter: a pagoda, a house and a cherry tree on one piece of ground. */
  plan: ["       y        ", "      oro    l  ", "    oorrrnn lyl ", "      wdw    l  ", "     orrrn      ", "   oorrrrrnn    ", "     wwdww  pp  ", "  t  wwdww pkkp ", " ttt wwdww pkppp", "tttttwwdwwhpppp ", " wdwhhllhhhhtthh", "hwdwhhllhhhhtthh", "tthhhhhllhhhhhtt", "  tthhhhllhhtt  ", "    tthhhhtt    ", "      tttt      "],
  zone: ["", "       ww       ", "     wwffww     ", "   wwffffffww   ", " wwffffrrffffww ", "wffffrrrrrrffffw", "wfffrrrrrrrrfffw", "wffffwwwwwwffffw", "wffffwwddwwffffw", " wwffwwddwwffww ", "   wwffffffww   ", "     wwffww     ", "       ww       "],
  upgrade: ["", "       yy       ", "      yyyy      ", "     yyyyyy     ", "    yyyyyyyy    ", "   yyyyyyyyyy   ", "      yyyy      ", "      yyyy      ", "      yooy      ", "                ", "    wwwwwwww    ", "   bbbbbbbbbb   ", "    wddwwddw    ", "    wddwwddw    ", "    wwwddwww    ", "   ssssssssss   "],
  gate: ["", "     ssssss     ", "   sscccccss    ", "  ssaaaaaacss   ", "  saaffffaacs   ", " ssaffwwffass   ", " scafwllwfacs   ", " scafwllwfacs   ", " scaffwwffacs   ", " ssaaffffaass   ", "  saaaaaaaas    ", "  ssaaaaaass    ", " ssssaaaassss   ", " sccssssssccs   ", "ssssssssssssss  "],
  map: ["", "  ww            ", " wwwwww    wwww ", " wllllwwwwwwllw ", " wlhhllllllhhlw ", " wlhhhllaaahhlw ", " wllhhllaaalllw ", " wlllllaaaalllw ", " wllraaaallrllw ", " wlrrraallrrrlw ", " wllrllhhllrllw ", " wlllllhhhllllw ", " wwwwllllllwwww ", "    wwwwwwww    "],
  farm: ["", "       l        ", "   l  lyl  l    ", "  lyl lyl lyl   ", "  lyl lyl lyl   ", "  lyl  y  lyl   ", "   y   g   y    ", "   g g g g g    ", "   gg  g  gg    ", "    g  g  g     ", "    gg g gg     ", "     ggggg      ", "    rrrrrrr     ", "      ggg       ", "     g g g      "],
  no: ["", "", "  oo        oo  ", "  ooo      ooo  ", "   ooo    ooo   ", "    ooo  ooo    ", "     oooooo     ", "      oooo      ", "     oooooo     ", "    ooo  ooo    ", "   ooo    ooo   ", "  ooo      ooo  ", "  oo        oo  "],
  gear: ["", "      wwww      ", "      wccs      ", "  ww wwccss ss  ", "  wwwwccccssss  ", "   wwcccccccs   ", "  wwcccddcccss  ", "wwwccdd ddccsss ", "wwcccd   dcccss ", "wcccdd  ddcccss ", "  cccdddddccs   ", "  wccccdccccs   ", "  wwcccccccsss  ", "  cc sccccs ss  ", "      cccs      ", "      ssss      "],
  /** An island on a turning arrow, and an eye. */
  spin: ["     wwwww      ", "   wwwwwwww w   ", "  www    wwww   ", " www      www   ", " ww      wwww   ", "       hh       ", "     hhhhhh     ", "   hhhhhhhhhh   ", " hhhhhhhhhhhhhh ", " tthhhhhhhhhhtt ", "   tthhhhhhtt ww", "   wwwtthhtt  ww", "   www  tt   www", "   wwwww   wwww ", "   w  wwwwwwww  ", "        wwww    "],
  eye: ["", "", "", "     wwwwww     ", "   wwwwwwwwww   ", "  wwwffaaffwww  ", " wwwffaaaaffwww ", "wwwwfaaddaafwwww", "wwwwfaaddaafwwww", " wwwffaaaaffwww ", "  wwwffaaffwww  ", "   wwwwwwwwww   ", "     wwwwww     "],
  /** A target with an arrow, and a drop of water. */
  aim: ["", "    rrrrrr   tt ", "  rrrrrrrrr ttt ", "  rrwwwwwwttt   ", " rrwwwwwwttwrr  ", " rwwwrrrttwwwr  ", " rwwrrrttrrwwr  ", " rwwrrwtrrrwwr  ", " rwwrrwwrrrwwr  ", " rwwrrrrrrwwwr  ", " rrwwrrrrwwwrr  ", "  rrwwwwwwwrr   ", "  rrrrrrrrrrr   ", "    rrrrrrr     "],
  drop: ["", "       ff       ", "       ff       ", "      ffww      ", "      ffww      ", "     ffwwww     ", "    fffwwwww    ", "    ffwwwwww    ", "   ffwwwwwwww   ", "   ffwwwwwwww   ", "   ffwwwwwwww   ", "   fffwwwwwww   ", "    ffwwwwww    ", "     wwwwww     "],
  lamp: ["", "     llllll     ", "    llllllll    ", "   llllllllll   ", "   llwwllllll   ", "   llwllllyyl   ", "   llllllyyyl   ", "    lllllyyl    ", "     llllll     ", "      yyyy      ", "      ssss      ", "      ssss      ", "       ss       "],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ART;

const paths = new Map<IconName, [string, string][]>();

function pathsOf(name: IconName): [string, string][] {
  let p = paths.get(name);
  if (!p) {
    const by = new Map<string, string>();
    ART[name].forEach((row, y) => {
      for (const m of row.matchAll(/([a-z])\1*/g)) by.set(m[1], `${by.get(m[1]) ?? ""}M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`);
    });
    p = [...by].map(([c, d]) => [INK[c], d]);
    paths.set(name, p);
  }
  return p;
}

export default function Icon({ name, size = 32 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {pathsOf(name).map(([fill, d]) => (
        <path key={fill} fill={fill} d={d} />
      ))}
    </svg>
  );
}
