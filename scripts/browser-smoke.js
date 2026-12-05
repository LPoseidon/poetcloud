async (sessionPage) => {
  const context = sessionPage.context()
  let page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    const button = name => page.getByRole('button', {name, exact:true})
    const expectVisible = async target => target.waitFor({state:'visible',timeout:20000})


    await page.setViewportSize({width:1440,height:900})
    await page.bringToFront()
    await page.goto('http://127.0.0.1:4173/')
    await expectVisible(page.getByText('WebGL 3D · 星图在线'))
    await page.evaluate(()=>localStorage.removeItem('poetcloud.learning.v1'))
    if(await button('跳过序章').isVisible()) await button('跳过序章').click()
    await page.screenshot({path:'output/playwright/poetcloud-desktop.png'})
    await page.getByLabel('教材年级').selectOption('1')
    await expectVisible(page.locator('.view-count').getByText('13 篇作品'))
    await page.getByLabel('教材年级').selectOption('0')

    await button('搜索诗人、诗名或诗句').click()
    const search = page.getByRole('textbox',{name:'搜索诗人、诗名或诗句'})
    await search.fill('疑是地上霜')
    await search.press('Enter')
    await expectVisible(page.getByRole('heading',{name:'静夜思'}))
    await button('举头望明月，低头思故乡。').click()
    if(await button('举头望明月，低头思故乡。').getAttribute('aria-pressed')!=='true') throw Error('Classroom highlight did not toggle')
    await button('注释与译文').click()
    await expectVisible(page.getByRole('heading',{name:'逐句译文'}))
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]').waitFor({state:'hidden',timeout:5000})

    await button('时间长河').click()
    await expectVisible(page.getByRole('heading',{name:'千年诗词时间长河'}))
    await expectVisible(page.getByRole('heading',{name:'李杜相遇'}))
    await page.getByRole('combobox',{name:'添加对比诗人'}).selectOption('白居易')
    await expectVisible(page.getByTitle('移除白居易'))
    await button('人物关系').click()
    await expectVisible(page.getByRole('heading',{name:'李白与杜甫'}))
    await expectVisible(page.getByRole('link',{name:'查阅文献'}))
    await page.getByRole('combobox',{name:'选择关系类别'}).selectOption('亲属')
    await expectVisible(page.getByRole('heading',{name:'苏轼与苏辙'}))

    await button('搜索诗人、诗名或诗句').click()
    await search.fill('望庐山瀑布')
    await search.press('Enter')
    await expectVisible(page.getByRole('heading',{name:'望庐山瀑布'}))
    await page.screenshot({path:'output/playwright/poetcloud-reading.png'})
    await button('背景与线索').click()
    await button('庐山 · 描写').click()
    await expectVisible(page.getByRole('heading',{name:'庐山',exact:true}))
    await page.getByRole('combobox',{name:'查看诗人行旅'}).selectOption('苏轼')
    await expectVisible(page.getByText('虚线按生平先后连接有记录的节点，实际途经道路未详。'))

    await button('教材学习').click()
    await button('知识挑战').click()
    let solved = false
    for(const answer of await page.locator('.learn-options button').all()) {
      await answer.click()
      if(await page.getByText('已点亮《',{exact:false}).isVisible()){solved=true;break}
    }
    if(!solved) throw Error('No answer was accepted in the knowledge challenge')
    await button('学习星图').click()
    await expectVisible(page.getByText('你已在挑战中点亮 1 篇作品。',{exact:false}))
    await page.close()
    page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({width:1440,height:900})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind==='webgl2'?null:original.call(this,kind,...args);
      };
    })
    await page.goto('http://127.0.0.1:4173/')
    await expectVisible(page.getByText('二维星图 · 星图在线'))
    await button('教材学习').click()
    await button('学习星图').click()
    await expectVisible(page.getByText('你已在挑战中点亮 1 篇作品。',{exact:false}))

    await button('分册学习').click()
    await button('高中').click()
    await page.getByLabel('册次', {exact:true}).selectOption('sra')
    await page.getByLabel('体裁', {exact:true}).selectOption('辞赋')
    const schoolSearch = page.getByRole('textbox',{name:'在当前教材篇目中搜索'})
    await schoolSearch.fill('清风徐来 水波不兴')
    await page.locator('.learn-poem-name').filter({hasText:'赤壁赋'}).click()
    const reader = page.getByRole('dialog')
    await expectVisible(reader.getByRole('heading',{name:'赤壁赋',exact:true}))
    await button('注释与译文').click()
    await expectVisible(reader.getByRole('heading',{name:'分段译文'}))
    await expectVisible(reader.getByText('壬戌秋七月十六',{exact:false}))
    await page.screenshot({path:'output/playwright/poetcloud-senior.png'})
    await button('背景与线索').click()
    await expectVisible(reader.getByText('必修上册 · 正式课文',{exact:false}).last())
    if(!((await reader.getByRole('link',{name:'查看教材来源'}).getAttribute('href'))?.includes('ykt.cbern.com.cn'))) {
      throw Error('The senior reading source must point to the official textbook')
    }
    await button('1082 年 · 时间长河').click()
    await expectVisible(page.getByRole('heading',{name:'千年诗词时间长河'}))

    await page.setViewportSize({width:390,height:844})
    await button('教材学习').click()
    await button('初中').click()
    await page.getByLabel('年级',{exact:true}).selectOption('9')
    await page.getByLabel('册次',{exact:true}).selectOption('j9b')
    await schoolSearch.fill('南乡子')
    await page.locator('.learn-poem-name').filter({hasText:'南乡子'}).click()
    await expectVisible(reader.getByRole('heading',{name:'南乡子·登京口北固亭有怀'}))
    if(await page.evaluate(()=>document.querySelector('dialog').scrollWidth>innerWidth))throw Error('Mobile reader overflows horizontally')
    await button('关闭诗歌阅读').click()
    await page.screenshot({path:'output/playwright/poetcloud-junior-mobile.png'})

    await button('宇宙星图').click()
    await expectVisible(page.getByRole('heading',{name:'诗词宇宙'}))
    await page.screenshot({path:'output/playwright/poetcloud-mobile.png'})
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile page overflows horizontally')
    await expectVisible(page.getByText('二维星图 · 星图在线'))
    await button('搜索诗人、诗名或诗句').click()
    const mobileSearch = page.getByRole('textbox',{name:'搜索诗人、诗名或诗句'})
    await mobileSearch.fill('杜甫')
    await mobileSearch.press('Enter')
    await expectVisible(page.getByRole('heading',{name:'杜甫'}))
    if(errors.length)throw Error(errors.join('\n'))
    return 'Desktop WebGL, K–12 curriculum filters, long-text reading, textbook and timeline links, geography, challenge persistence, mobile and 2D fallback passed.'
  } catch (error) {
    const content = await page.locator('body').innerText({timeout:2000}).catch(() => '')
    throw new Error([error.stack ?? error.message, ...errors, content.slice(0,700)].join('\n'))
  } finally {
    await page.close()
  }
}




