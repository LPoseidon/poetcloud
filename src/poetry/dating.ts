export type PoemDating =
  | { kind: 'year'; year: number; source: string; url?: string }
  | { kind: 'range'; years: readonly [number, number]; source: string; note: string; url?: string }
  | { kind: 'alternatives'; years: readonly [number, number]; source: string; note: string; url?: string }

const year = (year: number, source: string, url?: string): PoemDating => ({ kind: 'year', year, source, url })

export const poemDating: Partial<Record<string, PoemDating>> = {
  '闻官军收河南河北': year(763, '仇兆鳌《杜诗详注》；《旧唐书·代宗纪》广德元年相关记事'),
  '春夜喜雨': year(761, '仇兆鳌《杜诗详注》成都时期编年'),
  '饮湖上初晴后雨': year(1073, '王文诰《苏文忠公诗编注集成》熙宁六年编年'),
  '题西林壁': year(1084, '苏轼《记游庐山》；故宫博物院藏苏轼主题书画特展',
    'https://wwj.beijing.gov.cn/bjww/362679/483700/10871819/index.html'),
  '六月二十七日望湖楼醉书': year(1072, '《苏轼诗集》熙宁五年编年；诗题载月日'),
  '水调歌头': year(1076, '《东坡乐府》词前小序，记丙辰中秋',
    'https://zh.wikisource.org/wiki/水調歌頭_(明月幾時有)'),
  '己亥杂诗': year(1839, '龚自珍《己亥杂诗》题记与自注，道光十九年己亥'),
  '示儿': year(1210, '陆游《剑南诗稿》卷八十五；《宋史·陆游传》'),
  '衡阳与梦得分路赠别': year(815, '《旧唐书·柳宗元传》元和十年迁任记事；《柳河东集》'),
  '酬乐天扬州初逢席上见赠': year(826, '《刘禹锡集笺证》宝历二年系年；原诗题记扬州席上唱和'),
  '赠刘景文': year(1090, '《苏轼诗集》元祐五年编年'),
  '江雪': {
    kind: 'range', years: [805, 815], source: '《旧唐书·柳宗元传》记永州贬居与转任柳州',
    note: '通常放在柳宗元贬居永州时期阅读。这个区间对应其永州经历，诗的具体写作年仍待考。',
  },
  '早发白帝城': {
    kind: 'alternatives', years: [725, 759], source: '香港教育局《中国文言经典名篇赏析（四）》〈早发白帝城〉考辨',
    note: '一说约725年初出蜀，一说759年遇赦后东下。两说对应不同旅程。',
    url: 'https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/primary/lang/pdp/20250110_PDF.pdf',
  },
}

export function datingLabel(dating: PoemDating) {
  if (dating.kind === 'year') return dating.year + ' 年'
  if (dating.kind === 'range') return '约 ' + dating.years.join('—') + ' 年'
  return dating.years.join(' / ') + ' 年，系年有异说'
}
