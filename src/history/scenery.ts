export interface PlacePhoto {
  image: string
  caption: string
  alt: string
  date: string
  photographer: string
  source: string
  license: string
  licenseUrl: string
}

export interface Scenery extends PlacePhoto {
  readings?: string[]
  alternate?: PlacePhoto & { label: string }
}

const commons = 'https://commons.wikimedia.org/wiki/File:'
const cc0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const ccBySa = 'https://creativecommons.org/licenses/by-sa/4.0/'

export const sceneryByPlace: Record<string, Scenery> = {
  岳阳楼: {
    image:'yueyang-front', caption:'湖南岳阳 · 岳阳楼', alt:'岳阳楼正面，红色城墙上是三层金色飞檐，楼顶清晰可见',
    date:'2026-02-20', photographer:'ScareCriterion12',
    source:commons+'岳阳楼2026.2.jpg', license:'CC BY-SA 4.0', licenseUrl:ccBySa,
    readings:['登岳阳楼','岳阳楼记'],
    alternate:{
      image:'yueyang', label:'侧面飞檐',caption:'湖南岳阳 · 岳阳楼侧面', alt:'从侧面近看岳阳楼的重檐',
      date:'2018-04-18', photographer:'Huangdan2060',
      source:commons+'Yueyang_Tower,_photographed_from_the_side.jpg', license:'CC0 1.0', licenseUrl:cc0,
    },
  },
  三峡: {
    image:'qutang-wide', caption:'重庆奉节 · 瞿塘峡夔门', alt:'长江从瞿塘峡两岸陡峭的山壁间穿过',
    date:'2024-02-09', photographer:'Liuxingy',
    source:commons+'白帝城·瞿塘峡_夔门_02.jpg', license:'CC BY-SA 4.0', licenseUrl:ccBySa,
    readings:['早发白帝城','登高'],
    alternate:{
      image:'qutang',label:'峡中近景', caption:'重庆奉节 · 瞿塘峡', alt:'瞿塘峡陡峭的崖壁、栈道与江面',
      date:'2024-02-09',photographer:'Liuxingy',
      source:commons+'白帝城·瞿塘峡_03.jpg', license:'CC BY-SA 4.0',licenseUrl:ccBySa,
    },
  },
  白帝城: {
    image:'baidi', caption:'重庆奉节 · 白帝庙', alt:'白帝城景区内的白帝庙建筑',
    date:'2024-02-09', photographer:'Liuxingy',
    source:commons+'白帝城白帝庙.jpg', license:'CC BY-SA 4.0', licenseUrl:ccBySa,
  },
  黄州: {
    image:'chibi', caption:'湖北黄冈 · 东坡赤壁', alt:'黄州东坡赤壁景区的岩壁与建筑',
    date:'2018-10-27', photographer:'Walter Grassroot',
    source:commons+'湖北黄冈东坡赤壁.jpg', license:'CC0 1.0', licenseUrl:cc0,
  },
  杭州: {
    image:'westlake', caption:'浙江杭州 · 西湖', alt:'西湖全景，远处山峦环绕着湖面',
    date:'2016-09-27', photographer:'Fredlyfish4',
    source:commons+'West_Lake_Hangzhou_2016_5.jpg', license:'CC BY-SA 4.0', licenseUrl:ccBySa,
  },
  黄鹤楼: {
    image:'yellowcrane', caption:'湖北武汉 · 黄鹤楼', alt:'武汉黄鹤楼叠起的屋檐与楼身',
    date:'2019-10-27', photographer:'xiquinhosilva',
    source:commons+'Yellow_Crane_Tower_61447-Wuhan_(49150680222).jpg',
    license:'CC BY 2.0', licenseUrl:'https://creativecommons.org/licenses/by/2.0/',
  },
}

export function photoUrl(photo: PlacePhoto, size: 'preview'|'large') {
  return import.meta.env.BASE_URL + 'scenery/' + photo.image + '-' + size + '.webp'
}
