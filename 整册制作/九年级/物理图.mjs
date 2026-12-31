// 概念示意，不按实际比例绘制。
export function sketch(n){
 const key=n.id.slice('phy-nine-'.length)
 const label=(x,y,s)=>'<text x="'+x+'" y="'+y+'" fill="#14304f" stroke="none" font-size="15" text-anchor="middle">'+s+'</text>'
 const path=d=>'<path d="'+d+'"/>'
 const rect=(x,y,w,h,c='#dfeffd')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
 const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 function meter(val,x){return rect(x,21,110,60)+label(x+55,45,val)+label(x+55,67,'千瓦时')}
 const sun=circle(124,48,23,'#ffda74')+path('M124 15V7 M124 81V89 M91 48H83 M157 48H165 M100 24L94 18 M148 72L154 78 M100 72L94 78 M148 24L154 18')
 const wave='M120 50'+Array(4).fill('q20 -62 40 0t40 0').join('')
 const battery=path('M230 20H115V82H445V20H245 M230 7V33 M245 13V27')
 const loop=path('M205 65V19H355V65H205')
 const magnet=rect(91,20,96,60,'#fcc7b1')+rect(373,20,96,60,'#badcfa')+label(139,55,'北极')+label(421,55,'南极')
 const bulb=circle(280,82,14,'#ffdf70')+path('M270 72l20 20 M270 92l20 -20')
 let body=''
 switch(key){
 case 'work':body=meter('100',100)+meter('130',350)+label(280,55,'相隔一月');break
 case 'power':body=battery+bulb+label(305,28,'6 伏')+label(369,72,'0.5 安');break
 case 'joule':body=battery+rect(200,71,160,18,'#efbe92')+path('M240 62q-6 -10 0 -19 M280 62q-6 -10 0 -19 M320 62q-6 -10 0 -19');break
 case 'home':body=battery+bulb+path('M163 82V49H395V82')+'<g transform="translate(0 -33)">'+bulb+'</g>';break
 case 'survey':body=rect(120,15,320,68)+label(280,43,'200 瓦 × 5 小时')+label(280,69,'＝ 1 千瓦时');break
 case 'field':body=magnet+path('M187 50H373 M275 45l9 5-9 5 M187 38Q280 -16 373 38 M187 62Q280 116 373 62');break
 case 'coil':body=rect(150,35,255,31)+path('M105 74H169'+Array(11).fill('l-8 -48q1 -4 5 0l21 48').join('')+'H444')+label(278,20,'铁芯');break
 case 'motor':case 'generator':body=magnet+loop+label(280,46,key==='motor'?'通电线圈':'转动线圈')+path('M272 66V88 M288 66V88');break
 case 'greenhouse':case 'house':body=path('M180 86V45L280 7 380 45V86Z')+rect(199,50,47,35)+rect(309,50,47,35)+label(277,44,key==='greenhouse'?'温室':'模型');break
 case 'wave':case 'info':body=path(wave)+label(80,56,key==='wave'?'波源':'发射')+label(481,56,key==='wave'?'传播':'接收');break
 case 'network':body=rect(95,20,370,60)+path('M95 50L150 20 251 80 352 20 465 80')+label(280,16,'光纤');break
 case 'sun':body=sun+path('M175 30L330 56 M175 48L320 74')+path('M353 35H449L403 85H307Z M384 35L338 85 M416 35L370 85 M330 60H426')+label(404,22,'光伏板');break
 case 'conserve':body=rect(122,22,85,41)+circle(139,73,10,'#fff')+circle(188,73,10,'#fff')+path('M95 84H463 M220 43H287l-11 -6 M287 43l-11 6')+label(360,48,'滑行减速');break
 default:body=sun+path('M348 86V43L370 12 M348 43L308 40 M348 43L372 74')+circle(348,43,6,'#9fdbb5')+label(241,53,'清洁能源')
 }
 return '<g stroke="#305b82" stroke-width="2.4" fill="none" stroke-linejoin="round" transform="translate(0 26)">'+body+'</g>'
}
