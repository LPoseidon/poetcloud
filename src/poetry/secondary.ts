import type { Dynasty } from './curriculum'

export type SchoolStage = 'primary' | 'junior' | 'senior'
export type CatalogStage = SchoolStage | 'all' | 'extra'
export type SecondaryBookId = 'j7a' | 'j7b' | 'j8a' | 'j8b' | 'j9a' | 'j9b' | 'sra' | 'srb' | 'sea' | 'sem' | 'seb'
export type BookId = `p${number}${'a' | 'b'}` | SecondaryBookId

export interface SchoolBook {
  id: BookId
  stage: SchoolStage
  label: string
  grade: number
  term: '上' | '中' | '下'
  edition: string
  source: string
}

export interface Placement {
  book: SchoolBook
  section: string
  source: string
  status: string
}

export interface SecondaryWork {
  id?: string
  title: string
  poetId: string
  dynasty: Dynasty
  genre: string
  lines: string[]
  translation: string[]
  notes: string[]
  themes: string[]
  background: string
  textualSource: string
  book: SecondaryBookId
  section: '正式课文' | '课外古诗词诵读' | '古诗词诵读'
  source?: string
}

export const schoolStageNames = { primary: '小学', junior: '初中', senior: '高中' } as const
export const catalogStages = [
  { id: 'all', label: '全部' },
  { id: 'primary', label: '小学' },
  { id: 'junior', label: '初中' },
  { id: 'senior', label: '高中' },
  { id: 'extra', label: '拓展阅读' },
] as const

export function gradeName(grade: number) {
  return ['全部年级','一年级','二年级','三年级','四年级','五年级','六年级','七年级','八年级','九年级'][grade] ?? ''
}

export function genreGroup(genre: string) {
  if (/楚辞|赋|辞赋/.test(genre)) return '辞赋'
  if (genre === '词') return '词'
  if (genre.includes('曲')) return '曲'
  if (/诗|歌|乐府|绝句/.test(genre)) return '诗'
  return '文言文'
}

const juniorSource = 'https://www.pep.com.cn/xw/zt/cp/zxxbbgsc/czsgsc85/202204/t20220406_1976043.html'
const seniorSource = 'https://www.moe.gov.cn/fbh/live/2019/51084/sfcl/201908/t20190827_395974.html'
function junior(id: SecondaryBookId, grade: number, term: '上' | '下', source = juniorSource): SchoolBook {
  return { id, stage: 'junior', label: gradeName(grade) + term + '册', grade, term, edition: '人教社统编版初中语文', source }
}
function senior(id: SecondaryBookId, type: string, term: SchoolBook['term'], source = seniorSource): SchoolBook {
  return { id, stage: 'senior', label: type + term + '册', grade: 0, term, edition: '人教社统编版普通高中语文', source }
}

export const secondaryBooks: Record<SecondaryBookId, SchoolBook> = {
  j7a: junior('j7a', 7, '上', 'https://www.pep.com.cn/products/jc/czjks/201802/t20180209_1922672.shtml'),
  j7b: junior('j7b', 7, '下'),
  j8a: junior('j8a', 8, '上', 'https://v3.ykt.cbern.com.cn/65/document/afce7897a3b44ce48a6daa0f03a06f5a/pdf.pdf#page=5'),
  j8b: junior('j8b', 8, '下', 'https://v3.ykt.cbern.com.cn/65/document/030cc3fde02044ef992260b739792925/pdf.pdf#page=5'),
  j9a: junior('j9a', 9, '上', 'https://v3.ykt.cbern.com.cn/65/document/69ec38b3e3da416ab984ffd76cdec58e/pdf.pdf#page=5'),
  j9b: junior('j9b', 9, '下', 'https://v2.ykt.cbern.com.cn/65/document/4558cc2a9eac4098ac012f7778d23163/pdf.pdf#page=6'),
  sra: senior('sra', '必修', '上', 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=4'),
  srb: senior('srb', '必修', '下', 'https://v3.ykt.cbern.com.cn/65/document/1d317aa68c434159aa1ae0e1f9889825/pdf.pdf#page=4'),
  sea: senior('sea', '选择性必修', '上', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/3b7a3baf-4e1e-4380-b2cc-3bf330d00cc3.pkg/pdf.pdf#page=4'),
  sem: senior('sem', '选择性必修', '中', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/da694670-f25b-46a0-9c3f-a31f5a2f131a.pkg/pdf.pdf#page=4'),
  seb: senior('seb', '选择性必修', '下', 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/2de54e6d-1f82-4fdc-9f26-c94dfed9c5af.pkg/pdf.pdf#page=5'),
}
