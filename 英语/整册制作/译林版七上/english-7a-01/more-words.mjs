import {unitId} from './greetings.mjs'

// 按第 149 页词表顺序。最后两列为场景图索引与可数名词复数。
const rows=[
 [8,'grade','/ɡreɪd/','n.','年级；等级','in Grade 7','I am in Grade 7 now.','我现在上七年级。','七年级课堂上，一位同学举手发言。','learner','grades'],
 [8,'classmate','/ˈklɑːsmeɪt/','n.','同班同学','my classmates','My classmates and I are in the classroom.','我和同班同学在教室里。','同班同学在各自的座位上答题。','test','classmates'],
 [8,'friendly','/ˈfrendli/','adj.','友好的','be friendly to','My new classmate is friendly to me.','我的新同学对我很友好。','两个女孩友好地交谈。','trustworthy'],
 [8,'full','/fʊl/','adj.','（有）大量的；满的','a full basket','The basket is full.','篮子满了。','衣物堆满了篮子。','pile'],
 [8,'be full of','','短语','满是…的','be full of cups','The shelf is full of cups and bowls.','架子上摆满了杯子和碗。','厨房的架子上满是杯碗。','shelf'],
 [8,'energy','/ˈenədʒi/','n.','精力，活力','full of energy','Leo is always full of energy.','利奥总是精力充沛。','男孩奋力跃起去接球。','energetic'],
 [8,'be good at','','短语','擅长…','be good at drawing','My little brother is good at drawing cats.','我弟弟擅长画猫。','孩子把身边的小猫画得很像。','talent'],
 [8,'slim','/slɪm/','adj.','苗条的','tall and slim','The woman in the green skirt is tall and slim.','穿绿裙子的女士高挑苗条。','穿绿裙子的女士身材修长。','honest'],
 [8,'polite','/pəˈlaɪt/','adj.','有礼貌的','be polite to','It is polite to say thank you.','道谢是有礼貌的表现。','老人接过茶，微笑着向女孩道谢。','caring'],
 [8,'smart','/smɑːt/','adj.','聪明的；智能的','a smart idea','What a smart way to pick apples!','这个摘苹果的办法真聪明！','发明家想出用机器摘苹果的办法。','inventor'],
 [8,'ready','/ˈredi/','adj.','愿意迅速做某事；准备好','get ready for','Are you ready for your first dive?','你准备好第一次跳水了吗？','孩子站在跳板前端，做好准备。','brave'],
 [8,'be ready to do sth','','短语','愿意（或准备好）做某事','be ready to go','She puts on her gloves and is ready to go.','她戴上手套，准备出发。','戴好手套就可以出发了。','glove'],
 [8,'other','/ˈʌðə(r)/','pron. & adj.','另外，其他','the other dish','One dish is cake. The other is fruit salad.','一份是蛋糕，另一份是水果沙拉。','桌上有两种食物，她选了另一种。','instead'],
 [8,'interested','/ˈɪntrəstɪd/','adj.','感兴趣的','an interested student','The boy looks interested.','这个男孩看起来很感兴趣。','男孩用放大镜观察水边的生物。','curious'],
 [8,'be interested in','','短语','对…感兴趣','be interested in art','I am interested in making bowls.','我对做陶碗感兴趣。','女孩在陶艺课上专心做碗。','hands-on'],
 [10,'looks','/lʊks/','n. [pl.]','相貌，容貌','describe her looks','Can you describe her looks?','你能描述一下她的相貌吗？','从侧面观察女孩的外貌和发型。','ponytail'],
 [10,'character','/ˈkærəktə(r)/','n.','性格','a kind character','She has a kind character.','她性格善良。','女孩细心地给老人盖上毯子。','thoughtful','characters'],
 [12,'both','/bəʊθ/','pron. & det.','两个都','both of us','Both of us can see our faces in the water.','我们俩都能在水里看到自己的脸。','两个人都在看水里的倒影。','ourselves'],
 [12,'enjoy','/ɪnˈdʒɔɪ/','vt.','享受…的乐趣，欣赏，喜爱','enjoy doing sth','We enjoy watching films together.','我们喜欢一起看电影。','朋友们一起欣赏电影。','movie'],
 [14,'pretty','/ˈprɪti/','adj.','漂亮的，标致的','pretty flowers','These pink roses are so pretty!','这些粉色的玫瑰花真漂亮！','漂亮的粉色玫瑰盛开了。','rose'],
 [14,'shy','/ʃaɪ/','adj.','腼腆的','a little shy','I am a little shy at my new school.','我在新学校有点腼腆。','女孩抱着书，腼腆地站在教室门口。','nervous'],
 [14,'only','/ˈəʊnli/','adv.','只有，仅','only one','There is only one candle on the table.','桌上只有一支蜡烛。','桌子中央只有一支蜡烛。','single'],
 [15,'stay','/steɪ/','连系动词','保持，继续是；vi. & n. 停留，逗留','stay healthy','We run or ride bikes to stay healthy.','我们跑步或骑车来保持健康。','跑步和骑行有助于保持健康。','active'],
 [15,'match','/mætʃ/','n.','比赛','a badminton match','We have a badminton match today.','我们今天有一场羽毛球比赛。','两人隔网打羽毛球比赛。','badminton','matches'],
 [15,'luck','/lʌk/','n.','幸运，好运','bad luck','What bad luck! My shoes are wet.','真倒霉！我的鞋湿了。','汽车驶过，溅了路人一身水。','unlucky'],
 [15,'good luck','','短语','祝成功，祝好运','good luck with','Good luck with your swimming race!','祝你游泳比赛顺利！','教练祝小选手比赛顺利。','encourage'],
 [15,'chess','/tʃes/','n.','国际象棋','play chess','Can you teach me to play chess?','你能教我下国际象棋吗？','国际象棋的棋子摆在深浅相间的方格里。','chess.webp'],
 [15,'Chinese chess','','n.','中国象棋','play Chinese chess','I play Chinese chess with Grandpa.','我和爷爷下中国象棋。','中国象棋的圆形棋子摆在交叉点上。','xiangqi.webp'],
 [16,'problem','/ˈprɒbləm/','n.','数学题；难题，困难','solve a problem','We can solve this problem together.','我们可以一起解决这个难题。','两个孩子合作解决拼图难题。','solve','problems'],
 [16,'weekend','/ˌwiːkˈend/','n.','周末','this weekend','Let’s have a picnic this weekend.','这个周末我们去野餐吧。','朋友们周末在湖边野餐。','suggestion','weekends'],
 [16,'at the weekend','','短语','在周末','go camping at the weekend','We often go camping at the weekend.','我们常在周末去露营。','一家人周末在湖边露营。','vacation'],
 [16,'fun','/fʌn/','adj.','有趣的，使人快乐的；n. 开心，乐趣，好玩的事','have fun','I have fun playing with my dog.','我和小狗玩得很开心。','男孩和小狗在草地上玩得很开心。','joy'],
 [16,'make friends with','','短语','与…交朋友','make friends with others','It is easy to make friends with Sam.','和萨姆交朋友很容易。','新结识的朋友坐在湖边长椅上。','friendship']
]
export const moreWords=rows.map(([page,word,ipa,pos,meaning,collocation,example,translation,caption,artKey,plural=null])=>({
 wordId:unitId+'-'+word.replaceAll(' ','-'),word,ipa,pos,meaning,collocation,example,translation,caption,page,wordlist:149,plural,artKey
}))
