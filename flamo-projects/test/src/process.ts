import { defineNodeScript } from '/vendor/flamo-runtime/index.es.js'

// Single-screen simulator. No network, PLC or field commands.
// Geometry and action keys are paired with native layer roles on the artboard.
const model = {
  "paths": [
    {
      "key": "p0",
      "f": "line0",
      "name": "一级混合 · 吸入总管",
      "origin": [138, 368],
      "pts": [
        [7, 7],
        [7, 18],
        [103, 18],
        [103, 131],
        [53, 131]
      ],
      "len": 270,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "p0",
      "f": "line1",
      "name": "一级泵送出",
      "origin": [44, 288],
      "pts": [
        [55, 137],
        [7, 137],
        [7, 7]
      ],
      "len": 178,
      "count": 4,
      "source": "ref"
    },
    {
      "key": "pump00",
      "f": "line2",
      "name": "一级混合 · A 泵支路",
      "origin": [92, 418],
      "pts": [
        [99, 81],
        [7, 81],
        [7, 47],
        [7, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "pump01",
      "f": "line3",
      "name": "一级混合 · B 泵支路",
      "origin": [92, 418],
      "pts": [
        [99, 81],
        [99, 47],
        [99, 7],
        [7, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p1",
      "f": "line4",
      "name": "脱色 A · 吸入总管",
      "origin": [398, 368],
      "pts": [
        [7, 7],
        [7, 18],
        [103, 18],
        [103, 131],
        [53, 131]
      ],
      "len": 270,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "p1",
      "f": "line5",
      "name": "脱色 A 泵出口至一级进料汇点",
      "origin": [295, 181],
      "pts": [
        [64, 244],
        [7, 244],
        [7, 39],
        [7, 7]
      ],
      "len": 294,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "pump10",
      "f": "line6",
      "name": "脱色 A · B 泵支路",
      "origin": [352, 418],
      "pts": [
        [99, 81],
        [7, 81],
        [7, 47],
        [7, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "pump11",
      "f": "line7",
      "name": "脱色 A · A 泵支路",
      "origin": [352, 418],
      "pts": [
        [99, 81],
        [99, 47],
        [99, 7],
        [7, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p2",
      "f": "line8",
      "name": "30% 缓冲 · 吸入总管",
      "origin": [637, 368],
      "pts": [
        [7, 7],
        [7, 18],
        [103, 18],
        [103, 131],
        [53, 131]
      ],
      "len": 270,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "p2",
      "f": "line9",
      "name": "30% 缓冲泵至一级进料汇点 · FT_1203",
      "origin": [295, 181],
      "pts": [
        [303, 244],
        [238, 244],
        [238, 7],
        [7, 7]
      ],
      "len": 533,
      "count": 11,
      "source": "ref"
    },
    {
      "key": "pump20",
      "f": "line10",
      "name": "30% 缓冲 · A 泵支路",
      "origin": [591, 418],
      "pts": [
        [99, 81],
        [7, 81],
        [7, 47],
        [7, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "pump21",
      "f": "line11",
      "name": "30% 缓冲 · B 泵支路",
      "origin": [591, 418],
      "pts": [
        [99, 81],
        [99, 47],
        [99, 7],
        [7, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p3",
      "f": "line12",
      "name": "30% 溶解 · 吸入总管",
      "origin": [920, 368],
      "pts": [
        [103, 7],
        [103, 18],
        [7, 18],
        [7, 131],
        [57, 131]
      ],
      "len": 270,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "p3",
      "f": "line13",
      "name": "溶解罐输送泵出口",
      "origin": [1062, 159],
      "pts": [
        [7, 266],
        [78, 266],
        [78, 7]
      ],
      "len": 330,
      "count": 7,
      "source": "ref"
    },
    {
      "key": "pump30",
      "f": "line14",
      "name": "30% 溶解 · B 泵支路",
      "origin": [970, 418],
      "pts": [
        [7, 81],
        [7, 47],
        [7, 7],
        [99, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "pump31",
      "f": "line15",
      "name": "30% 溶解 · A 泵支路",
      "origin": [970, 418],
      "pts": [
        [7, 81],
        [99, 81],
        [99, 47],
        [99, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p4",
      "f": "line16",
      "name": "5% 配制 · 吸入总管",
      "origin": [1393, 379],
      "pts": [
        [7, 7],
        [7, 120],
        [57, 120]
      ],
      "len": 163,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p4",
      "f": "line17",
      "name": "5% 配制泵出口至分配汇点",
      "origin": [1535, 296],
      "pts": [
        [7, 129],
        [92, 129],
        [92, 7]
      ],
      "len": 207,
      "count": 4,
      "source": "ref"
    },
    {
      "key": "pump40",
      "f": "line18",
      "name": "5% 配制 · A 泵支路",
      "origin": [1443, 418],
      "pts": [
        [7, 81],
        [7, 47],
        [7, 7],
        [99, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "pump41",
      "f": "line19",
      "name": "5% 配制 · B 泵支路",
      "origin": [1443, 418],
      "pts": [
        [7, 81],
        [99, 81],
        [99, 47],
        [99, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p5",
      "f": "line20",
      "name": "二级混合 · 吸入总管",
      "origin": [1643, 368],
      "pts": [
        [103, 7],
        [103, 18],
        [7, 18],
        [7, 131],
        [57, 131]
      ],
      "len": 270,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "p5",
      "f": "line21",
      "name": "二级混合泵送出",
      "origin": [1785, 147],
      "pts": [
        [7, 278],
        [98, 278],
        [98, 7]
      ],
      "len": 362,
      "count": 7,
      "source": "ref"
    },
    {
      "key": "pump50",
      "f": "line22",
      "name": "二级混合 · B 泵支路",
      "origin": [1693, 418],
      "pts": [
        [7, 81],
        [7, 47],
        [7, 7],
        [99, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "pump51",
      "f": "line23",
      "name": "二级混合 · A 泵支路",
      "origin": [1693, 418],
      "pts": [
        [7, 81],
        [99, 81],
        [99, 47],
        [99, 7]
      ],
      "len": 166,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "p2",
      "f": "line24",
      "name": "缓冲罐 B 至共用吸入管",
      "origin": [733, 371],
      "pts": [
        [86, 7],
        [86, 15],
        [7, 15]
      ],
      "len": 87,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "p4",
      "f": "line25",
      "name": "5% 配制罐底部至泵组",
      "origin": [1311, 366],
      "pts": [
        [7, 7],
        [7, 20],
        [89, 20]
      ],
      "len": 95,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "p3",
      "f": "line26",
      "name": "溶解液分配至 30% 缓冲罐 A",
      "origin": [594, 159],
      "pts": [
        [546, 7],
        [180, 7],
        [7, 7],
        [7, 102]
      ],
      "len": 634,
      "count": 13,
      "source": "ref"
    },
    {
      "key": "p3",
      "f": "line27",
      "name": "溶解液至 5% 配制罐",
      "origin": [1133, 159],
      "pts": [
        [7, 7],
        [141, 7],
        [141, 102]
      ],
      "len": 229,
      "count": 5,
      "source": "ref"
    },
    {
      "key": "p3",
      "f": "line28",
      "name": "溶解液分配至 30% 缓冲罐 B",
      "origin": [767, 159],
      "pts": [
        [7, 7],
        [7, 102]
      ],
      "len": 95,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "batch",
      "f": "line29",
      "name": "溶解罐左上加料支路",
      "origin": [963, 180],
      "pts": [
        [7, 7],
        [7, 81]
      ],
      "len": 74,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "batch",
      "f": "line30",
      "name": "溶解罐右上加料支路",
      "origin": [1053, 180],
      "pts": [
        [7, 7],
        [7, 78]
      ],
      "len": 71,
      "count": 1,
      "source": "mock"
    },
    {
      "key": "diluteIn",
      "f": "line31",
      "name": "5% 配制罐独立进料",
      "origin": [1354, 176],
      "pts": [
        [75, 7],
        [7, 7],
        [7, 83]
      ],
      "len": 144,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "third",
      "f": "line32",
      "name": "5% 配制泵送钾盐三萃",
      "origin": [1540, 296],
      "pts": [
        [87, 7],
        [7, 7],
        [7, 39]
      ],
      "len": 112,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "utility1",
      "f": "line33",
      "name": "一级混合侧上进",
      "origin": [202, 281],
      "pts": [
        [79, 7],
        [7, 7]
      ],
      "len": 72,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "utility1",
      "f": "line34",
      "name": "一级混合侧下出",
      "origin": [202, 353],
      "pts": [
        [7, 7],
        [78, 7]
      ],
      "len": 71,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "utility2",
      "f": "line35",
      "name": "二级混合侧上进",
      "origin": [1803, 281],
      "pts": [
        [62, 7],
        [7, 7]
      ],
      "len": 55,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "utility2",
      "f": "line36",
      "name": "二级混合侧下出",
      "origin": [1803, 353],
      "pts": [
        [7, 7],
        [62, 7]
      ],
      "len": 55,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "utilityRB",
      "f": "line37",
      "name": "RB侧上进",
      "origin": [203, 733],
      "pts": [
        [79, 7],
        [7, 7]
      ],
      "len": 72,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "utilityRB",
      "f": "line38",
      "name": "RB侧下出",
      "origin": [203, 805],
      "pts": [
        [7, 7],
        [78, 7]
      ],
      "len": 71,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "c0",
      "f": "line39",
      "name": "TA A 左侧至 RB 缓冲罐顶",
      "origin": [139, 635],
      "pts": [
        [256, 155],
        [206, 155],
        [206, 7],
        [7, 7],
        [7, 74]
      ],
      "len": 464,
      "count": 9,
      "source": "mock"
    },
    {
      "key": "drain",
      "f": "line40",
      "name": "RB 罐底出料",
      "origin": [139, 842],
      "pts": [
        [7, 7],
        [7, 59]
      ],
      "len": 52,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "drain0",
      "f": "line41",
      "name": "RB 至计量罐支路一",
      "origin": [139, 894],
      "pts": [
        [7, 7],
        [77, 7]
      ],
      "len": 70,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "drain1",
      "f": "line42",
      "name": "RB 至计量罐支路二",
      "origin": [139, 894],
      "pts": [
        [7, 7],
        [7, 61],
        [77, 61]
      ],
      "len": 124,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "c0",
      "f": "line43",
      "name": "TA A · 左上调节支路",
      "origin": [388, 680],
      "pts": [
        [7, 7],
        [7, 70],
        [39, 70]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "unresolved",
      "f": "line44",
      "name": "TA A · 右上独立端口",
      "origin": [454, 680],
      "pts": [
        [39, 7],
        [39, 70],
        [7, 70]
      ],
      "len": 95,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line45",
      "name": "TA A · 右侧独立端口",
      "origin": [486, 681],
      "pts": [
        [7, 109],
        [52, 109],
        [52, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line46",
      "name": "TA B · 左侧独立端口",
      "origin": [595, 681],
      "pts": [
        [52, 109],
        [7, 109],
        [7, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "c1",
      "f": "line47",
      "name": "TA B · 左上调节支路",
      "origin": [640, 680],
      "pts": [
        [7, 7],
        [7, 70],
        [39, 70]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "unresolved",
      "f": "line48",
      "name": "TA B · 右上独立端口",
      "origin": [706, 680],
      "pts": [
        [39, 7],
        [39, 70],
        [7, 70]
      ],
      "len": 95,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line49",
      "name": "TA B · 右侧独立端口",
      "origin": [738, 681],
      "pts": [
        [7, 109],
        [52, 109],
        [52, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line50",
      "name": "TA C · 左侧独立端口",
      "origin": [847, 681],
      "pts": [
        [52, 109],
        [7, 109],
        [7, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "c2",
      "f": "line51",
      "name": "TA C · 左上调节支路",
      "origin": [892, 680],
      "pts": [
        [7, 7],
        [7, 70],
        [39, 70]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "unresolved",
      "f": "line52",
      "name": "TA C · 右上独立端口",
      "origin": [958, 680],
      "pts": [
        [39, 7],
        [39, 70],
        [7, 70]
      ],
      "len": 95,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line53",
      "name": "TA C · 右侧独立端口",
      "origin": [990, 681],
      "pts": [
        [7, 109],
        [52, 109],
        [52, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line54",
      "name": "TA D · 左侧独立端口",
      "origin": [1099, 681],
      "pts": [
        [52, 109],
        [7, 109],
        [7, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "c3",
      "f": "line55",
      "name": "TA D · 左上调节支路",
      "origin": [1144, 680],
      "pts": [
        [7, 7],
        [7, 70],
        [39, 70]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "unresolved",
      "f": "line56",
      "name": "TA D · 右上独立端口",
      "origin": [1210, 680],
      "pts": [
        [39, 7],
        [39, 70],
        [7, 70]
      ],
      "len": 95,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line57",
      "name": "TA D · 右侧独立端口",
      "origin": [1242, 681],
      "pts": [
        [7, 109],
        [52, 109],
        [52, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line58",
      "name": "二级 A · 左侧独立端口",
      "origin": [1379, 681],
      "pts": [
        [52, 109],
        [7, 109],
        [7, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "c4",
      "f": "line59",
      "name": "二级 A · 左上调节支路",
      "origin": [1424, 680],
      "pts": [
        [7, 7],
        [7, 70],
        [39, 70]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "c4",
      "f": "line60",
      "name": "二级 A · 右上出口",
      "origin": [1490, 670],
      "pts": [
        [7, 80],
        [39, 80],
        [39, 7]
      ],
      "len": 105,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "unresolved",
      "f": "line62",
      "name": "二级 B · 左侧独立端口",
      "origin": [1639, 681],
      "pts": [
        [52, 109],
        [7, 109],
        [7, 7]
      ],
      "len": 147,
      "count": 0,
      "source": "ref"
    },
    {
      "key": "c5",
      "f": "line63",
      "name": "二级 B · 左上调节支路",
      "origin": [1684, 680],
      "pts": [
        [7, 7],
        [7, 70],
        [39, 70]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "c5",
      "f": "line64",
      "name": "二级 B · 右上出口",
      "origin": [1750, 670],
      "pts": [
        [7, 80],
        [39, 80],
        [39, 7]
      ],
      "len": 105,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "c4",
      "f": "line66",
      "name": "二级 A 右上出口至汇点",
      "origin": [1522, 631],
      "pts": [
        [7, 46],
        [7, 7],
        [267, 7]
      ],
      "len": 299,
      "count": 6,
      "source": "ref"
    },
    {
      "key": "c5",
      "f": "line67",
      "name": "二级 B 右上出口至汇点",
      "origin": [1782, 631],
      "pts": [
        [7, 46],
        [7, 7]
      ],
      "len": 39,
      "count": 1,
      "source": "ref"
    },
    {
      "key": "out",
      "f": "line68",
      "name": "二级合流去丁醇罐",
      "origin": [1782, 587],
      "pts": [
        [7, 51],
        [96, 51],
        [96, 7]
      ],
      "len": 133,
      "count": 3,
      "source": "ref"
    },
    {
      "key": "feedMix",
      "f": "line69",
      "name": "一级混合罐共用进料",
      "origin": [183, 181],
      "pts": [
        [119, 7],
        [7, 7],
        [7, 78]
      ],
      "len": 183,
      "count": 4,
      "source": "ref"
    },
    {
      "key": "side1",
      "f": "line70",
      "name": "脱色出口侧接入 · 介质待核",
      "origin": [295, 213],
      "pts": [
        [94, 7],
        [7, 7]
      ],
      "len": 87,
      "count": 2,
      "source": "ref"
    },
    {
      "key": "batch",
      "f": "line71",
      "name": "溶解罐侧接配制支路",
      "origin": [1073, 200],
      "pts": [
        [47, 7],
        [7, 7],
        [7, 62]
      ],
      "len": 95,
      "count": 2,
      "source": "mock"
    },
    {
      "key": "mix2Feed",
      "f": "line72",
      "name": "5% 配制泵经 FT_1204 至二级混合",
      "origin": [1620, 180],
      "pts": [
        [7, 123],
        [7, 7],
        [80, 7],
        [80, 81]
      ],
      "len": 263,
      "count": 5,
      "source": "ref"
    },
    {
      "key": "topOutlet2",
      "f": "line73",
      "name": "二级混合罐顶独立引出",
      "origin": [1784, 178],
      "pts": [
        [7, 82],
        [7, 7],
        [73, 7]
      ],
      "len": 141,
      "count": 3,
      "source": "ref"
    }
  ],
  "fills": [
    {
      "level": "level0",
      "max": 64
    },
    {
      "level": "level1",
      "max": 64
    },
    {
      "level": "level2",
      "max": 64
    },
    {
      "level": "level3",
      "max": 64
    },
    {
      "level": "level4",
      "max": 64
    },
    {
      "level": "level5",
      "max": 64
    },
    {
      "level": "level6",
      "max": 64
    },
    {
      "level": "level7",
      "max": 79
    }
  ],
  "pumps": [
    {
      "k": "pump00",
      "i": 0,
      "n": 0,
      "label": "A"
    },
    {
      "k": "pump01",
      "i": 0,
      "n": 1,
      "label": "B"
    },
    {
      "k": "pump10",
      "i": 1,
      "n": 0,
      "label": "B"
    },
    {
      "k": "pump11",
      "i": 1,
      "n": 1,
      "label": "A"
    },
    {
      "k": "pump20",
      "i": 2,
      "n": 0,
      "label": "A"
    },
    {
      "k": "pump21",
      "i": 2,
      "n": 1,
      "label": "B"
    },
    {
      "k": "pump30",
      "i": 3,
      "n": 0,
      "label": "B"
    },
    {
      "k": "pump31",
      "i": 3,
      "n": 1,
      "label": "A"
    },
    {
      "k": "pump40",
      "i": 4,
      "n": 0,
      "label": "A"
    },
    {
      "k": "pump41",
      "i": 4,
      "n": 1,
      "label": "B"
    },
    {
      "k": "pump50",
      "i": 5,
      "n": 0,
      "label": "B"
    },
    {
      "k": "pump51",
      "i": 5,
      "n": 1,
      "label": "A"
    }
  ],
  "valves": [
    {
      "r": "valve0",
      "k": "utility1"
    },
    {
      "r": "valve1",
      "k": "utility2"
    },
    {
      "r": "valve2",
      "k": "utilityRB"
    },
    {
      "r": "valve3",
      "k": "p1"
    },
    {
      "r": "valve4",
      "k": "side1"
    },
    {
      "r": "valve5",
      "k": "p2"
    },
    {
      "r": "valve6",
      "k": "p1"
    },
    {
      "r": "valve7",
      "k": "batch"
    },
    {
      "r": "valve8",
      "k": "batch"
    },
    {
      "r": "valve9",
      "k": "batch"
    },
    {
      "r": "valve10",
      "k": "p3"
    },
    {
      "r": "valve11",
      "k": "diluteIn"
    },
    {
      "r": "valve12",
      "k": "mix2Feed"
    },
    {
      "r": "valve13",
      "k": "third"
    },
    {
      "r": "valve14",
      "k": "p0"
    },
    {
      "r": "valve15",
      "k": "p5"
    },
    {
      "r": "valve16",
      "k": "pump30"
    },
    {
      "r": "valve17",
      "k": "drain0"
    },
    {
      "r": "valve18",
      "k": "drain1"
    },
    {
      "r": "valve19",
      "k": "c0"
    },
    {
      "r": "valve20",
      "k": "c0"
    },
    {
      "r": "valve21",
      "k": "unresolved"
    },
    {
      "r": "valve22",
      "k": "unresolved"
    },
    {
      "r": "valve23",
      "k": "unresolved"
    },
    {
      "r": "valve24",
      "k": "c1"
    },
    {
      "r": "valve25",
      "k": "unresolved"
    },
    {
      "r": "valve26",
      "k": "unresolved"
    },
    {
      "r": "valve27",
      "k": "unresolved"
    },
    {
      "r": "valve28",
      "k": "c2"
    },
    {
      "r": "valve29",
      "k": "unresolved"
    },
    {
      "r": "valve30",
      "k": "unresolved"
    },
    {
      "r": "valve31",
      "k": "unresolved"
    },
    {
      "r": "valve32",
      "k": "c3"
    },
    {
      "r": "valve33",
      "k": "unresolved"
    },
    {
      "r": "valve34",
      "k": "unresolved"
    },
    {
      "r": "valve35",
      "k": "unresolved"
    },
    {
      "r": "valve36",
      "k": "c4"
    },
    {
      "r": "valve37",
      "k": "c4"
    },
    {
      "r": "valve39",
      "k": "unresolved"
    },
    {
      "r": "valve40",
      "k": "c5"
    },
    {
      "r": "valve41",
      "k": "c5"
    },
    {
      "r": "valve43",
      "k": "pump31"
    }
  ],
  "actions": [
    "confirm",
    "prepare",
    "reset",
    "all",
    "auto",
    "estop",
    "pump00",
    "pump01",
    "pump10",
    "pump11",
    "pump20",
    "pump21",
    "pump30",
    "pump31",
    "pump40",
    "pump41",
    "pump50",
    "pump51",
    "zero0",
    "zero1",
    "zero2",
    "zero3",
    "drain0",
    "drain1",
    "mode0",
    "start0",
    "mode1",
    "start1",
    "mode2",
    "start2",
    "mode3",
    "start3",
    "mode4",
    "start4",
    "mode5",
    "start5",
    "zero4"
  ]
}
const color = (s:string) => ({r:parseInt(s.slice(1,3),16)/255,g:parseInt(s.slice(3,5),16)/255,b:parseInt(s.slice(5,7),16)/255,a:1})
const mint='#56e5c1', off='#526b80', gray='#acc0d2', gold='#f4ba68'
export default defineNodeScript({
  setup(_props,ctx) {
    const cache = new Map<string,ReturnType<typeof ctx.role>>()
    function node(key:string) {
      if(!cache.has(key)) cache.set(key,ctx.role(key))
      return cache.get(key)
    }
    const previous:Record<string,string>={}
    function write(k:string,v:string){
      if(previous[k]!==v) {node(k)?.setText(v);previous[k]=v}
    }
    function tint(k:string,c:string) {
      if(previous['#'+k]!==c){node(k)?.setFillColor(color(c));previous['#'+k]=c}
    }
    let t=0, sample=0, lastMove=0, trip=false, batch=0, batchStart=0
    const duty=[0,1,0,1,0,1], running=[true,true,true,false,true,true], automatic=[true,true,true,false,true,true]
    const total=[526.7,328.3,187.2,208.4,104.8], rate=[0,0,0,0,0], flow=[0,0,0,0,0,0]
    const on:Record<string,boolean>={}
    // Feed meters and individual outlet meters are not interchangeable.
    // These illustrative outlet fractions are independent of the dimensions of the drawing.
    // No destination is implied for the unshown remainder of each machine's feed.
    let rbIn=0
    const displayRate:Record<string,number>={}
    const rbShare=.38, overheadShare=[.52,.48]
    let rbVolume=9.9
    const drains=[true,true],capacity=15, withdrawals=[2.4,2.6]
    const meters=['脱色','FT_1203','配制','FT_1204','丁醇出流']
    const pumps=['一级混合','脱色','30% 缓冲','溶解','5% 配制','二级混合']
    const names=['TA A','TA B','TA C','TA D','二级 A','二级 B']
    const hint=(s:string)=>write('hint',s+'     ·     模拟数据，未接入现场')
    function light(key:string,enabled:boolean){
      tint('bg_'+key,enabled?'#16463f':'#203244')
      tint('btn_'+key,enabled?mint:gray)
    }
    function sync(){
      duty.forEach((d,i)=>on['p'+i]=d>=0)
      model.pumps.forEach(({k,i,n})=>{
        on[k]=duty[i]===n
        tint(k,on[k]?mint:off);light(k,on[k])
      })
      running.forEach((v,i)=>{
        on['c'+i]=v
        write('btn_mode'+i,automatic[i]?'自动':'手动')
        write('btn_start'+i,v?'停止':'启动')
        tint('run'+i,v?mint:off);tint('speed'+i,v?mint:gray)
        light('start'+i,v)
        tint('btn_mode'+i,automatic[i]?'#79cfff':gold)
      })
      on.out=running[4]||running[5]
      // An inlet may remain live when only one supply pump is stopped.
      on.feedMix=on.p1||on.p2
      on.mix2Feed=on.p4
      on.third=on.p4
      // Original tank-side pairs have no common valve signal with the process pumps.
      on.diluteIn=true
      on.topOutlet2=true
      on.side1=on.p1
      on.utility1=true
      on.utility2=true
      on.utilityRB=rbVolume>0
      on.unresolved=false
      drains.forEach((open,i)=>{
        const key='drain'+i
        on[key]=open&&rbVolume>0
        light(key,open);write('btn_'+key,(i+1)+(open?'  开':'  关'))
      })
      on.drain=on.drain0||on.drain1
      on.batch=batch===2
      for(const {k,r} of model.valves)tint(r,k==="unresolved"?"#9cb2c1":on[k]?mint:off)
      for(const p of model.paths)node(p.f)?.setOpacity(p.key==="unresolved" ? .64:on[p.key]?1:.22)
      write('btn_estop',trip?'解除急停':'紧急停止')
      write('head2',running.filter(Boolean).length+' / 6 台')
      write('batch',['等待加料','加料已确认','配制中','配制完成'][batch])
      tint('batch',batch>0?mint:gold)
      sampleValues()
    }
    function wave(i:number){return Math.sin(t*.23+i)*.66+Math.sin(t*.091+i*3)*.34}
    function sampleValues(){
      let first=0,second=0
      for(let i=0;i<6;i++){
        flow[i]=running[i]?Math.round(([13.2,14.1,15.1,13.4,17.3,16.2][i]+.46*wave(i))*10)/10:0
        if(i<4)first+=flow[i];else second+=flow[i]
        write('flow'+i,flow[i].toFixed(1)+' m³/h')
        write('speed'+i,running[i]?'运行   '+Math.round((i<4?4560:3820)+wave(i)*23)+' rpm':'待机   0 rpm')
        const press=duty[i]<0?0:[.238,.278,.337,.320,.301,.278][i]+.006*wave(2+i)
        write('press'+i,['','PT_2007   ','PT_2006   ','PT_2005   ','PT_2007   ','PT_2021   '][i]+press.toFixed(3)+' MPa')
      }
      write('head0',first.toFixed(1)+' m³/h');write('head1',second.toFixed(1)+' m³/h')
      // Per-instrument mock values, in m³/h. Junctions sum only connected lines.
      rate[0]=on.p1?39.3+wave(0)*.45:0
      rate[1]=on.p2?31.8+wave(1)*.45:0
      rate[2]=on.batch?15.9+wave(2)*.45:0
      rate[3]=on.mix2Feed?24.8+wave(3)*.45:0
      rbIn=flow[0]*rbShare
      const aOut=flow[4]*overheadShare[0],bOut=flow[5]*overheadShare[1]
      rate[4]=aOut+bOut
      const toThird=on.third?4.6+wave(4)*.15:0
      Object.assign(displayRate,{
        line5:rate[0],line9:rate[1],line69:rate[0]+rate[1],
        line17:rate[3]+toThird,line72:rate[3],line32:toThird,
        line39:rbIn,line40:(on.drain0?withdrawals[0]:0)+(on.drain1?withdrawals[1]:0),
        line41:withdrawals[0],line42:withdrawals[1],
        line60:aOut,line66:aOut,line64:bOut,line67:bOut,line68:rate[4]
      })
      for(let j=0;j<5;j++){
        write('rate'+j,rate[j].toFixed(1)+' m³/h')
        write('sum'+j,total[j].toFixed(2)+' m³')
      }
      for(let i=0;i<4;i++)write('ph'+i,([7.18,7.14,7.23,7.11][i]+.04*wave(i)).toFixed(2)+' pH')
      for(let i=0;i<2;i++)write('temp'+i,((i?28.5:29.9)+.4*wave(i+3)).toFixed(1)+' °C')
      model.fills.forEach(({level,max},i)=>{
        const vol=i===7?rbVolume:[6.5,6.7,8.8,7.5,6.2,6.8,7.2,9.9][i]+.14*wave(i*.8)
        const h=max*vol/(i===7?15:12)
        node(level)?.setHeight(h);node(level)?.setPosition(11,38+max-h)
        write('vol'+i,vol.toFixed(i===7?2:1)+' m³')
      })
      if(batch===2)write('batch','配制中  '+Math.min(99,Math.floor((t-batchStart)/.2))+'%')
      const time=[Math.floor(t/3600)%100,Math.floor(t/60)%60,Math.floor(t)%60]
      write('clock',time.map(n=>String(n).padStart(2,'0')).join(':'))
    }
    function action(k:string){
      const i=Number(k.slice(-1))
      if(k.startsWith('drain')){
        drains[i]=!drains[i]
        hint('RB 计量支路 '+(i+1)+(drains[i]?' 已开启':' 已关闭'))
      }
      if(k.startsWith('zero')){total[i]=0;hint(meters[i]+'累计已清零')}
      if(k.startsWith('pump')){
        const g=Number(k[4])
        duty[g]=duty[g]===i?-1:i
        hint(pumps[g]+'泵组  '+(duty[g]<0?'已停止':model.pumps[2*g+i].label+' 泵运行'))
      }
      if(k==='estop'){
        trip=!trip;running.fill(false)
        hint(trip?'离心机组急停锁定，六台离心机已停机':'急停已解除，请重新启动离心机')
      }
      if(k==='all'||k==='auto'||k.startsWith('start')||k.startsWith('mode')){
        if(trip){hint('离心机组急停锁定，请先解除急停');return}
        if(k==='all'){running.fill(true);hint('已启动全部离心机')}
        if(k==='auto'){
          const start=!running.some((v,j)=>v&&automatic[j])
          automatic.forEach((a,j)=>{if(a)running[j]=start})
          hint(!automatic.some(Boolean)?'没有自动模式的离心机':start?'已启动自动组':'已停止自动组')
        }
        if(k.startsWith('mode')){automatic[i]=!automatic[i];hint(names[i]+' 切换至'+(automatic[i]?'自动':'手动'))}
        if(k.startsWith('start')){running[i]=!running[i];hint(names[i]+(running[i]?' 已启动':' 已停止'))}
      }
      if(k==='confirm'&&batch===0){batch=1;hint('加料已确认，可启动配制')}
      if(k==='prepare'){
        if(batch===1){batch=2;batchStart=t;hint('30% 碳酸钾开始模拟配制')}
        else hint(['请先确认加料','','配制正在进行','本批已完成，请先复位'][batch])
      }
      if(k==='reset'){batch=0;hint('配制程序已复位')}
      sync()
    }
    for(const k of model.actions){
      const n=node('tap_'+k)
      if(n){n.setInteractive({enabled:true,cursor:'pointer'});ctx.onNode(n.id,'click',()=>action(k))}
    }
    sync()
    const lines=model.paths.map(p=>({...p,d:0,axis:new Array<number>(p.count).fill(0),dots:Array.from({length:p.count},(_,j)=>node(p.f+'_'+j))}))
    ctx.onUpdate(dt=>{
      t+=dt
      const last=rbVolume
      const take=(on.drain0?withdrawals[0]:0)+(on.drain1?withdrawals[1]:0)
      rbVolume=Math.min(capacity,Math.max(0,last+(rbIn-take)*dt/3600))
      if(last>0&&rbVolume===0){sync();hint('RB 模拟库存已空，计量出料暂停')}
      if(!on.utilityRB&&rbVolume>=.01)sync()
      if(last<capacity&&rbVolume===capacity){hint('RB 模拟存量到达上限，请检查计量支路')}
      for(let j=0;j<5;j++)total[j]+=rate[j]*dt/3600
      if(batch===2&&t-batchStart>=20){batch=3;hint('30% 碳酸钾配制完成');sync()}
      if(t-sample>=1){sample=t;sampleValues()}
      if(t-lastMove<.04)return
      const elapsed=t-lastMove;lastMove=t
      for(const p of lines){
        if(!on[p.key])continue
        const q=displayRate[p.f]??(p.key.startsWith('c')?flow[Number(p.key[1])]:14)
        const speed=q>0?22+Math.min(46,q*1.45):0
        p.d=(p.d+elapsed*speed)%p.len
        for(let j=0;j<p.count;j++){
          let d=(p.d+j*p.len/p.count)%p.len
          for(let i=1;i<p.pts.length;i++){
            const [x,y]=p.pts[i-1],[u,v]=p.pts[i],l=Math.abs(u-x)+Math.abs(v-y)
            if(!l)continue
            if(d<=l){
              const axis=u===x?1:2
              const w=axis===1?4:13,h=axis===1?13:4
              if(p.axis[j]!==axis){p.dots[j]?.setSize(w,h);p.axis[j]=axis}
              p.dots[j]?.setPosition(x-w/2+(u-x)*d/l,y-h/2+(v-y)*d/l)
              break
            }
            d-=l
          }
        }
      }
    })
  }
})
