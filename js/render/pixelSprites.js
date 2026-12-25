/**
 * pixelSprites.js — 純程式定義的 8-bit 像素角色與物件點陣字典
 * 想新增角色造型：在 PALETTE 補色碼，再在 SPRITES 新增矩陣即可。
 */

export const PALETTE = {
  '.': null,
  'k': '#0e0b14', // 深黑描邊
  'w': '#f4efe6', // 米白
  'g': '#9096ad', // 鐵灰
  'd': '#4c4e66', // 暗灰
  's': '#f2c6a0', // 膚色
  'r': '#e84855', // 鮮紅
  'n': '#9e2632', // 深紅
  'y': '#f5c542', // 亮黃
  'o': '#e88b35', // 橘色
  'b': '#5c8df6', // 亮藍
  'm': '#2d53a8', // 深藍
  't': '#38b6a8', // 青綠
  'e': '#1e6e65', // 深青
  'p': '#a875f8', // 紫
  'v': '#6b3fb8', // 深紫
  'h': '#8f5d38', // 棕
  'l': '#7be082', // 螢光綠
  'c': '#fff5b8', // 淡黃高光
};

export const SPRITES = {
  // 經典紅黃復古電車（28x16，車頭朝右）
  trolley: [
    '......kkkk....kkkk..........',
    '.......kk......kk...........',
    '......kggggggggggk..........',
    '..kkkkkkkkkkkkkkkkkkkkkk....',
    '.kyyyyyyyyyyyyyyyyyyyyyyk...',
    '.krrrrrrrrrrrrrrrrrrrrrrk...',
    '.krkkwkkrkkwkkrkkwkkrkcyk...',
    '.krkbbkkrkbbkkrkbbkkrkcykk..',
    '.krkkkkkrkkkkkrkkkkkrkccyck.',
    '.krrrrrrrrrrrrrrrrrrrrrrrk..',
    '.kyyyyyyyyyyyyyyyyyyyyyyyk..',
    '.kdddddddddddddddddddddddk..',
    '..kkdkdkkdkdkkdkdkkdkdkk....',
    '...kk...kk....kk...kk.......',
    '...kdk..kdk...kdk..kdk......',
    '....k....k.....k....k.......',
  ],

  // 倒楣路人（12x12）
  person: [
    '....kkkk....',
    '...kssssk...',
    '...kskskk...',
    '...kssssk...',
    '....kkkk....',
    '..kkbbbbkk..',
    '.ksbbyybbsk.',
    '.k.kbbbbk.k.',
    '...kmmmmk...',
    '...kmd.dk...',
    '...kd..dk...',
    '...kk..kk...',
  ],

  // 哲學家（12x12，白鬍子＋捲軸）
  philosopher: [
    '....kkkk....',
    '...kwwwwk...',
    '...kskskk...',
    '...kwwwwk...',
    '..kwwwwwk...',
    '..kkttttkk..',
    '.kwtteettwk.',
    '.k.kttttk.k.',
    '...kttttk...',
    '...kte.ek...',
    '...ks..sk...',
    '...kk..kk...',
  ],

  // 富豪（12x12，高帽＋金領帶）
  rich: [
    '...kkkkkk...',
    '...kddddk...',
    '..kkkkkkkk..',
    '...kssssk...',
    '...kskskk...',
    '..kkddddkk..',
    '.kdddyydddk.',
    '..kddyyddk..',
    '...kddddk...',
    '...kd..dk...',
    '...kk..kk...',
    '............',
  ],

  // 暴躁大白鵝（12x12）
  goose: [
    '......kkk...',
    '.....kwwwk..',
    '.....kwkwo..',
    '.....kwoook.',
    '.....kwwwk..',
    '....kwwwk...',
    '..kkwwwwk...',
    '.kwwwwwwk...',
    '.kwwgwwwk...',
    '..kkwwwkk...',
    '...ko.ok....',
    '..kko.okk...',
  ],

  // 橘貓（12x12）
  cat: [
    '..k......k..',
    '.kok.kk.kok.',
    '.koooooook..',
    '.kokwkwkok..',
    '.koookoook..',
    '..koooook...',
    '.koooyyook..',
    '.kooooookk..',
    '..koooook.k.',
    '..ko.o.ok.k.',
    '..kk.k.kk...',
    '............',
  ],

  // AI 機器人（12x12）
  robot: [
    '.....kk.....',
    '.....kr.....',
    '..kkkkkkkk..',
    '.kggggggggk.',
    '.kgkttktkgk.',
    '.kggggggggk.',
    '..kkkkkkkk..',
    '.kggyyyyggk.',
    '.kdkgddgkdk.',
    '...kg..gk...',
    '...kg..gk...',
    '..kkk..kkk..',
  ],

  // 神秘問號盲盒（12x12）
  box: [
    '.kkkkkkkkkk.',
    'khhhhhhhyyhk',
    'khpppppppphk',
    'khppyyyyppkh',
    'khppy..yppkh',
    'khpp..yyppkh',
    'khpp..y.ppkh',
    'khpp....ppkh',
    'khpp..y.ppkh',
    'khpppppppphk',
    'khhhhhhhhhhk',
    '.kkkkkkkkkk.',
  ],

  // 珍珠奶茶＋雞排（12x12）
  boba: [
    '......kk....',
    '.....kpk....',
    '...kkkkkkk..',
    '..kwwwwwwwk.',
    '..kwyyyyywk.',
    '..kwyyyyywk.',
    '..kwykykywk.',
    '..kkykkykkk.',
    '...kkykkyk..',
    'oookkkkkkk..',
    'ohhhhhhhok..',
    '.oooooooo...',
  ],

  // 舊伺服器／硬碟（12x12）
  server: [
    '.kkkkkkkkkk.',
    'kddddddddddk',
    'kdgllggllgdk',
    'kddddddddddk',
    'kdggrgggrgdk',
    'kddddddddddk',
    'kdgttggttgdk',
    'kddddddddddk',
    'kdyyyyyyyydk',
    'kddddddddddk',
    'kkkkkkkkkkkk',
    '..kk....kk..',
  ],

  // 複製人（12x12，戴反紅帽）
  clone: [
    '...kkkkkk...',
    '..krrrrrrk..',
    '...kssssk...',
    '...kskskk...',
    '...kssssk...',
    '..kkyyyykk..',
    '.ksyykkyysk.',
    '...kyyyyk...',
    '...kbbbbk...',
    '...kb..bk...',
    '...kk..kk...',
    '............',
  ],

  // 幽靈（12x12）
  ghost: [
    '...kkkkkk...',
    '..kwwwwwwk..',
    '.kwwkwwkwwk.',
    '.kwwwwwwwwk.',
    '.kwwwkkwwwk.',
    '.kwwwwwwwwk.',
    '.kwwtwwtwwk.',
    '.kwwwwwwwwk.',
    '.kwwwwwwwwk.',
    '.kwkwwkwkwk.',
    '.k..kk..k...',
    '............',
  ],

  // 西裝律師（12x12，提公事包）
  lawyer: [
    '....kkkk....',
    '...kssssk...',
    '...kskskk...',
    '...kssssk...',
    '..kkddddkk..',
    '.kdddrdddkk.',
    '..kdddddhhhk',
    '...kddddkhkk',
    '...kd..dk...',
    '...kk..kk...',
    '............',
    '............',
  ],

  // 黃色橡皮鴨（12x12）
  duck: [
    '....kkkk....',
    '...kyyyyk...',
    '..kyykyyyk..',
    '.kooyyyyyk..',
    '..kkyyyykk..',
    '.kyyyyyyyyk.',
    'kyyycyyyyyyk',
    'kyyyyyyyyyyk',
    '.kyyyyyyyyk.',
    '..kkkkkkkk..',
    '............',
    '............',
  ],

  // 紅按鈕（12x12）
  button: [
    '............',
    '...kkkkkk...',
    '..krrrrrrk..',
    '.krrccccrrk.',
    '.krrrrrrrrk.',
    '.krrnnnnrrk.',
    'kkddddddddkk',
    'kdggggggggdk',
    'kddddddddddk',
    'kkkkkkkkkkkk',
    '............',
    '............',
  ],

  // 黃金氣墊／錢袋（12x12）
  gold: [
    '....kkkk....',
    '...kyyyyk...',
    '..kkkkkkkk..',
    '.kyyyyyyyyk.',
    'kyyycyyycyyk',
    'kyykykykyyyk',
    'kyyycyyycyyk',
    'kyyyyyyyyyyk',
    '.kyyyyyyyyk.',
    '..kkkkkkkk..',
    '............',
    '............',
  ],

  // 存檔磁片／紀錄（12x12）
  disk: [
    '.kkkkkkkkkk.',
    'kbbbbbbwwbbk',
    'kbbwwbbwwbbk',
    'kbbwwwwwwbbk',
    'kbbbbbbbbbbk',
    'kbbwwwwwwbbk',
    'kbwggggggwbk',
    'kbwwwwwwwwbk',
    'kbwggggggwbk',
    'kbwwwwwwwwbk',
    'kkkkkkkkkkkk',
    '............',
  ],

  // 反向列車（16x12，車頭朝左）
  train: [
    '....kkkkkkkkkk..',
    '...kbbbbbbbbbbk.',
    '..kbbbbbbbbbbbbk',
    '.kcykbbwkbbwkbbk',
    'kccykbbkbbbkbkbk',
    '.kcykbbbbbbbbbbk',
    '.kgggggggggggggk',
    '.kdddddddddddddk',
    '..kkdkkdkkdkkdk.',
    '...kk..kk..kk...',
    '................',
    '................',
  ],

  // 電車長（12x12）
  operator: [
    '...kkkkkk...',
    '..kmmwwmmk..',
    '...kssssk...',
    '...kskskk...',
    '..kkmmmmkk..',
    '.ksmyyyymyk.',
    '...kmmmmk...',
    '...kddddk...',
    '...kd..dk...',
    '...kk..kk...',
    '............',
    '............',
  ],

  // 頭骨（事故標記 10x10）
  skull: [
    '..kkkkkk..',
    '.kwwwwwwk.',
    'kwwkwwkwwk',
    'kwkkwwkkwk',
    'kwwwwwwwwk',
    '.kwwkkwwk.',
    '.kwkwwkwk.',
    '..kkkkkk..',
    '..........',
    '..........',
  ],

  // 柴犬／小狗（12x12）
  dog: [
    '..kk....kk..',
    '.kook..kook.',
    '.koooooook..',
    '.kowwwwoook.',
    '.kowkwwkwok.',
    '.kwwkwwkwwk.',
    '..kwwkkwwk..',
    '..kwwrrwwk..',
    '.koooooook..',
    '..kowwwook..',
    '..ko.oo.ok..',
    '..kk.kk.kk..',
  ],

  // 考卷（12x12）
  exam: [
    '.kkkkkkkkkk.',
    'kwwwwwwwwwwk',
    'kwrrwrrwggwk',
    'kwwrwrwwwwwk',
    'kwrrwrrwggwk',
    'kwwwwwwwwwwk',
    'kwggggggggwk',
    'kwwwwwwwwwwk',
    'kwggggggrrwk',
    'kwwwwwwwrrwk',
    'kwwwwwwwwwwk',
    '.kkkkkkkkkk.',
  ],

  // 手機（12x12）
  phone: [
    '..kkkkkkkk..',
    '..kddddddk..',
    '..kdbbbbdk..',
    '..kdbccbdk..',
    '..kdbbbbdk..',
    '..kdbllbdk..',
    '..kdbbbbdk..',
    '..kdbbbbdk..',
    '..kddddddk..',
    '..kddwwddk..',
    '..kddddddk..',
    '..kkkkkkkk..',
  ],

  // 冰美式／咖啡杯（12x12）
  coffee: [
    '...w...w....',
    '....w...w...',
    '...w...w....',
    '.kkkkkkkk...',
    '.khhhhhhkkk.',
    '.kwwwwwwk.k.',
    '.kwwwwwwk.k.',
    '.kwwwwwwkkk.',
    '.kttttttk...',
    '..kwwwwk....',
    '.kkkkkkkk...',
    '..kkkkkk....',
  ],

  // 外星人（12x12）
  alien: [
    '...kkkkkk...',
    '..kllllllk..',
    '.kllllllllk.',
    '.klkkllkklk.',
    '.klkkllkklk.',
    '.kllllllllk.',
    '..kllkkllk..',
    '...kkkkkk...',
    '..kkllllkk..',
    '.kl.kllk.lk.',
    '....kl.k....',
    '...kk..kk...',
  ],

  // 小暴龍（12x12）
  dino: [
    '.....kkkkk..',
    '....klllllkk',
    '....klkllllk',
    '....kllllllk',
    '....kllkkkk.',
    '....kllllk..',
    '.k..kllllk..',
    'kllklllllk..',
    '.kllllllkk..',
    '..kllkllk...',
    '..kl..kl....',
    '..kk..kk....',
  ],

  // 蛋糕／火鍋（12x12）
  cake: [
    '.....rr.....',
    '....krrk....',
    '....kyyk....',
    '..kkkkkkkk..',
    '.kwwwwwwwwk.',
    '.kwrrwwrrwk.',
    '.kkkkkkkkkk.',
    '.khhhhhhhhk.',
    '.kyyyyyyyyk.',
    '.khhhhhhhhk.',
    'kkkkkkkkkkkk',
    '.kkkkkkkkkk.',
  ],

  // 炸彈／躲避球（12x12）
  bomb: [
    '......koyk..',
    '.....ko.k...',
    '....kkkkk...',
    '...kdddddk..',
    '..kddggdddk.',
    '.kddgwwgdddk',
    '.kdddddddddk',
    '.kdddddddddk',
    '.kddrrrrdddk',
    '..kdddddddk.',
    '...kdddddk..',
    '....kkkkk...',
  ],

  // 課本／筆記本（12x12）
  book: [
    '..kkkkkkkk..',
    '.kbbbbbbbbk.',
    '.kbwwwwwwbk.',
    '.kbmbbbmbwk.',
    '.kbbbbbbbbk.',
    '.kbyyyyyybk.',
    '.kbbbbbbbbk.',
    '.kbmbbbmbwk.',
    '.kbbbbbbbbk.',
    '.kwwwwwwwwk.',
    '.kggwwggwwk.',
    '..kkkkkkkk..',
  ],

  // 衛生紙／馬桶（12x12）
  toilet: [
    '..kkkkkk....',
    '..kwwwwk....',
    '..kwbbwk....',
    '..kwwwwk....',
    '..kkkkkkkk..',
    '.kwwwwwwwwk.',
    '.kwggggggwk.',
    '..kwwwwwwk..',
    '...kwwwwk...',
    '...kwwwwk...',
    '..kwwwwwwk..',
    '..kkkkkkkk..',
  ],

  // Wi-Fi 路由器（12x12）
  wifi: [
    '..kkkkkkkk..',
    '.k........k.',
    'k..kkkkkk..k',
    '..k......k..',
    '...kttttk...',
    '....kkkk....',
    '.....tt.....',
    '..kkkkkkkk..',
    '.kddddddddk.',
    '.kdgllggrdk.',
    '.kkkkkkkkkk.',
    '..k......k..',
  ],

  // 披薩（12x12）
  pizza: [
    '.....kk.....',
    '....khhk....',
    '...khoyhk...',
    '..kyyryyyk..',
    '..kyyyyryk..',
    '.kyryyyyyyk.',
    '.kyyyyyyryk.',
    'kyyyyryyyyyk',
    'kyyryyyyyyyk',
    'khhhhhhhhhhk',
    '.kkkkkkkkkk.',
    '............',
  ],
};

/**
 * 將點陣字元矩陣繪製到 Canvas（整數像素，銳利邊緣）
 */
export function drawSprite(ctx, key, x, y, scale = 2, flipX = false) {
  const rows = SPRITES[key] || SPRITES.person;
  const px = Math.round(x);
  const py = Math.round(y);
  const w = rows[0].length;

  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let c = 0; c < w; c += 1) {
      const ch = row[flipX ? w - 1 - c : c];
      const color = PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(px + c * scale, py + r * scale, scale, scale);
    }
  }
}

export function getSpriteSize(key, scale = 2) {
  const rows = SPRITES[key] || SPRITES.person;
  return {
    w: rows[0].length * scale,
    h: rows.length * scale,
  };
}
