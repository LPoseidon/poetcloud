async (sessionPage) => {
  const page = await sessionPage.context().newPage()
  try {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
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
    await expectVisible(page.locator('.view-count').getByText('13 首诗词'))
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
    await expectVisible(page.getByText('你已在挑战中点亮 1 首诗。',{exact:false}))
    await page.reload()
    await button('教材学习').click()
    await button('学习星图').click()
    await expectVisible(page.getByText('你已在挑战中点亮 1 首诗。',{exact:false}))

    await page.setViewportSize({width:390,height:844})
    await page.reload()
    await expectVisible(page.getByRole('heading',{name:'诗词宇宙'}))
    await page.screenshot({path:'output/playwright/poetcloud-mobile.png'})
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile page overflows horizontally')
    await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind==='webgl2'?null:original.call(this,kind,...args);
      };
    })
    await page.reload()
    await expectVisible(page.getByText('二维星图 · 星图在线'))
    await button('搜索诗人、诗名或诗句').click()
    await search.fill('杜甫')
    await search.press('Enter')
    await expectVisible(page.getByRole('heading',{name:'杜甫'}))
    if(errors.length)throw Error(errors.join('\n'))
    return 'Desktop WebGL, search, reading, comparison, evidence, geography, challenge persistence, mobile and 2D fallback passed.'
  } finally {
    await page.close()
  }
}




