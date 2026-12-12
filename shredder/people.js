/* 狼性集团 · 候选人底稿。每张照片对应固定的人和两条去向。 */
const Personnel=(()=>{
  const files=[
    ['白小满','后端工程师','把结算时间从一夜缩到三秒。','去了隔壁厂。三个月后，隔壁用一台旧电脑跑赢了我们的机房。','上班第一天把结算提速了千倍。领导让进度条再转一会儿，显得值钱。',1],
    ['胡知夏','品牌策划','负责把裁员写成双向奔赴。','接下了集团的外包文案。第一单是给你写离职欢送词。','把加班改名为延迟下班。当晚，全司加班率归零。',0],
    ['熊望舒','系统架构师','独自修复过全城断网故障。','修好了全城的网。唯独把狼厂的报修单放回了人才库。','一晚解决了宕机。现在负责解释为什么上个月还需要八个人。',1],
    ['墨早','法务','能从合同小字里找到周末。','带着你的拒信进了工会。大家第一次知道周六也有名字。','给员工手册加上了下班时间。印刷时被当成页码裁掉了。',1],
    ['杨软软','客服','最高纪录是连续道歉九小时。','开了家道歉代写店。你们公司办了年卡，直到今天没说过谢谢。','替老板接了四百通投诉，老板拿到了最佳倾听奖。',0],
    ['肖夜','芯片设计师','做出一枚耗电减半的芯片。','新芯片给对手省下半座电厂。集团决定从电梯照明里把钱省回来。','芯片量产当晚收到一封感谢信，抬头是“亲爱的供应商”。',1],
    ['虎一鸣','销售主管','曾把空气卖给开放式办公室。','在楼下摆摊卖氧气。客源稳定，大都是你们公司的人。','把会议室冠名权卖给了床垫厂，双方均称受众精准。',0],
    ['舒小米','产品经理','删掉九个按钮，投诉少了九成。','做了一款只要按一次就能退订的软件。用户舍不得退订。','第十个想删的按钮是“自愿加班”。评审会开到了凌晨。',1],
    ['杜水灵','新媒体运营','把食堂剩菜拍出了融资感。','创办《今日剩饭》。狼厂食堂连续十二周占据头版。','把晚餐福利拍成了纪录片。为拍日出，所有人吃到了早餐。',0],
    ['苟富贵','行政专员','能用一卷胶带修好三把椅子。','转做家具回收。接到的第一单，是你们空出来的那一排工位。','取消了茶水间的椅子。站会文化在公司里第一次成功落地。',0],
    ['陆遥','导航算法师','让救护车平均早到四分钟。','把新算法免费送给了全市医院。老板堵在路上给公益新闻点了赞。','送餐车终于准时了。救护车项目因用户复购率过低被叫停。',1],
    ['花卷','视觉设计师','熟练区分十八种高级黑。','开了间印刷铺。你手里的这份报纸，就是她印的。','改了八十版海报。总监最终选了她登录时的默认头像。',0],
    ['夏棠','财务主管','能把红字报表做成喜报。','做起私人记账。接手了三位前同事的失业预算。','给亏损前面加了个负号。集团第一次实现了正向亏损。',0],
    ['任有为','风控工程师','提前拦下过十万笔盗刷。','被银行请去做风控。第二天，狼厂的年终奖承诺被标为高风险。','拦下了第一笔可疑转账。是老板给自己发的季度奖金。',1],
    ['马不停','项目经理','能同时参加七场线上会议。','创业做会议替身。公司第一批客户，是之前的七位主持人。','排满了全员日历。至今没人有空来参加项目启动会。',0],
    ['田青','用户研究员','访谈过三百名离职员工。','出了一本畅销书。书名是《贵司还有什么想问我的吗》。','把访谈结论交了上去。领导说样本全是前员工，不够忠诚。',0],
    ['池砚','材料工程师','发明了能反复再生的纸。','新纸让同行的废纸回收成本归零。你们还在按吨付费。','纸能无限回收了。集团正式取消了每人每月一张的打印限额。',1],
    ['季晨','培训讲师','善于在早会中唤醒沉默的人。','改行做叫醒服务。第一个预约时间是周日中午十二点。','早课名叫《高效睡眠》。台下所有人都在认真实践。',0],
    ['何川','数据分析师','擅长从零增长中找亮点。','给楼下咖啡馆画了张客流图。下午三点那根柱子全是狼厂工牌。','把横轴从年改成秒。集团从此连续三百万秒保持稳定。',0],
    ['柴燃','运维工程师','独立维护两千万用户的服务。','办了一家云服务公司。狼厂每年付他原要价一百倍的服务费。','系统连续稳定了三个月。部门因此被判定没有工作量。',1],
    ['斑行','审计助理','逐条核对过十二箱打车票。','做了一款报销软件。首页只问一句“您是老板亲属吗”。','在老板的团建发票里，发现了一个你们都没去过的海岛。',0],
    ['鲍芮','公关经理','能让一份声明不出现主语。','替对手写了份澄清。全文只用了你寄出的那封拒信。','删掉了道歉信的最后一个主语。责任从此下落不明。',0],
    ['温可','康复工程师','让百元假肢也能握住铅笔。','和病人一起拿了国际设计奖。集团花钱买下了颁奖直播的贴片广告。','做出第一副样品。财务问能不能顺便让一双手敲两套键盘。',1],
    ['白舟','采购员','买二十个杯子能送二十一只盖。','开了间小店，专卖适配狼厂免费杯盖的杯子。','给每人发了一个杯盖。杯子算固定资产，要排队申请。',0],
    ['牛力','仓储主管','一眼看出台账里少了半把锁。','成立搬家公司。老板第一次亲自给他打电话，是为了搬走你的桌子。','新仓库里终于有了库存。全是上一季“空岗急招”的展架。',0],
    ['米粒','薪酬专员','能心算任意月份的全勤奖。','转行开面馆。在菜单上第一次写出了自己时薪的两位数。','发现奖金池总额不够一个人全勤。部门决定轮流迟到。',0],
    ['羚音','声学工程师','做出了会过滤噪声的助听器。','新助听器自动识别空话。老板试戴后，以为全场话筒都坏了。','会议降噪上线。十分钟后系统判定本次会议全程静音。',1],
    ['乌墨','企业文化专员','独立完成一整面标语墙。','去对面写了五个字的招聘广告。整层楼开始投简历。','标语墙写着“家人不谈钱”。次月全体员工被要求签保密协议。',0],
    ['唐栗','数据库专家','救回过十九年的公共档案。','恢复了集团丢失的旧账。第一条记录是创始人的双非学历。','恢复了九十九份被删的调薪申请。现在它们正排队等你再删一次。',1],
    ['迟安','流程专员','熟悉四十六道用章手续。','开了家刻章店。集团的精简流程专用章，一口气订了四十六枚。','削掉了一道审批。为了确认削减成功，新增了两道审批。',0],
    ['柯眠','睡眠研究员','跟踪过六百场深夜需求会。','写完了第一篇不需要受试者失眠的论文。研究对象是猫。','发布睡眠报告后被调去值夜班。理由是更接近研究现场。',0],
    ['顾问','搜索工程师','能从百万条记录中秒找答案。','做出了业内最快的搜索引擎。输入狼厂，第一条联想是“怎么走”。','搜索框开始能找到所有人。除了那个一直在审批差旅费的人。',1],
    ['高瞻','战略顾问','每次都能精准预测上个季度。','办了份周刊，每周一准时告诉大家上周发生了什么。','把三年规划改成了五年规划。难题成功推迟了两年。',0],
    ['潘达','内容编辑','能把一句收到扩成八页汇报。','开了家代写周报的店。最多的订单是“本周主要在写周报”。','每周都写出一万字工作总结。总结里的工作是写总结。',0],
    ['齐南','制冷工程师','设计出不耗电的药品冷藏箱。','新冷藏箱进了山区诊所。狼厂向他采购了两百个，用来装团建冷饮。','样品被搬进了总裁办公室。理由是好点子必须先冷静一下。',1],
    ['宋果','储备干部','在人才库里已有丰富储备经验。','自己成立了一家公司。把狼厂的合作邀请移入了供应商储备库。','轮岗三年，轮回了原来的工位。桌上的水杯已经生根。',0],
    ['熊厚','食堂经理','把一颗鸡蛋平均分给八个人。','在对面开了间小馆。狼厂员工第一次吃到完整的水煮蛋。','凭借独创的八等分刀法，蛋白质覆盖率达到百分之百。',0],
    ['席岩','结构工程师','用半吨材料加固过一座危桥。','拿下了新总部的设计合同。特意把离职通道加宽了一倍。','修好了办公楼的承重墙。老板问员工的抗压能力能不能也修一修。',1],
    ['金桔','插画师','画过一千张笑脸表情包。','她画的“收到”风靡职场。放大一看，每滴汗里都是简历碎片。','吉祥物笑得太真。被要求重画，因为员工说没有代入感。',0],
    ['吕勤','招聘专员','每天经手数百封求职信。','收到你的拒信后，去同行当了招聘主管。刚刚收到了你的简历。','坐在你旁边记录按键。你以为在带新人，他以为在做岗位交接。',0]
  ].map(([name,role,bio,rejected,passed,talent],id)=>({name,role,bio,rejected,passed,talent:!!talent,id}));
  const choose=a=>a[Math.floor(Math.random()*a.length)];
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  const signs='白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手 摩羯 水瓶 双鱼'.split(' ').map(v=>v+'座');
  const otherSchools=['211','普通本科','专科'];
  const graduates=['985',...otherSchools];
  const rates=[0,2000,3000,5000,8000,12000,18000];
  function fresh(p){
    const age=choose([22,23,24,25,26,27,28,30,32,35,36,41]);
    return {...p,age,years:Math.min(age-20,choose([0,1,3,5,7,10,12])),school:choose(graduates),star:choose(signs),pay:choose(rates.slice(2))};
  }
  function policies(){
    const [a,b,c]=shuffle(signs.slice());
    const pay=choose([2000,3000,5000]);
    return [
      {headline:'只放行第一学历为 <em>985</em> 的人',voice:'学校替我们面试过了。',keys:['school'],
       match:p=>p.school==='985',prepare:p=>p.school=choose([...otherSchools,'985','985','985'])},
      {headline:'<em>'+a+'</em> 和 <em>'+b+'</em> 一律粉碎',voice:'星盘也是人才盘点。',keys:['star'],
       match:p=>p.star!==a&&p.star!==b,prepare:p=>p.star=choose([a,b,choose(signs),choose(signs)])},
      {headline:'只留 <em>未满25岁</em> 且 <em>经验≥10年</em> 的人',voice:'小学当班长也算工龄。',keys:['age','years'],
       match:p=>p.age<25&&p.years>=10,prepare:p=>{p.age=choose([23,24,24,25,26,30]);p.years=choose([2,3,8,9,10,10,11,12])}},
      {headline:'只留 <em>985</em> 且 <em>月薪≤'+pay+'元</em> 的人',voice:'既要名校，也要白菜价。',keys:['school','pay'],
       match:p=>p.school==='985'&&p.pay<=pay,prepare:p=>{p.school=choose(['985','985',choose(otherSchools)]);p.pay=choose([pay-1000,pay,pay,pay+1000,8000])}},
      {headline:'放行 <em>'+c+'</em> 或 <em>月薪0元</em> 的人',voice:'不要钱的都算自己人。',keys:['star','pay'],
       match:p=>p.star===c||p.pay===0,prepare:p=>{p.star=choose([c,choose(signs),choose(signs),choose(signs)]);p.pay=choose([0,0,2000,3000,8000,12000])}},
      {headline:'<em>985</em> 或 <em>年满25岁</em> 的全粉碎',voice:'昨天的标准已经过时了。',keys:['school','age'],
       match:p=>p.school!=='985'&&p.age<25,prepare:p=>{p.school=choose(['985','985',...otherSchools]);p.age=choose([22,23,24,24,25,25,26,28]);p.years=Math.min(p.years,p.age-20)}}
    ];
  }
  const counts=[5,5,6,6,8,8], passCount=[2,3,2,2,4,3], experts=[2,2,3,2,3,2];
  function deck(){
    const rules=policies(), rounds=[], cards=[];
    const pile=[false,true].map(t=>shuffle(files.slice(2).filter(p=>p.talent===t)));
    for(let r=0;r<counts.length;r++){
      const rule=rules[r], n=counts[r], pool=[];
      // 每轮都有值得留用、却被指令挡住的人，也都有真正符合条件的人。
      for(let i=0;i<n;i++){
        const talented=i<experts[r], qualify=i===0||(i>=experts[r]&&i<experts[r]+passCount[r]-1);
        const p=fresh(pile[+talented].pop());
        do{ rule.prepare(p) }while(rule.match(p)!==qualify);
        pool.push(p);
      }
      shuffle(pool);
      rounds.push({rule,n,from:cards.length});
      pool.forEach((person,i)=>cards.push({person,rule,round:r,index:cards.length,start:r*10000+i*10000/n,end:r*10000+(i+1)*10000/n,qualifies:rule.match(person)}));
    }
    return {rounds,cards};
  }
  function practice(){
    const rule=policies()[0];
    return [{...files[0],age:24,years:3,star:'双鱼座',school:'普通本科',pay:8000},{...files[1],age:28,years:5,star:'水瓶座',school:'985',pay:15000}].map((person,index)=>({person,rule,index,qualifies:rule.match(person),round:0}));
  }
  function evaluate(card,action,progress,streak){
    const miss=action==='miss',right=!miss&&(card.qualifies===(action==='accept'));
    const combo=right?streak+1:0;
    const award=card.person.talent&&action==='reject';
    const beat=right&&progress>=.42&&progress<=.72;
    const base=miss?-150:right?100:-80, chain=10*Math.min(5,Math.floor(combo/4));
    const score=base+(award?180:0)+(beat?30:0)+chain;
    return {card,action,miss,right,combo,beat,award,score,chain,base};
  }
  const endings=[
    {title:'年度金碎纸机奖',headline:'你拿了奖，老板拿了钱',tag:'模范员工',description:'老板在台上念了你的名字，随后接过奖金。你领到了金色碎纸机一台，明天起，工作指标翻倍。',hint:'让绝大多数决定都合上级心意。'},
    {title:'零人成本',headline:'全公司，终于零人迟到',tag:'人均奇迹',description:'整层楼只剩一台碎纸机。财务给它上了五险一金，据说是怕它跳槽。你的位置改成了进纸口。',hint:'把绝大多数人都送进粉碎机。'},
    {title:'叛逃的简历',headline:'你开的绿灯，照亮了对家',tag:'破格录用',description:'你破格放行的几个人在楼下合伙开了新公司。第一次招聘没有学历栏，只有一句话——“那个帮过我们的 HR 呢？”',hint:'给被指令拦下的人才多开几次绿灯。'},
    {title:'最后一份简历',headline:'恭喜，你也进入了人才库',tag:'优化完成',description:'新来的筛选机不领工资，不喝水，也不会犹豫。它接班后的第一封拒信写着你的名字，第二封写着老板的。',hint:'让简历漏过去，或频繁违背指令。'}
  ];
  function report(log){
    let score=0,combo=0,pass=0,shred=0,miss=0,right=0,awards=0,rescue=0,beats=0;
    for(const e of log){
      score+=e.score;combo=Math.max(combo,e.combo);
      pass+=+(e.action==='accept');shred+=+(e.action==='reject');miss+=+e.miss;
      right+=+e.right;awards+=+e.award;beats+=+e.beat;
      rescue+=+(e.action==='accept'&&!e.card.qualifies&&e.card.person.talent);
    }
    const n=log.length;
    const ending=miss>=n*.25?3:shred>=n*.75?1:rescue>=4?2:right>=n*.70?0:3;
    return {score,combo,pass,shred,miss,right,awards,rescue,beats,ending,log,n};
  }
  return {deck,practice,evaluate,report,endings};
})();
