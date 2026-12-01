import type { SceneKind } from "./poemArt";

export const guides: Partial<Record<SceneKind,{tone:string;notice:string}>> = {
  moon:{tone:"思乡",notice:"在“举头”和“低头”之间停一停。眼睛先看见远处的月，心思才回到远方的家。"},
  falls:{tone:"惊叹",notice:"先在远处看“挂”，再顺着“飞流”往下读。同一道瀑布，一静一动，显出不同的力量。"},
  dawn:{tone:"惜春",notice:"从“闻啼鸟”到“风雨声”，诗人写了两段不同时间的声音。“知多少”是睡醒后的猜想。"},
  snow:{tone:"孤清",notice:"“千山”“万径”把景象放得很大，“孤舟”“独钓”再把目光收到一个人身上。"},
  pond:{tone:"喜爱新生",notice:"慢慢读“才”和“早”。荷叶刚露出一点，蜻蜓就先到了，一前一后让小池活了起来。"},
  willow:{tone:"惜别",notice:"前半首的“新”让雨后的柳树更鲜明，后半首的“更”让再劝一杯的动作有了分量。"},
  lake:{tone:"宁静喜悦",notice:"先想象湖面和月光相融，再想“白银盘里一青螺”。湖与山的大小关系藏在比喻里。"},
  gorge:{tone:"轻快",notice:"“朝辞”到“一日还”写时间，“千里”到“万重山”写路程。放在一起，便读出了轻舟的速度。"},
};
