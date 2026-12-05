import { historyEvents } from './events'

export const eventsById = new Map(historyEvents.map(event => [event.id, event]))

const storylines = [
  { title:'从洛阳相遇到晚年漂泊', ids:['li-du','li-du-liang','an-shi','du-qinzhou','du-chengdu','du-yanwu','du-kuizhou','du-yueyang'] },
  { title:'中唐贬谪与诗友赠答', ids:['yongzhen','hengyang','yangzhou'] },
  { title:'苏轼从入仕到岭海北归', ids:['sushi-test','sushi-hang','sushi-moon','sushi-wutai','sushi-huang','sushi-chibi','sushi-night','sushi-lushan','sushi-jinling','sushi-huizhou','sushi-danzhou','sushi-changzhou'] },
  { title:'南渡与故土之思', ids:['southern-song','xin-south','lu-xin','lu-farewell','wen-lingding'] },
]

export const narrativeByEvent = new Map(storylines.flatMap(line => line.ids.map((id, index) => [
  id, { title:line.title, adjacent:line.ids.slice(Math.max(0,index-1), index+2).filter(other=>other!==id) },
] as const)))

export const relationEvents: Record<string, string[]> = {
  '李白-杜甫':['li-du','li-du-liang'],
  '杜甫-高适':['li-du-liang'],
  '杜甫-严武':['du-yanwu'],
  '刘禹锡-柳宗元':['yongzhen','hengyang'],
  '刘禹锡-白居易':['yangzhou'],
  '苏轼-苏辙':['sushi-test','sushi-moon'],
  '欧阳修-苏轼':['sushi-test'],
  '苏轼-张怀民':['sushi-night'],
  '苏轼-王安石':['sushi-jinling'],
  '陆游-辛弃疾':['lu-xin'],
}

const routeRecords: Record<string, string[]> = {
  李白:['libai-shu','libai-capital','li-du','libai-dangtu'],
  杜甫:['li-du','du-qinzhou','du-chengdu','du-kuizhou','du-yueyang'],
  苏轼:['sushi-hang','sushi-huang','sushi-huizhou','sushi-danzhou','sushi-changzhou'],
  白居易:['bai-jiangzhou','bai-hangzhou','yangzhou','bai-luoyang'],
}

export const travelRoutes = Object.fromEntries(Object.entries(routeRecords).map(([poet, ids]) => [
  poet, ids.flatMap(id => {
    const event = eventsById.get(id)!
    return event.places.map(place => ({ place, event }))
  }),
]))
