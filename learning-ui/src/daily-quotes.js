// Transcribed from the seven user-supplied images, in upload order.
// Keep the original wording and punctuation; source filenames are for review only.
export const dailyQuotes = [
  {
    id: 'action', source: '2611299j2z.jpg',
    preview: '做没做过的事情叫成长，做不愿意做的事情叫改变，做不敢做的事情叫突破。',
    text: '告诉孩子做个厉害的人\n\n世界上最厉害的人\n就是说起床就起床，\n说做就做，说玩就玩，\n说收心就收心，拿得起\n放得下。\n做没做过的事情叫成长，\n做不愿意做的事情叫改变，\n做不敢做的事情叫突破。\n\n最可怕的事情就是\n一天到晚什么都不做\n永远留给明天。'
  },
  {
    id: 'opportunity', source: '261129njty.jpg',
    preview: '从今天开始给自己定个小目标，先考上普高。',
    text: '考不上高中到底有多可怕\n很多孩子基本没概念\n\n首先，从落榜那刻起，义务教育就不再管你了。十五六岁初中文凭，但凡正规单位都不敢要，只能去工地、小餐馆，黑店去干最脏最累的活，拿最少的工资。没社保，没合同，老板随时可以把你撵走。\n\n其次，走入技校。大部分技校学生上课睡觉，逃课，打游戏，抽烟喝酒，混日子，身边全是摆烂的。\n\n再次，中考一锤子买卖就一次机会，进不了高中，考大学考研进好单位统统和你没关系。上场的资格都没有，别再相信条条大路通罗马了。\n\n所以接下来把中考当作你人生中的第一次大选择：你是苦几个月换一个几十年的好工作，还是混几个月换以后几十年等着被人挑、被人唾弃，自己说了算。\n\n从今天开始给自己定个小目标，先考上普高。进入高中还有三年时间可以去追。所以一定记住，现在吃学习的苦是你自己可以选择，以后吃生活的苦，是你躲都躲不掉的。早点清醒，别等到来不及！'
  },
  {
    id: 'learning', source: '261129wk7y.jpg',
    preview: '真正学会不是说听懂了、当场做对了就完事，而是过了很久之后，你依然能掌握。',
    text: '学习得走完整闭环才行，只听课不做题、只做题不改错、只改错不刷透，这些其实都是无效学习。提分的核心，就是把知识点吃透。真正学会不是说听懂了、当场做对了就完事，而是过了很久之后，你依然能掌握。打个比方吧，听课像是借光，做题是自己点灯，改错是在修路，只有吃透知识点，才能自己发光，把知识真正变成自己的能力。'
  },
  {
    id: 'discipline', source: '26112969zy.jpg',
    preview: '自律为王，他律为臣，不律为奴。',
    text: '自律为王，他律为臣，不律为奴。\n这句话是我高中老师说的，\n当时不理解，此时此刻无比理解。'
  },
  {
    id: 'mistakes', source: '261129g6cj.jpg',
    preview: '学霸跟学渣最大的区别就是。学霸做错了，就认为自己不会，立马找题刷。',
    text: '学霸跟学渣最大的区别就是。学霸做错了，就认为自己不会，立马找题刷。而学渣做错了，认为自己是粗心，下次肯定能做对。'
  },
  {
    id: 'games', source: '261129us4k.jpg',
    preview: '真正厉害的人，懂得分清主次，能守得住学习的底线。',
    text: '为什么不禁止游戏？因为禁止了游戏人人都可以上985、211。游戏的存在就是要筛选掉那部分聪明但不自律的人！\n\n很多孩子把成绩下滑归咎于游戏。其实游戏不会毁掉一个人，缺乏自控力才是。它就是一场无形筛选，筛选出聪明却管不住自己的学生。真正厉害的人，懂得分清主次，能守得住学习的底线。'
  },
  {
    id: 'persistence', source: '261129c8b8.jpg',
    preview: '当你学不进去的时候\n你就应该知道\n命运已经在筛选你了',
    text: '当你学不进去的时候\n你就应该知道\n命运已经在筛选你了\n不是学习为难你\n是生活在筛选愿意坚持的人'
  }
];

export function dailyQuote(date = new Date()) {
  // Local calendar days, independent of DST and elapsed hours since app launch.
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 10, 29)) / 86400000);
  return dailyQuotes[((day % dailyQuotes.length) + dailyQuotes.length) % dailyQuotes.length];
}
