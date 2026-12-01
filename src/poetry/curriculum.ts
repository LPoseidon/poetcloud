export type Term = '上' | '下' | '拓展'
export type Dynasty = '先秦' | '秦汉' | '魏晋南北朝' | '隋唐' | '五代十国' | '宋' | '元' | '明' | '清' | '待考'
export type ReadingEntry = readonly [
  title: string, poet: string, section: '课' | '园' | '读' | '练' | '写' | '拓',
  theme: string, text: string, translation: string, notes: string, background: string,
]

export const bookFiles = [
  'U020220910611054689704', 'U020220910610676425133', 'U020220910610349617569', 'U020220910610110001985',
  'U020220910609538372130', 'U020220910609184233192', 'U020220910608717098447', 'U020220910608291791040',
  'U020220910609364749841', 'U020220910607776914733', 'U020220910607209595293', 'U020220910606887845853',
] as const

export const sourcesDirectory = 'https://lywgyxx.szftedu.cn/xkjc/yw/'
export const editionGuide = 'https://www.pep.com.cn/xw/zt/cp/zxxbbgsc/xxsgsc112/202204/t20220406_1976041.html'
export const sectionNames = {课:'正式课文', 园:'语文园地·日积月累', 读:'古诗词诵读', 练:'课后拓展阅读', 写:'语文园地·书写提示', 拓:'非教材关联诗歌'} as const
