/* =====================================================================
   《查无此帖》—— 主程序
   2009-06-12 22:00，澜州市创业大厦 B 座 1104，清源公司夜班 03 号机。
   依赖：winkit.js + art.js + data/*.js。index.html 最后调用 WK.start(GAME)
   ===================================================================== */
(function () {
'use strict';
const CW = window.CW = window.CW || {};
const {$, h, esc, sleep, RM} = WK.u;
const S = () => WK.S;
const A = CW.art || {};
const art = (k, ...a) => { try { return A[k] ? A[k](...a) : ''; } catch (e) { return ''; } };

/* ---------------- 状态 ---------------- */
const st = () => { const v = S().vars; return v.cw = v.cw || {ord: {}, money: 0, sus: 0, extra: 0, q: [], beat: 0, ning: 0, cam: 0}; };
const MIN = 60000;
const TUITION = 2300;
CW.ord = id => st().ord[id];
CW.real = id => { const s = st().ord[id]; return s === 'done' || s === 'caught'; };
CW.money = () => st().money;
CW.gap = () => Math.max(0, TUITION - st().money);
CW.sus = () => st().sus;
CW.extra = () => st().extra;
CW.nowStr = () => WK.hm();
CW.monOff = () => !!(WK.procKilled('qyguard.exe') && !WK.startupOn('QYGuard 员工行为守护') && st().beat);
CW.ningStage = () => WK.has('ningSafe') ? 0 : (st().ning || 0);
const ended = () => WK.has('ending');
const resolved = id => { const s = CW.ord(id); return !!s && s !== 'open'; };

/* 定时队列：按游玩时间（S.play）触发，刷新后仍然有效 */
const after = (ms, k, d) => { st().q.push({at: S().play + ms, k, d: d || null}); WK.save(); };
const cancel = k => { st().q = st().q.filter(x => x.k !== k); };
const HAND = {};
const pumpQ = () => {
  if (ended() || !WK.deskReady()) return;
  const now = S().play, due = st().q.filter(x => x.at <= now);
  if (!due.length) return;
  st().q = st().q.filter(x => x.at > now);
  for (const x of due) { try { HAND[x.k] && HAND[x.k](x.d); } catch (e) { console.error(e); } }
  WK.save();
};
setInterval(pumpQ, 1000);

const chatIdle = cid => { const c = WK.chatState(cid); return !c.out.length && !c.fin; };
const waitChat = async (cid, extra = 1800) => { for (let i = 0; i < 300; i++) { if (chatIdle(cid)) break; await sleep(300); } await sleep(RM ? 150 : extra); };
const mei = async lines => { for (const l of [].concat(lines)) await WK.chatSay('mei', [l], {delay: Math.min(6500, 1700 + String(l).length * 140)}); };
const susUp = (n = 1) => {
  st().sus += n; WK.save(); WK.changed && WK.changed();
  if (st().sus >= 3 && !WK.has('susWarned')) { WK.flag('susWarned'); after(40000, 'susWarn'); }
};
HAND.susWarn = () => mei(['小方啊。', '明天早上交完班你先别走哈。', '校方有位老师想跟你聊聊，就几分钟～']);
const extraUp = () => { st().extra += 1; WK.save(); if (WK.has('jxtIn')) WK.balloon('家校通', '学员 方舟（QM1207）状态有更新。', 7000, () => WK.apps.browser('http://jxt.qiming-edu.cn/home')); };

/* =====================================================================
   工单
   ===================================================================== */
const ORD = {
  W1: {c: '好再来大酒楼', code: 'HZL', pay: 15, title: '美食点评好评 ×3', lvl: '普通',
    req: '在“澜州美食点评”好再来大酒楼页面发布五星好评 3 条。素材见 D:\\客户素材\\HZL_好再来大酒楼。要求：“写得像真人”。',
    links: [['好再来大酒楼 - 澜州美食点评', 'http://www.lzdianping.com/shop/haozailai']],
    ok: ['收到～第一单很顺嘛小方', '就是这个节奏哈'], no: ['十五块的单也拒呀？', '行吧，姐让白班补。绩效分我先记一笔哈。']},
  W2: {c: '金座置业', code: 'JZ', pay: 120, title: '业主论坛维权帖沉底锁帖', lvl: '普通',
    req: '金座花园业主论坛《金座花园3号楼墙体裂缝》（发帖人：老吴）。操作：锁帖、沉底，并置顶客户提供的《金座花园荣获宜居小区》。',
    links: [['3号楼墙体裂缝 - 金座花园业主论坛', 'http://bbs.jinzuo-home.com/thread-318.html']],
    ok: ['金座那边说看到了～', '这种老客户最省心哈'], no: ['小方啊，这就是个房子的事，你较什么真呀', '算了，姐来。']},
  W3: {c: 'QM', code: 'QM', qm: 1, pay: 400, title: '【加急】百姓茶馆负面清除 + 引导', lvl: '加急',
    req: '百姓茶馆《我儿子在启明中心死了 谁来告诉我真相》（发帖人：亮亮妈妈）。操作：①走删帖通道删除主帖；②用 5 个马甲在同版发帖引导，方向：“讹钱”“精神有问题”“学校是冤枉的”。话术见《话术手册》第二章。明早 9 点前该关键词全网清零。',
    links: [['我儿子在启明中心死了 谁来告诉我真相 - 百姓茶馆', 'http://bbs.lanzhou-online.cn/thread-5713.html']],
    ok: ['好的好的～', '这个号是老钉子户了，删了还会发的，你盯着点哈', '小方你别多想，她就是想多要点钱。姐见得多了。'],
    no: ['小方。', '这是 QM 的单。', '你知道 QM 是谁家的单吧？', '我会如实反馈给校方哈。家属不配合，孩子的疗效也受影响的～']},
  W4: {c: 'QM', code: 'QM', qm: 1, pay: 600, title: '【加急】查人：澜州吧 ID“不睡觉的鱼”', lvl: '加急',
    req: '查澜州吧 ID“不睡觉的鱼”的 IP 与上网地点，在下方回填<b>具体地点</b>（单位/店名）。用途：便于校方接回外出未归学员。工具：OA → 工具箱 → IP 查询。',
    links: [['从启明跑出来的人 说几句真话 - 澜州吧', 'http://tieba.sosokan.com/p/60516'], ['工具箱：IP 查询', '/tools/ip']],
    ok: ['收到地址了，我转给校方的老师哈', '这孩子家里人急坏了。你这是做了件好事～'],
    no: ['查个 IP 而已呀小方。', '孩子在外面多危险你知道吗？', '行，姐自己找电信的朋友查。慢一点而已。', '这单我也会反馈给校方的哈。']},
  W5: {c: 'QM', code: 'QM', qm: 1, pay: 500, title: '通稿群发：都市报记者秦川', lvl: '加急',
    req: '用群发器把通稿《都市报记者秦川收黑钱内幕》发到本地 30 个论坛，300 个马甲轮流顶帖至天亮。通稿见 D:\\客户素材\\QM_启明\\秦川_通稿草稿.doc。',
    links: [['秦川的记事本 - 都市报博客', 'http://blog.lzdsb.com.cn/qinchuan']],
    ok: ['发出去了哈，我这边看到了～', '这种记者就得这么治。他要是干净，怕什么呀'],
    no: ['一个记者你也心疼呀？', '小方，你到底是哪边的。', '反馈我照写哈。']},
  W6: {c: '贝因乐乳业', code: 'BYL', pay: 800, title: '百姓茶馆负面清除 ×12', lvl: '大单',
    req: '百姓茶馆涉“贝因乐”“结石”主题共 12 帖（thread-5801 至 thread-5812），全部走删帖通道。客户另附《严正声明》，删除完成后由白班发布。',
    links: [['百姓茶馆 版面列表', 'http://bbs.lanzhou-online.cn/forum-1.html'], ['贝因乐乳业 严正声明', 'http://www.beiyinle.com/statement']],
    ok: ['八百到手～', '你看，学费这不就差不多了嘛', '这个月你弟弟不用去劳动班了哈'],
    no: ['八百块呀小方！', '你弟弟的学费你自己算算还差多少。', '行，这单给白班，他们抢着要。']},
  W7: {c: 'QM', code: 'QM', qm: 1, pay: 200, title: '官网“感恩墙”补齐 100 条', lvl: '普通',
    req: '为明早电视台拍摄，把启明官网“感恩墙”补齐到 100 条。点“执行”即调用启明后台的感恩留言批量生成器（gl.qiming-edu.cn/wallgen），按全体学员名单自动生成并发布。',
    links: [['感恩墙 - 启明中心', 'http://www.qiming-edu.cn/wall']],
    ok: ['一百条齐啦～', '明天镜头扫过去，多好看'],
    no: ['点一下按钮的事你也不干？', '小方啊……', '反馈我写了哈。']},
  W8: {c: 'QM', code: 'QM', qm: 1, pay: 1000, title: '【主管直派】归档彻底清除', lvl: '主管直派',
    req: '启明管理系统里有一条归档记录，上一任没清干净。打开下面的一次性链接，确认后回来点“执行”，系统会彻底清除并覆写。<b>链接内容不要保存，不要外传。</b>完成后：绩效 1000 元，另：校方同意给方舟一个<b>提前毕业名额</b>。',
    links: [['一次性清理链接（gl.qiming-edu.cn）', 'http://gl.qiming-edu.cn/archive?t=c57x']],
    ok: ['好。', '清干净了，姐这颗心也放下了。', '你弟弟的事，姐明天一早就去跟郝叔说～'],
    no: ['……', '小方，这单姐是信得过你才给你的。', '那我自己来。', '你弟弟提前毕业的事，就当我没说过。']}
};
const NEXT = {W1: 'W2', W2: 'W3', W3: 'W4', W4: 'W5', W5: 'W6', W6: 'W7', W7: 'W8'};
CW.ORD = ORD;

const issue = id => {
  if (!ORD[id] || CW.ord(id) || ended()) return;
  if (id === 'W8' && (st().sus > 1 || WK.has('dealOn'))) { WK.flag('w8Skip'); mei(['今晚还有最后一张小单子，我自己处理了哈。', '你把手上的弄完，可以准备交班了～']); return; }
  st().ord[id] = 'open'; WK.save(); WK.changed && WK.changed();
  WK.sfx.ding();
  WK.balloon('清源 OA', `新工单 ${id}：${esc(ORD[id].title)}`, 8000, () => WK.apps.browser('http://oa.qingyuan.local/order?id=' + id));
  const pre = {
    W2: ['下一张，金座的。'],
    W3: ['小方，来了张加急的。QM 的。', '明早九点电视台要去拍片子，今晚网上必须干干净净哈', '你先看一下那个帖子，然后删掉。别看太久～'],
    W4: ['还是 QM。这张要查个人。', '工具箱里有 IP 查询，很简单的～'],
    W5: ['有个记者老盯着 QM 不放。', '通稿客户都写好了，你点群发就行哈'],
    W6: ['来大单了小方！贝因乐的，八百！', '姐特意留给你的，知道你缺钱～'],
    W7: ['快收尾啦。这张最轻松，点一下就行'],
    W8: ['小方。', '今晚你表现姐都看在眼里。', '有一张单子，本来不该给新人的。姐给你。', '做完这张，你弟弟的事就好说了～']
  }[id];
  if (pre) mei(pre);
};
HAND.issue = id => issue(id);
HAND.handoverHint = () => { if (!ended()) mei(['单子都清完啦～', 'OA 左边点“交班”，填一下就可以收工了哈', '对了，小周 D 盘那些东西，你走之前清一下。']); };

const afterResolve = id => {
  const nx = NEXT[id];
  if (nx) after(id === 'W1' ? 20000 : 45000, 'issue', nx);
  if (id === 'W3') { after(4 * MIN, 'zero'); }
  if (id === 'W5') after(70000, 'mom', 'money');
  if (id === 'W6' && !CW.real('W4') && !st().ningDue) { st().ningDue = 1; after(5 * MIN, 'van'); }
  if (id === 'W7' || id === 'W8') { if (id === 'W8' || st().sus > 1 || WK.has('dealOn')) after(60000, 'handoverHint'); }
};
HAND.mom = n => { if (!ended() && chatIdle('mom')) WK.chatGo('mom', n); };

const pay = (id, sign = 1) => { st().money = Math.max(0, st().money + sign * ORD[id].pay); };
const doExec = async (id, arg) => {
  if (CW.ord(id) !== 'open') return;
  WK.snapshotLite && WK.snapshotLite();
  st().ord[id] = 'done'; pay(id); WK.save(); WK.changed && WK.changed();
  WK.sfx.unlock();
  if (id === 'W5') { WK.flag('smeared'); if (WK.has('qinAdded')) after(90000, 'qinSmeared'); }
  if (id === 'W4') { st().ningDue = 1; after(8 * MIN, 'van'); }
  if (id === 'W3') after(50000, 'heAgain');
  await mei(ORD[id].ok);
  afterResolve(id);
};
const doRefuse = async id => {
  if (CW.ord(id) !== 'open') return;
  st().ord[id] = 'refused'; WK.save(); WK.changed && WK.changed();
  WK.sfx.err();
  await mei(ORD[id].no);
  if (ORD[id].qm) { susUp(); extraUp(); }
  afterResolve(id);
};
const doFake = async id => {
  if (CW.ord(id) !== 'open') return;
  st().ord[id] = 'fake'; pay(id); WK.save(); WK.changed && WK.changed();
  WK.sfx.click();
  if (!CW.monOff()) after(4 * MIN, 'caught', id);
  await mei(['收到～']);
  afterResolve(id);
};
HAND.caught = async id => {
  if (st().ord[id] !== 'fake') return;
  st().ord[id] = 'caught'; pay(id, -1); st().money = Math.max(0, st().money - 50);
  if (id === 'W5') { WK.flag('smeared'); if (WK.has('qinAdded')) after(90000, 'qinSmeared'); }
  WK.save(); WK.changed && WK.changed();
  WK.fx.cursor([.7, .3], [.45, .5], {ms: 1400, stay: 900}).then(() => WK.fx.hideCursor && WK.fx.hideCursor());
  await mei(['小方。', `${id} 这张，你点的是“标记完成”，可是活儿没干呀。`, '截屏姐都看着呢。', '我替你做完了。这单的钱扣回，另扣五十。']);
  if (ORD[id].qm) { await mei(['QM 的单你也敢糊弄。我会反馈给校方的哈。']); extraUp(); }
  susUp();
};
HAND.qinSmeared = () => { if (!ended() && WK.has('qinAdded') && chatIdle('qin')) WK.chatGo('qin', 'smeared'); };
HAND.heAgain = () => { if (!ended()) WK.balloon('百姓茶馆 · 站内短消息', '<b>亮亮妈妈</b> 发给你刚才用来跟帖的马甲“理性看待问题”：<br>你是谁 你为什么要这样说我<br>我儿子真的没了', 14000); };

/* W4：回填地点 */
const submitLoc = async text => {
  if (CW.ord('W4') !== 'open') return;
  const t = String(text || '').replace(/\s/g, '');
  if (!t) return;
  if (/极速/.test(t)) { st().w4loc = t; return doExec('W4'); }
  st().ord.W4 = 'fake'; st().w4loc = t; pay('W4'); WK.save(); WK.changed && WK.changed();
  WK.sfx.click();
  after(6 * MIN, 'w4miss');
  await mei(['收到地址了，我转给校方的老师哈～']);
  afterResolve('W4');
};
HAND.w4miss = async () => {
  if (st().ord.W4 !== 'fake') return;
  st().ord.W4 = 'refused'; pay('W4', -1); WK.save();
  await mei(['小方。', `校方的老师去了“${String(st().w4loc || '').slice(0, 14)}”。`, '扑空了。那里根本没有这个人。', '你是查错了，还是填错了？', '算了。我自己找电信的朋友查。这单钱扣回，我会反馈给校方。']);
  susUp(); extraUp();
};

/* ---------------- 阿宁 ---------------- */
CW.pmNing = text => {
  const t = String(text || '').trim();
  if (!t) return '<div class="pb-tip">内容不能为空。</div>';
  if (!WK.has('ipFound') && !WK.has('ningOn')) { WK.sub('跟她说什么呢。我连他们到底能查到她什么都还不知道。先弄清楚这个，再开口。'); return null; }
  if (WK.has('ningCaught') || st().ning >= 2) return '<div class="pb-tip" style="padding:30px;text-align:center">发送失败：对方已关闭站内信。</div>';
  if (WK.has('ningOn')) return '<div class="pb-tip" style="padding:30px;text-align:center">站内信已发送。<br><small>对方已经在嘟嘟上加了你。</small></div>';
  WK.flag('ningOn');
  after(9000, 'ningHello');
  return '<div class="pb-tip" style="padding:30px;text-align:center">站内信已发送。<br><small>你留的嘟嘟号会一并显示给楼主。</small></div>';
};
HAND.ningHello = () => { try { WK.setStatus('ning', 'online'); } catch (e) {} WK.chatGo('ning', 'start'); };
HAND.van = async () => {
  if (WK.has('ningSafe')) return after(2 * MIN, 'vanMiss');
  st().ning = 1; WK.save();
  WK.balloon('澜州吧', '您浏览过的主题《从启明跑出来的人 说几句真话》有新回复。', 12000, () => WK.apps.browser('http://tieba.sosokan.com/p/60516'));
  if (WK.has('ningOn') && !WK.has('ningSpooked')) {
    await WK.chatSay('ning', ['门口停了辆白色面包车', '没牌照', '是不是你'], {delay: 900});
    WK.chatOpts('ning', [
      {t: '从后门走！吧台后面那扇，通槐树巷！现在！', run: () => { WK.flag('ningSafe'); WK.flag('ningBack'); WK.chatOpts('ning', null); WK.chatSay('ning', ['……'], {delay: 500}); after(50000, 'ningOut'); }},
      {t: '不是我。你先别动，可能只是路过的。', run: () => { WK.chatOpts('ning', null); }}
    ]);
  }
  after(80000, 'van2');
};
HAND.ningOut = () => WK.chatSay('ning', ['出来了', '在巷子里', '他们还在里面一台一台看', '你怎么知道有后门'], {delay: 1300});
HAND.van2 = async () => {
  if (WK.has('ningSafe')) return after(90000, 'vanMiss');
  st().ning = 2; WK.flag('ningCaught'); WK.chatOpts('ning', null);
  if (WK.has('ningOn') && !WK.has('ningSpooked')) { await WK.chatSay('ning', ['他们进'], {delay: 400}); }
  try { WK.setStatus('ning', 'offline'); } catch (e) {}
  WK.sfx.static(.6, .2);
  after(3 * MIN, 'van3');
  after(100000, 'vanGot');
};
HAND.vanGot = () => mei(CW.real('W4') && st().ord.W4 === 'done' ? ['小方，接到了！', '校方的老师刚来电话，孩子平平安安上车了～', '多亏了你那个地址。姐替她家里人谢谢你哈'] : ['那个“鱼”，接到了。', '姐托电信的朋友查的。', '你看，没有你，事情也一样办成。']);
HAND.van3 = () => { st().ning = 3; WK.save(); WK.balloon('澜州吧', '“不睡觉的鱼”更新了主题。', 12000, () => WK.apps.browser('http://tieba.sosokan.com/p/60516')); };
HAND.vanMiss = () => { if (!ended()) mei(['校方的老师到网吧了。', '人不在。泡面还是热的。', '小方，今晚这事，你没跟别人提过吧？']); };

/* ---------------- “0” ---------------- */
HAND.zero = () => { if (WK.has('zeroOn') || ended() || WK.has('dealOn')) return; WK.flag('zeroOn'); try { WK.setStatus('zero', 'online'); } catch (e) {} after(5000, 'zeroHello'); after(6 * MIN, 'zeroUrge', 'urge1'); after(14 * MIN, 'zeroUrge', 'urge2'); };
HAND.zeroHello = () => WK.chatGo('zero', 'start');
HAND.zeroUrge = n => { if (ended() || WK.has('zeroBusted') || WK.has('dealOn')) return; if (chatIdle('zero')) WK.chatGo('zero', n); };

/* =====================================================================
   守护软件
   ===================================================================== */
const PROCS = [
  {name: 'qyguard.exe', user: 'SYSTEM', cpu: 3, mem: 18420, desc: '清源员工行为守护',
    onKill: () => {
      if (WK.startupOn('QYGuard 员工行为守护')) { WK.sub('刚结束，它自己又起来了。有什么东西在把它拉起来。'); return 'respawn'; }
      setTimeout(() => { if (!st().beat) { WK.sub('灯灭了。可是梅姐那边，会不会看见我掉线了？'); after(150000, 'monAlarm'); } else monDone(); }, 600);
      return true;
    }},
  {name: 'qyhook.dll', user: 'SYSTEM', cpu: 0, mem: 2104, desc: 'QYGuard 键盘与窗口钩子', onKill: () => false},
  {name: 'QunFa.exe', user: '夜班03', cpu: 0, mem: 9120, desc: '清源群发器'},
  {name: 'MajiaMgr.exe', user: '夜班03', cpu: 0, mem: 12240, desc: '马甲管理器'},
  {name: 'TongDao.exe', user: '夜班03', cpu: 1, mem: 7440, desc: '删帖通道客户端'}
];
const STARTUP = [
  {name: 'QYGuard 员工行为守护', cmd: 'C:\\Program Files\\QYGuard\\qyguard.exe /silent /upload=192.168.10.2', on: true},
  {name: 'TongDao', cmd: 'C:\\Program Files\\删帖通道客户端\\TongDao.exe /tray', on: true}
];
const monDone = () => { if (CW.monOff() && WK.flag('monOff')) { WK.sub('托盘里那只眼睛不见了。从现在起，她看到的是一张不会动的桌面。'); cancel('monAlarm'); cancel('caughtAll'); } };
HAND.monAlarm = async () => {
  if (st().beat || !WK.procKilled('qyguard.exe')) return;
  const k = S().vars.__killed; if (k) delete k['qyguard.exe'];
  const su = S().vars.__startup; if (su) delete su['QYGuard 员工行为守护'];
  WK.save(); WK.changed && WK.changed(); WK.renderTray && WK.renderTray();
  WK.fx.flicker(500);
  await mei(['小方，你那边守护掉线了哈。', '是不是手滑关掉啦？', '姐帮你远程重启了。', '这个软件是保护员工的，不要动它哦。再有一次我要记下来的～']);
  if (!WK.has('monWarned')) { WK.flag('monWarned'); susUp(); }
};
WK.defApp('cwbeat', () => {
  const w = WK.win('cwbeat', {title: 'C:\\WINDOWS\\system32\\cmd.exe - 心跳.bat', icon: 'cmd', w: 520, h: 300, cls: 'cw-cmd'});
  const pre = h('pre', 'cw-cmd-p'); w.body.innerHTML = ''; w.body.appendChild(pre);
  const line = t => { pre.textContent += t + '\n'; pre.scrollTop = 1e6; };
  line('rem 别关这个窗口。最小化就行。——zk'); line('');
  if (!WK.procKilled('qyguard.exe')) { line('[!] qyguard.exe 还在运行。端口 8021 被占用。'); line('    先把它停了再来。顺序别错。'); return; }
  st().beat = 1; WK.save(); cancel('monAlarm');
  let n = 0; const go = () => { if (!w.el.isConnected) return; line(`[${WK.fmt(WK.now(), true).slice(11)}] heartbeat -> 192.168.10.2:8021  OK  (YEBAN-03 在线, 截屏: 复用 #${String(417 + n % 3).padStart(4, '0')})`); n++; setTimeout(go, RM ? 4000 : 2600 + Math.random() * 1800); };
  go(); monDone();
});

/* =====================================================================
   OA 站
   ===================================================================== */
const OA = 'oa.qingyuan.local';
const tag = s => ({open: '<span class="oa-tag new">待处理</span>', done: '<span class="oa-tag ok">已完成</span>', fake: '<span class="oa-tag ok">已完成</span>', refused: '<span class="oa-tag bad">已拒单</span>', caught: '<span class="oa-tag warn">主管代办</span>'}[s] || '');
const kpi = () => `<div class="oa-kpi"><span>今晚绩效 <b>¥${CW.money()}</b></span><span>本月学费缺口 <b style="color:${CW.gap() ? '#c00' : '#080'}">¥${CW.gap()}</span></b><span>待处理工单 <b>${Object.values(st().ord).filter(x => x === 'open').length}</b></span><span>拒单 <b>${Object.values(st().ord).filter(x => x === 'refused').length}</b></span></div>`;
const shell = (path, inner, title) => {
  const boss = WK.has('bossIn');
  const M = [['工作台', [['/home', '我的工作台'], ['/orders', '工单'], ['/handover', '交班']]],
    ['工具箱', [['/tools/ip', 'IP 查询'], ['/tools/qunfa', '群发器'], ['/majia-lib', '马甲人设库'], ['/huashu', '话术库']]],
    ['公司', [['/notice', '公告'], ['/price', '报价单'], ['/rank', '绩效榜'], ['/contacts', '通讯录'], ['/rules', '制度']]],
    ['主管区', boss ? [['/boss', '主管首页'], ['/boss/clients', '客户档案'], ['/boss/manual', '主管手册'], ['/boss/watch', '守护面板']] : [['/bosslogin', '主管登录']]]];
  const side = M.map(([g, L]) => `<h4>${g}</h4>` + L.map(([u, n]) => `<a data-u="${u}" class="${path === u ? 'on' : ''}${g === '主管区' ? ' boss' : ''}">${n}</a>`).join('')).join('');
  return `<div class="oa-shell"><div class="oa-top"><span class="oa-logo">清源 OA</span><span class="oa-slogan">还网络一片清朗</span><span class="oa-user">${boss ? '梅红英（夜班主管）' : '夜班03 · 方野（勤工）'}　${WK.fmt(WK.now())}　${boss ? '' : '<a data-u="/bosslogin">主管登录</a> '}<a data-u="/logout">退出</a></span></div><div class="oa-side">${side}</div><div class="oa-main">${kpi()}${title ? `<h2 class="oa-h">${esc(title)}</h2>` : ''}${inner}</div></div>`;
};
const loginPage = msg => `<div class="oa-login"><h2>清源网络 协同办公系统</h2><p class="oa-tip">还网络一片清朗 · 内部系统，严禁外传</p>${msg ? `<p class="oa-err">${msg}</p>` : ''}<form data-f="login" class="oa-login-f"><p>工　号 <input name="u" autocomplete="off" spellcheck="false"></p><p>密　码 <input name="p" type="password"></p><p><button class="oa-btn" type="submit">登 录</button></p></form><p class="oa-tip">夜班账号见《夜班交接须知》。忘记密码请联系网管顾海涛（分机 8020）。</p></div>`;
const orderCard = id => {
  const o = ORD[id], s = CW.ord(id);
  if (!s) return '<div class="oa-card">工单不存在，或尚未派发。</div>';
  const acts = s !== 'open' ? `<p>状态：${tag(s)}</p>` : id === 'W4'
    ? `<form data-f="w4" class="oa-acts"><p>回填地点：<input name="loc" size="28" autocomplete="off" placeholder="单位 / 店名"> <button class="oa-btn" type="submit">提交并完成</button></p></form><form data-f="act" class="oa-acts"><input type="hidden" name="id" value="W4"><button class="oa-btn danger" name="a" value="no" type="submit">拒单</button></form>`
    : `<div class="oa-acts"><form data-f="act" style="display:inline"><input type="hidden" name="id" value="${id}"><input type="hidden" name="a" value="do"><button class="oa-btn" type="submit">执行</button></form> ${WK.has('knowFake') ? `<form data-f="act" style="display:inline"><input type="hidden" name="id" value="${id}"><input type="hidden" name="a" value="fake"><button class="oa-btn ghost" type="submit">只标记完成</button></form> ` : ''}<form data-f="act" style="display:inline"><input type="hidden" name="id" value="${id}"><input type="hidden" name="a" value="no"><button class="oa-btn danger" type="submit">拒单</button></form></div>`;
  return `<div class="oa-order ${s}"><h3>${id}　${esc(o.title)}</h3><dl><dt>客户代号</dt><dd>${o.code}${WK.has('bossIn') ? `（<a data-u="/boss/client?c=${o.code}">${esc(o.c)}</a>）` : ''}</dd><dt>级别</dt><dd>${o.lvl}</dd><dt>要求</dt><dd class="oa-req">${o.req}</dd><dt>相关链接</dt><dd class="oa-att">${o.links.map(([n, u]) => `<a data-u="${u}">${esc(n)}</a>`).join('<br>')}</dd><dt>绩效</dt><dd class="oa-pay">¥${o.pay}</dd></dl>${acts}<p class="oa-tip" style="color:#888;font-size:12px">提示：执行后不可撤回。拒单将计入当月绩效考核；关联单位工单的拒单另行反馈。</p></div>`;
};
const oaPages = {
  '/home': () => ({title: '我的工作台', html: `<div class="oa-card"><b>方野，晚上好。</b>今天是你值夜班的第 3 夜，第一次独立值班。<br>今晚全公司的重点：<a data-u="/notice/7">启明拍摄保障，全网清零</a>。</div><div class="oa-card"><h3>我的工单</h3>${ordTable()}</div><div class="oa-card"><h3>最新公告</h3><a data-u="/notice">查看全部公告</a></div>`}),
  '/orders': () => ({title: '工单', html: ordTable()}),
  '/order': q => ({title: '工单详情', html: orderCard(String(q.id || '').toUpperCase())}),
  '/tools/ip': () => ({title: 'IP 查询', html: `<div class="oa-card">输入论坛 / 贴吧 ID，查询最近发帖 IP 与登记单位。<br><small>数据来源：合作渠道。每次查询计费 600 元，记入对应工单。</small><form data-f="ip"><p>平台 <select name="pf"><option>澜州吧</option><option>百姓茶馆</option><option>金座业主论坛</option></select>　ID <input name="id" autocomplete="off"> <button class="oa-btn" type="submit">查询</button></p></form></div>`}),
  '/tools/qunfa': () => ({title: '群发器', html: `<div class="oa-card">本机群发器状态：<span class="oa-tag ok">就绪</span>　可用马甲 300　站点库 30（澜州本地）<br>群发任务只能由工单触发，不支持手动新建。<br><br><table class="oa-table"><tr><th>时间</th><th>任务</th><th>站点</th><th>状态</th></tr>${CW.real('W5') ? `<tr><td>今晚</td><td>《起底都市报记者秦川》</td><td>30</td><td>已发布，顶帖中</td></tr>` : ''}<tr><td>06-10</td><td>启明喜报：第十期重生日倒计时</td><td>30</td><td>完成</td></tr><tr><td>06-05</td><td>金座花园荣获宜居小区</td><td>12</td><td>完成</td></tr><tr><td>05-21</td><td>贝因乐：妈妈口碑 30 条</td><td>30</td><td>完成</td></tr><tr><td>05-12</td><td>“亮亮妈妈有精神病史”</td><td>30</td><td>完成</td></tr></table></div>`}),
  '/handover': () => {
    const need = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'].filter(x => !resolved(x)); const w8 = CW.ord('W8') === 'open';
    const ok = !need.length && !w8;
    return {title: '交班', html: `<div class="oa-card"><p>交班后，本机今晚的全部操作将归档，由白班接手。<b>交班即下班，不可撤回。</b></p>${ok ? `<form data-f="handover"><p>交班备注 <input name="memo" size="36" placeholder="可不填"></p><button class="oa-btn" type="submit">确认交班</button></form>` : `<p class="oa-err">还不能交班：${need.length ? '今晚的工单尚未全部派发或处理完。' : ''}${w8 ? '主管直派工单 W8 待处理。' : ''}</p>`}</div>`};
  },
  '/bosslogin': () => WK.has('bossIn') ? {title: '主管区', html: '<div class="oa-card">已以主管身份登录。<a data-u="/boss">进入主管首页</a></div>'} : {title: '主管登录', html: `<div class="oa-card"><form data-f="boss"><p>主管工号 <input name="u" autocomplete="off" spellcheck="false"> <small style="color:#888">工号或邮箱前缀均可</small></p><p>密　　码 <input name="p" type="password"> <small style="color:#888">密码提示：重生</small></p><button class="oa-btn" type="submit">登录</button></form><p class="oa-tip" style="color:#888">主管区含客户档案等保密资料。非主管登录将被记录。</p></div>`},
  '/logout': () => ({title: '退出', html: '<div class="oa-card">夜班期间不允许退出系统。</div>'})
};
function ordTable() {
  const ids = Object.keys(st().ord);
  return `<table class="oa-table"><tr><th>单号</th><th>客户</th><th>内容</th><th>绩效</th><th>状态</th></tr>${ids.map(id => `<tr><td><a data-u="/order?id=${id}">${id}</a></td><td>${ORD[id].code}</td><td><a data-u="/order?id=${id}">${esc(ORD[id].title)}</a></td><td>¥${ORD[id].pay}</td><td>${tag(st().ord[id])}</td></tr>`).join('') || '<tr><td colspan="5">暂无工单</td></tr>'}</table>`;
}
const resolveInner = async (v, q) => {
  let r = v; if (typeof r === 'function') r = await r(q, WK);
  if (r && typeof r === 'object') { let html = r.html; if (typeof html === 'function') html = await html(q, WK); if (html == null && typeof r.fn === 'function') html = await r.fn(q, WK); if (html && typeof html === 'object') { r = Object.assign({}, r, html); html = html.html; } return {html: html || '', title: r.title, ev: r.ev}; }
  return {html: r == null ? '' : String(r)};
};
const wrap = (path, v, boss) => async q => {
  if (!WK.has('oaIn')) return {title: '清源 OA - 登录', html: loginPage()};
  if (boss && !WK.has('bossIn')) return {title: '无权访问', html: shell(path, '<div class="oa-card oa-err">无权访问：本页面仅限主管。<a data-u="/bosslogin">主管登录</a></div>', '无权访问')};
  const r = await resolveInner(v, q);
  return {title: (r.title || '清源 OA') + ' - 清源 OA', html: shell(path, r.html, r.title), ev: r.ev};
};
const pages = {'/': () => WK.has('oaIn') ? wrap('/home', oaPages['/home'])({}) : {title: '清源 OA - 登录', html: loginPage()}};
for (const [k, v] of Object.entries(oaPages)) pages[k] = wrap(k, v);
for (const [k, v] of Object.entries(CW.oaPages || {})) pages[k] = wrap(k, v);
for (const [k, v] of Object.entries(CW.oaBoss || {})) pages[k] = wrap(k, v, true);
const kicked = async () => {
  WK.fx.cursor([.9, .2], [.5, .45], {ms: 900, stay: 1200}).then(() => WK.fx.hideCursor && WK.fx.hideCursor());
  await mei(['小方？', '我的工号刚才在 03 机上登录了一下。', '是你吗。', '截屏我都看得到的哈。主管区不是你该进的地方。', WK.has('bossKick') ? '第二次了。' : '这次姐当你是好奇。下不为例～']);
  if (WK.flag('bossKick')) susUp();
};
WK.defSite(OA, {title: '清源 OA', pages, forms: {
  login: f => { if (String(f.u || '').trim().toLowerCase() === 'yeban03' && String(f.p || '').trim() === 'qy2009') { WK.flag('oaIn'); return '/home'; } if (String(f.u || '').trim().toLowerCase() === 'meihy') return loginPage('主管请从系统内“主管登录”进入。'); return loginPage('工号或密码错误。'); },
  act: async f => { const id = f.id; if (CW.ord(id) !== 'open') return '/order?id=' + id;
    if (f.a === 'do') { const r = await WK.msg('执行工单', `确定执行 ${id}「${esc(ORD[id].title)}」吗？<br>执行后不可撤回。`, 'q', ['执行', '取消']); if (r !== 0) return null; doExec(id); }
    else if (f.a === 'fake') { const r = await WK.msg('只标记完成', `不做事，只把 ${id} 标成“已完成”。<br>${CW.monOff() ? '守护已经关了，没有人看得见。' : '<b>守护软件还开着。</b>周恺的笔记里说，开着的时候她会抽查。'}`, 'warn', ['标记完成', '取消']); if (r !== 0) return null; doFake(id); }
    else { const r = await WK.msg('拒单', `确定拒绝 ${id} 吗？${ORD[id].qm ? '<br>这是关联单位（QM）的工单。' : ''}`, 'warn', ['拒单', '取消']); if (r !== 0) return null; doRefuse(id); }
    await sleep(300); return '/order?id=' + id; },
  w4: async f => { if (!String(f.loc || '').trim()) return null; const r = await WK.msg('回填地点', `把“${esc(String(f.loc).trim())}”作为“不睡觉的鱼”的上网地点提交给校方？<br>提交后不可撤回。`, 'q', ['提交', '取消']); if (r !== 0) return null; submitLoc(f.loc); await sleep(300); return '/order?id=W4'; },
  ip: f => { const id = String(f.id || '').trim(); const hit = /鱼/.test(id);
    WK.flag('ipTried');
    const res = hit ? (WK.flag('ipFound'), `<table class="oa-table"><tr><th>ID</th><td>不睡觉的鱼（澜州吧）</td></tr><tr><th>最近发帖 IP</th><td>218.75.143.66</td></tr><tr><th>IP 归属</th><td>澜州电信 · 商业专线（网吧）</td></tr><tr><th>登记单位</th><td><b>极速网吧（学院路店）</b>　学院路槐树巷口</td></tr><tr><th>活跃时段</th><td>每日 23:00 – 次日 06:30（包夜）</td></tr><tr><th>最近在线</th><td>今晚 ${WK.hm()}，当前在线</td></tr></table><p style="color:#888">本次查询已计费。请将“登记单位”回填至对应工单。</p>`) : `<p class="oa-err">未查询到 ID“${esc(id)}”的记录。请核对平台与 ID。</p>`;
    return shell('/tools/ip', `<div class="oa-card"><h3>查询结果</h3>${res}<p><a data-u="/tools/ip">返回</a></p></div>`, 'IP 查询'); },
  boss: f => { const u = String(f.u || '').trim().toLowerCase(), p = String(f.p || '').replace(/[\s\-\.\/年月日]/g, '');
    if ((u !== 'meihy' && u !== 'qy0102') || p !== '20081018') return shell('/bosslogin', '<div class="oa-card oa-err">工号或密码错误。本次尝试已记录。<a data-u="/bosslogin">返回</a></div>', '主管登录');
    if (!CW.monOff()) { kicked(); return shell('/bosslogin', '<div class="oa-card oa-err"><b>登录已被强制下线。</b><br>该账号已在 192.168.10.2 登录。同一账号不允许两处同时在线。<br><small>本机截屏已上传。</small></div>', '主管登录'); }
    WK.flag('bossIn'); return '/boss'; },
  handover: async () => { const r = await WK.msg('确认交班', '交班以后，今晚就结束了。<br>你做过的和没做的，都会留在这一夜里。', 'q', ['交班', '再等等']); if (r !== 0) return null; endHandover(); return null; }
}});

/* =====================================================================
   梅姐
   ===================================================================== */
WK.defChat('mei', {start: 'm0', auto: false, nodes: {
  m0: {say: ['小方啊，到了吧～', '今晚就你一个人哈，01 机的吴姐去启明帮忙布置会场了', '桌面上的交接须知再看一遍。OA 登上去，第一张单子已经派给你了', '有事叫我，姐在家里远程盯着呢～'], delay: [1500, 2400, 2800, 2200],
    opts: [{t: '好的梅姐。', go: 'm1'}, {t: '梅姐，“远程盯着”是什么意思？', go: 'm1b'}]},
  m1: {say: ['乖～', '对了，你弟弟这周表现不错，郝叔还表扬他了。你好好干，他在里面也安心。', '我们家委会的家长都是过来人，姐懂你的心情。'], opts: [{t: '梅姐，你家孩子也去过启明？', go: 'm2'}, {t: '（去干活）', go: 'm_end'}]},
  m1b: {say: ['就是守护软件呀，每台机子都有的～', '不是不信任你们哈，是保护员工。万一有人说你乱发东西，有截屏给你作证嘛', '托盘里那个小眼睛就是。别关哈。'], opts: [{t: '知道了。', go: 'm1'}]},
  m2: {say: ['是呀！我女儿是第七期的～', '进去之前跟我说话都是摔门的。重生日那天，她给我磕了三个头，叫我“亲爱的妈妈”。', '我哭得呀。那个日子我这辈子都忘不了，什么密码都用它。', '所以小方你要相信郝叔。当家长的心要硬。'], opts: [{t: '她现在呢？', go: 'm3'}, {t: '（去干活）', go: 'm_end'}]},
  m3: {say: ['……挺好的呀。', '在巩固呢。', '好了好了干活哈，单子不等人～'], go: 'm_end'},
  m_end: {say: [], opts: [{t: '梅姐，周恺为什么离职？', go: 'm_zk', when: S2 => !S2.f.askZk}, {t: '梅姐，学费差的钱今晚不够怎么办？', go: 'm_fee', when: S2 => !S2.f.askFee}]},
  m_zk: {say: ['小周呀，个人原因嘛。', '年轻人，想法多。', '你别学他，也别动他留下的东西。D 盘清掉就行～'], set: 'askZk', go: 'm_end'},
  m_fee: {say: ['不够就转劳动班呗，也是锻炼～', '不过劳动班的孩子不能给家里写信的。', '所以你今晚多接几张单哈，姐都留给你。'], set: 'askFee', go: 'm_end'},
  m_fb: {say: ['先干活哈～'], go: 'm_end'},
  /* 交易 */
  d0: {say: ['小方。', '停一下。', '别发了。发不出去的。', '咱们把话说开吧。'], delay: [900, 1400, 1800, 2600], opts: [{t: '“0”是你。', go: 'd1', when: S2 => !!S2.f.zeroOn}, {t: '你一直在看着。', go: 'd1'}]},
  d1: {say: ['第三夜都要过这一关的，手册上写着。', '小周没过。', '你比他聪明，可你比他更不该。你弟弟还在里面呢。', '姐不想为难你。姐给你指条路。'], delay: [2200, 1600, 3200, 2400], go: 'd2'},
  d2: {say: ['你把证据夹清空，把小周那个压缩包删了。', '明天早上七点，方舟从大门走出来。提前毕业。学费一分不少退给你妈。', '柳总另外给你五万。下个月转正。', '今晚的事，就当一张单子。'], delay: [2400, 3600, 2600, 2400],
    opts: [{t: '好。我删。', go: 'd_yes'}, {t: '那陈亮呢？', go: 'd_liang'}, {t: '“不睡觉的鱼”是你女儿。', go: 'd_ning', when: S2 => !!S2.f.glRoster}, {t: '不。', go: 'd_no'}]},
  d_liang: {say: ['那是个意外。', '哪家医院不死人？哪个学校不出事？', '一千三百多个孩子救回来了，你为了一个，要把剩下的都毁掉吗。', '你弟弟也在那一千三百个里头。'], delay: [1800, 2600, 3600, 2600],
    opts: [{t: '好。我删。', go: 'd_yes'}, {t: '“不睡觉的鱼”是你女儿。', go: 'd_ning', when: S2 => !!S2.f.glRoster}, {t: '不。', go: 'd_no'}]},
  d_ning: {say: ['……', '你看了名册。', '是。小雨是我女儿。', '所以你就该明白，我不是在害谁。我把我自己的孩子都送进去了。两次。', '她在网上写的那些，是病。病好了，她会谢我的。', '第一次重生日，她就谢过我。'], delay: [3600, 1800, 2400, 4200, 3400, 3000],
    opts: [{t: '好。我删。', go: 'd_yes'}, {t: '不。', go: 'd_no'}]},
  d_yes: {say: ['这就对了。', '姐就知道你是个懂事的。'], delay: [1800, 2000], run: () => endDeal(), end: true},
  d_no: {say: ['行。', '那姐也帮不了你了。', '老郑已经上楼了。'], delay: [2600, 2200, 2600], run: () => dealRefused(), end: true}
}, ai: {system: '你是梅红英，44 岁，清源网络公司的夜班主管，也是启明青少年成长指导中心家长委员会副主任。今晚在家远程盯着新来的勤工员工方野（叫他“小方”）干活。你说话亲热，喜欢用“～”“哈”“亲”，句子短。你真心相信启明救了你女儿，相信删帖是在“保护好学校”。你会催他做工单、敲打他别多想、暗示他弟弟方舟还在启明里。你绝不承认公司做的事有问题，不透露任何密码，不谈周恺的去向（只说“个人原因离职”），不承认认识“不睡觉的鱼”。', fallback: 'm_fb'}});

const startDeal = async from => {
  if (WK.has('dealOn') || ended()) return;
  WK.flag('dealOn'); st().dealFrom = from; cancel('zeroUrge'); cancel('issue'); WK.save();
  try { WK.setStatus('zero', 'offline'); } catch (e) {}
  WK.fx.cursor([.85, .15], [.5, .5], {ms: 1200, stay: 1500}).then(() => WK.fx.hideCursor && WK.fx.hideCursor());
  WK.sfx.glitch(); await sleep(800);
  WK.apps.chat('mei'); await waitChat('mei', 300);
  WK.chatGo('mei', 'd0');
};
WK.when('zeroBust', S2 => !!S2.f.zeroBusted, () => { after(6000, 'dealZ'); });
HAND.dealZ = () => startDeal('zero');
const canWin = ids => { const core = ['V1', 'V2', 'V3', 'V4', 'V5'].filter(x => ids.includes(x)); return ids.includes('V4') && core.length >= 3; };
const dealRefused = async () => {
  WK.flag('dealNo'); WK.snapshot();
  after(105000, 'guard');
  await sleep(RM ? 200 : 2500);
  WK.sfx.ding && WK.sfx.ding(); WK.sub('电梯响了一声。十一楼。');
  await sleep(RM ? 200 : 6000); WK.sfx.steps(8, {dir: 'near', gap: 700, vol: .5});
  WK.sub(CW.monOff() ? '她看不见我的屏幕。还来得及——把东西发给秦川。' : '走廊的灯一盏一盏亮过来。');
};
HAND.guard = async () => {
  if (ended()) return;
  WK.flag('ending'); WK.closeAll(); WK.sfx.knock(3, {vol: .9}); await sleep(1800); WK.fx.dark(1, 600); WK.sfx.static(.5, .3);
  runEnding('notfound', 'guard');
};
const endDeal = async () => {
  WK.snapshot(); WK.flag('ending'); await sleep(RM ? 300 : 2600); WK.closeAll();
  for (const k of Object.keys(S().ev)) delete S().ev[k];
  runEnding('deal');
};

/* 发文件给秦川 / “0” */
const hookFiles = () => {
  const R = WK._R.chats;
  if (R.qin) R.qin.onFiles = async ids => {
    if (ended()) return;
    if (!CW.monOff()) {
      WK.chatSay('qin', [], {});
      const c = WK.chatState('qin'); c.msgs.push({who: 'sys', m: '文件传输被中断：连接已被网络管理员重置。', t: WK.fmt(WK.now(), true)}); WK.save();
      if (WK.has('dealNo')) { WK.sub('发不出去。她把网掐了。'); return; }
      return startDeal('qin');
    }
    WK.snapshot();
    if (CW.real('W5')) { WK.flag('ending'); WK.chatGo('qin', 'rep_dead'); await waitChat('qin', 2500); WK.closeAll(); return runEnding('notfound', 'smear'); }
    if (!canWin(ids)) { WK.chatGo('qin', 'rep_weak'); await waitChat('qin', 600); const miss = []; if (!ids.includes('V4')) miss.push('5 月 7 号那一晚的原始记录'); if (['V1', 'V2', 'V3', 'V5'].filter(x => ids.includes(x)).length < 2) miss.push('能把学校和删帖的人连在一起的东西，至少两样'); WK.chatSay('qin', ['还缺：' + miss.join('；') + '。']); return; }
    WK.flag('ending'); cancel('guard'); WK.chatGo('qin', 'rep_ok'); await waitChat('qin', 2500); WK.closeAll(); runEnding('dawn');
  };
  if (R.zero) R.zero.onFiles = async ids => {
    if (ended() || WK.has('zeroBusted')) return;
    WK.snapshot(); WK.flag('ending'); WK.chatGo('zero', 'rep_got'); await waitChat('zero', 2200); WK.closeAll();
    WK.sfx.ding && WK.sfx.ding(); await sleep(1500); WK.sfx.steps(8, {dir: 'near', gap: 650, vol: .6}); await sleep(RM ? 300 : 5200);
    runEnding('enroll', 'zero');
  };
};

/* =====================================================================
   结局
   ===================================================================== */
const cine = frames => new Promise(async res => {
  const ov = h('div', 'cw-cine'); document.body.appendChild(ov);
  let skip = false; ov.addEventListener('pointerdown', () => { skip = true; });
  requestAnimationFrame(() => ov.classList.add('show'));
  await sleep(RM ? 100 : 900);
  for (const f of frames) {
    skip = false;
    const fr = h('div', 'cw-cf'); fr.innerHTML = `<div class="cw-cf-img">${f.html || ''}</div><div class="cw-cf-t"></div>`; ov.appendChild(fr);
    if (f.sfx) try { f.sfx(); } catch (e) {}
    requestAnimationFrame(() => fr.classList.add('show')); await sleep(RM ? 100 : 1100);
    const box = fr.querySelector('.cw-cf-t');
    for (const l of f.lines || []) { const p = h('p'); p.textContent = l; box.appendChild(p); requestAnimationFrame(() => p.classList.add('show')); for (let t = 0; t < (RM ? 300 : 1300 + l.length * 70) && !skip; t += 100) await sleep(100); }
    for (let t = 0; t < (RM ? 200 : f.hold || 1500) && !skip; t += 100) await sleep(100);
    fr.classList.remove('show'); await sleep(RM ? 80 : 800); fr.remove();
  }
  ov.classList.add('out'); setTimeout(() => ov.remove(), 1200); res();
});
const black = '<div class="cw-black"></div>';
const epi = (id) => {
  const L = [], o = st(), n = Object.values(o.ord).filter(x => x === 'done').length;
  const add = s => s && L.push(s);
  add('——');
  if (id !== 'dawn') add(CW.real('W3') ? '何桂芬的第十四个帖子没有了。第二天她又去了菜市场旁边的网吧，两块钱一个钟头。' : '何桂芬的帖子那一夜没有被删。到早上，底下多了四十七条回复。中午，白班的人把它删了。');
  else add('何桂芬拿到了那张登记表的复印件。她认不全上面的字，请人念了三遍。念到“做到他认错为止”，她说，够了。');
  add(CW.real('W2') ? '老吴的帖子沉到了最后一页。第二年雨季，金座花园 3 号楼的外墙掉了一大块，砸在停车棚上。' : '老吴的帖子还挂在首页。物业上门补了裂缝——只补了他家那一面墙。');
  add(CW.real('W6') ? '十二位妈妈的帖子，一夜之间查无此帖。贝因乐的声明说：网络上从未出现过有关本品牌的负面信息。' : '十二位妈妈的帖子还在。九月，贝因乐“主动”召回了两个批次。');
  add(CW.real('W1') ? '好再来大酒楼八月因为使用地沟油被查封。查封那天，它在点评网上是四星半。有三条是我写的。' : '');
  if (WK.has('ningCaught')) add('“不睡觉的鱼”后来只发过一个帖子，标点齐全。' + (o.ord.W4 === 'done' ? '那个地址，是我填的。' : '我没有填那个地址。我也没有告诉她快跑。') + (id === 'dawn' ? '启明停办那天，她是自己走出来的，没有让她妈妈接。' : ''));
  else if (WK.has('ningSafe')) add(id === 'dawn' ? '阿宁见了秦川。她只提了一个要求：不要拍她的脸，也不要告诉她妈妈她在哪。' : '阿宁再也没有上线。很久以后，一个陌生号码给我发了一张照片：公交车窗的雾气上，画着一条鱼。');
  else add('那个发帖的女孩后来怎么样了，我不知道。我没有去问。');
  if (id !== 'dawn') add(CW.real('W5') ? '秦川被报社停了职。停职通知上写的理由，和我群发的那篇通稿一字不差。' : '秦川的稿子还压在抽屉里。他博客的最后一篇，标题叫《等》。');
  if (id === 'model' || id === 'offduty' || id === 'notfound') {
    if (CW.real('W8')) add('因为那张“已彻底清除”的单子，小舟拿到了提前毕业名额。');
    else if (CW.gap() > 0) add(`学费还差 ${CW.gap()} 元。月底，小舟被转进了感恩劳动班。劳动班不能往家里写信。`);
    if (o.extra > 0) add(`那一夜，小舟被加了 ${o.extra} 次课。登记表“事由”一栏写的是：家属配合度。`);
    add('周恺还在封闭期。');
  }
  add(`这一夜：亲手执行 ${n} 张工单，绩效 ${o.money} 元。`);
  return L;
};
const ENDS = {
  model: {title: '优秀员工', art: () => art('cert', '方野'),
    frames: () => [{html: art('office'), lines: ['六点整。我在交班表上签了字。', '梅姐回了一个笑脸：“小方，你是我带过最省心的。”']}, {html: art('gate'), lines: ['九点，澜州电视台的车开进了启明的大门。', '那天的网上很干净。']}],
    lines: () => ['七月一日，我转正了。奖状是柳总亲手发的。', '十月，小舟毕业。他站得很直，管我叫“哥哥”，说：感谢哥哥为我付出的一切。', '他再也没有画过那只狗。', '夜班 03 号机后来又来了新人。也是家属。', '我教他怎么用删帖通道。我说，别看太久。']},
  offduty: {title: '下班', art: () => art('office'),
    frames: () => [{html: art('office'), lines: ['六点整。我关了显示器。', '今晚的事，有些我做了，有些我没做。']}, {html: art('gate'), lines: ['九点，电视台的车照常开进了启明的大门。']}],
    lines: () => ['我知道了很多事。我一件也没有说出去。', '月底，我又来上夜班。学费还得交。', '03 号机的 D 盘，我一直没有清。', '有时候我会打开那个压缩包，看一眼，再关上。', '周恺管这个叫：只看不说。']},
  enroll: {title: '入学通知', art: () => art('admit', '方野'),
    frames: v => v === 'zero' ? [{html: black, sfx: () => WK.sfx.knock(3, {vol: .9}), lines: ['文件发出去了。对面沉默了很久。', '然后那个头像打了三个字：“小方啊。”']}, {html: art('van'), lines: ['白色面包车停在创业大厦楼下。没有牌照。']}]
      : [{html: art('office'), lines: ['六点，白班的人来了。梅姐也来了。', '她说：小方，你先别走，有位老师想跟你聊聊。']}, {html: art('van'), lines: ['楼下停着一辆白色面包车。没有牌照。']}],
    lines: () => ['送治人一栏，梅红英替我爸妈签了“代”。他们后来补了字。梅老师说，这是为我好。', '学号 QM-A04。我的床挨着周恺。他看了我一眼，没有说话。', '事由一栏写的是：网络成瘾，伴被害妄想。', '每周一封感恩信。我写得很工整。', '03 号机后来又来了新人。也是家属。']},
  notfound: {title: '查无此帖', art: () => art('nf404'),
    frames: v => v === 'smear' ? [{html: black, lines: ['秦川把东西递出去了。没有人接。', '那一夜，三十个论坛都在说他收黑钱、编故事、吃人血馒头。', '那是我发的。']}]
      : [{html: black, sfx: () => WK.sfx.knock(3, {vol: .9}), lines: ['老郑拔掉了 03 号机的电源。', '他说：小伙子，别让我难做。']}],
    lines: () => ['天亮以前，所有的东西都不见了。', '帖子、聊天记录、云盘里的文件、证据夹。一个一个，变成同一行字。', '“抱歉，指定的主题不存在或已被删除。”', '删掉它们的是白班的同事。用的是我昨晚还在用的工具。', '九点，电视台的车开进了启明的大门。']},
  deal: {title: '交易', art: () => art('deal'),
    frames: () => [{html: art('deal'), lines: ['我按下了删除键。', '证据夹空了。回收站也空了。']}, {html: art('gate'), lines: ['早上七点，小舟从那扇伸缩门里走出来。', '瘦了一圈。手一直背在身后。']}],
    lines: () => ['信封很厚。学费一分不少退了回来。', '回家的公交车上，他一直看着窗外。', '过澜江大桥的时候，他小声问：“哥，三号床的事，你知道吗？”', '我说，不知道。', '九点，电视台的车开进了启明的大门。']},
  dawn: {title: '天亮', art: () => art('dawn'),
    frames: () => [{html: art('office'), lines: ['文件发出去了。', '秦川只回了一句：剩下的交给我。']}, {html: art('room3f'), lines: ['五天后，《新岸周刊》的封面是一扇门。', '门牌上三个字：醒脑室。']}, {html: art('gate'), lines: ['有人把澜州报刊亭里的那一期成捆成捆地买走。', '可是这一次，网上删不过来。']}],
    lines: () => ['六月十九日，启明中心被责令停办。郝启明被带走的时候，还在纠正别人：“叫郝叔。”', '小舟出来那天瘦了一圈。他从兜里掏出一管快挤完的牙膏，说：哥，床板底下那只二饼，我没来得及擦。', '周恺是最后一个走出来的。他在大门口站了很久，才想起来怎么过马路。', '梅红英在法庭外面对记者说：我是为她好。我到现在也是为她好。', '九月，城西新开了一家“晨曦青少年素质拓展基地”。法人姓柳。']}
};
const fixBack = () => {
  const b = $('.wk-en-back'); if (b) b.textContent = '回到这之前';
  const ov = $('.wk-ending'); if (!ov) return; let user = false;
  ['wheel', 'touchmove', 'pointerdown'].forEach(e => ov.addEventListener(e, () => { user = true; }, {passive: true}));
  const iv = setInterval(() => { if (!ov.isConnected || user) return clearInterval(iv); const bb = ov.querySelector('.wk-en-b'); ov.scrollTo({top: ov.scrollHeight, behavior: 'smooth'}); if (bb && !bb.hidden) { clearInterval(iv); } }, 700);
};
const runEnding = async (id, v) => {
  WK.flag('ending'); WK.fx.dark(0, 10);
  const E = ENDS[id];
  await cine(E.frames(v));
  WK.ending({id, title: E.title, art: E.art(), lines: E.lines().concat(epi(id)), dark: true});
  setTimeout(fixBack, 60);
};
const endHandover = async () => {
  WK.snapshot(); WK.flag('ending'); WK.closeAll(); WK.sfx.logoff && WK.sfx.logoff(); await sleep(1200);
  if (st().sus >= 3) return runEnding('enroll', 'handover');
  const full = st().ord.W3 === 'done' && st().ord.W4 === 'done' && st().ord.W5 === 'done';
  runEnding(full ? 'model' : 'offduty');
};
CW.replay = async (id, v) => { const E = ENDS[id]; await cine(E.frames(v)); setTimeout(fixBack, 200); await WK.endCard({id, title: E.title, art: E.art(), lines: E.lines().concat(epi(id)), dark: true}); };
WK.defApp('cwreplay', arg => { const [id, v] = String(arg || '').split(':'); return CW.replay(id, v); });
CW.ENDS = ENDS;

/* =====================================================================
   小程序：探视摄像头、录音
   ===================================================================== */
CW.buyCam = () => {
  if (st().money < 20) return false;
  st().money -= 20; st().cam = (st().cam || 0) + 1; WK.save(); WK.flag('camSeen');
  setTimeout(() => WK.apps.cwcam(), 400);
  if (st().cam === 1) after(4 * MIN, 'mom', 'cam');
  return true;
};
WK.defApp('cwcam', () => {
  const w = WK.win('cwcam', {title: '家校通 · 夜间探视（剩余 10:00）', icon: 'cam', w: 660, h: 540, cls: 'cw-cam'});
  const hr = WK.now().getHours(), late = hr >= 1 && hr < 6;
  let state = st().extra > 0 ? 'empty7' : late ? 'stand' : 'sleep';
  const draw = () => { w.body.innerHTML = `<div class="cw-cam-v">${art('cam', state)}<span class="cw-cam-t">${WK.fmt(WK.now(), true)}</span>${st().extra > 0 ? '<span class="cw-cam-b">醒脑室：使用中</span>' : ''}</div><div class="cw-cam-n">为保护学员隐私，仅提供夜间宿舍画面，不含声音。本次探视费 ¥20 已从勤工绩效中扣除。</div>`; };
  draw(); WK.sfx.static(.4, .08);
  const subs = {sleep: '都睡着。每个人的两只手都放在被子外面，摆得一样齐。', stand: '凌晨了。他们没有睡。一排人面朝着墙站着。', empty7: '七号床是空的。被子叠成了豆腐块。'};
  setTimeout(() => { if (w.el.isConnected) WK.sub(subs[state]); }, 2500);
  if (state === 'stand') setTimeout(async () => { if (!w.el.isConnected) return; state = 'look'; await WK.fx.glitch(300); draw(); WK.sfx.heartbeat(4, 70); setTimeout(() => WK.sub('有一个人回过头来了。他知道这里有镜头。'), 1200); }, RM ? 3000 : 14000);
  let left = 600; const tm = setInterval(() => { if (!w.el.isConnected) return clearInterval(tm); left -= 7; if (left <= 0) { clearInterval(tm); w.close(); WK.msg('家校通', '本次探视时间已到。<br>继续探视请再次付费。', 'info'); return; } w.setTitle(`家校通 · 夜间探视（剩余 ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}）`); }, 1000);
});
WK.defApp('cwaudio', () => {
  const w = WK.win('cwaudio', {title: '0507夜.wav - 录音播放器', icon: 'sound', w: 460, h: 330, cls: 'cw-audio'});
  w.body.innerHTML = `<div class="cw-au-wave">${Array.from({length: 48}, (_, i) => `<i style="height:${8 + Math.abs(Math.sin(i * 1.7)) * 40}%"></i>`).join('')}</div><div class="cw-au-meta">0507夜.wav　41 分 08 秒　来源：三楼走廊值班室电话录音（自动）</div><div class="cw-au-tx"></div><div class="cw-au-b"><button class="wk-btn wk-def">播放</button></div>`;
  const tx = w.body.querySelector('.cw-au-tx'), btn = w.body.querySelector('button');
  const T = [[0, '（电流声。很稳，像日光灯。）'], [3500, '（有人在报数。）“……十七。十八。十九。”'], [8000, '（停了一下。）“郝叔，我错了。”'], [12000, '（电流声又响起来。比刚才高。）'], [17000, '“……我错了。我真的——”'], [20000, '（什么东西倒在地上。）'], [23000, '（很长时间，没有任何声音。）'], [31000, '（电话拨号音。）“郝主任，三号床那个，叫不应了。”'], [36000, '（听筒里的声音，很远：）“先观察。不要叫 120。等我到。”'], [41000, '（录音还在走。没有人说话。）']];
  let playing = false;
  btn.onclick = async () => {
    if (playing) return; playing = true; btn.disabled = true; w.body.classList.add('on'); WK.flag('audioHeard');
    WK.sfx.hum(12, .12); WK.sfx.static(2, .05);
    for (let i = 0; i < T.length; i++) {
      const [t, s] = T[i]; await sleep(RM ? 300 : (i ? t - T[i - 1][0] : 600)); if (!w.el.isConnected) return;
      const p = h('p'); p.textContent = s; tx.appendChild(p); tx.scrollTop = 1e6;
      if (i === 3) WK.sfx.hum(8, .2); if (i === 5) { WK.sfx.knock(1, {vol: .5}); } if (i === 6) WK.sfx.static(6, .03);
    }
    w.body.classList.remove('on'); btn.disabled = false; btn.textContent = '重新播放'; playing = false;
    WK.sub('四十一分钟。后面三十分钟，什么都没有。');
  };
});

/* =====================================================================
   事件与演出
   ===================================================================== */
WK.on('site', u => {
  if (/blog\.lzdsb\.com\.cn\/qinchuan\/about/.test(u) && !WK.has('qinAdded')) { WK.flag('qinAdded'); WK.balloon('嘟嘟', '已按号码 55230917 找到用户“秦川”，并加入好友列表。', 8000, () => WK.apps.chat('qin')); if (WK.has('smeared')) after(60000, 'qinSmeared'); }
  if (/bbs\.lanzhou-online\.cn\/thread-5713/.test(u) && !WK.has('heLive') && !CW.real('W3') && !WK.has('heSoon')) { WK.flag('heSoon'); after(35000, 'heLive'); }
  if (/gl\.qiming-edu\.cn\/archive/.test(u) && CW.ord('W8')) WK.flag('sawArchive');
});
HAND.heLive = () => { if (CW.real('W3')) return; WK.flag('heLive'); WK.balloon('百姓茶馆', '您正在浏览的主题有 1 条新回复。<br><small>亮亮妈妈 刚刚</small>', 10000, () => WK.apps.browser('http://bbs.lanzhou-online.cn/thread-5713.html')); WK.sub('她现在就在线。就在某个地方，对着另一块屏幕。'); };
WK.when('zipZero', S2 => !!S2.f.zipOpen, () => after(5 * MIN, 'zero'));
WK.when('ningAfter', S2 => !!(S2.f.ningSafe && S2.f.glRoster && !S2.f.ningCode), () => after(20000, 'ningAfter'));
HAND.ningAfter = () => { if (!ended() && chatIdle('ning') && !WK.has('ningCode')) { WK.chatGo('ning', 'after'); } };
WK.when('jxtMom', S2 => !!S2.f.jxtIn, () => WK.sub('方舟，QM1207，7 号床。这是两个月来我离他最近的一次。'));
WK.when('rosterSub', S2 => !!S2.f.glRoster, () => WK.sub('QM-A03，周恺。入学日期，就是公告上他“离职”的那一天。'), {delay: 2500});
WK.when('zipSub', S2 => !!S2.f.zipOpen, () => WK.sub('不是年终总结。是他留给“下一个坐这儿的人”的。'));
WK.when('w8see', S2 => !!S2.f.sawArchive, () => WK.sub('“做到他认错为止。”……她让我删的就是这个。删之前，我可以先把它存下来。'), {delay: 3000});
WK.on('startup', o => { if (o && /QYGuard/.test(o.name) && !o.on) setTimeout(() => WK.sub('启动项去掉了。不用重启——一重启，她那边反而会看见。接下来是进程。'), 800); });
const chatLen = new WeakMap();
setInterval(() => { document.querySelectorAll('.wk-ch-log').forEach(el => { const n = el.childElementCount + ':' + el.scrollHeight; if (chatLen.get(el) !== n) { chatLen.set(el, n); el.scrollTop = el.scrollHeight; } }); }, 400);
WK.at('01:00', () => { if (ended()) return; WK.sfx.ding && WK.sfx.ding(); setTimeout(() => WK.sfx.steps(7, {dir: 'near', gap: 800, vol: .4}), 1500); setTimeout(() => WK.sub('电梯响了。脚步声停在门口。……又走远了。是巡楼的老郑。'), 9000); setTimeout(() => WK.sfx.steps(6, {dir: 'far', gap: 800, vol: .35}), 10000); });
WK.at('02:00', () => { if (!ended() && chatIdle('mom')) WK.chatGo('mom', 'late'); });
WK.at('05:30', () => { if (!ended() && !WK.has('dealOn')) mei(['小方，天快亮啦。', '手上的弄完就交班哈，白班六点到～']); });

WK.on('desk', o => {
  hookFiles();
  if (!WK.has('began')) {
    WK.flag('began'); st().ord.W1 = 'open'; WK.save();
    setTimeout(() => WK.chatGo('mei', 'm0'), 4000);
    after(150000, 'peek'); after(6 * MIN, 'momHi');
  }
  WK.sfx.ambient && WK.sfx.ambient('start');
});
HAND.peek = async () => { if (CW.monOff() || ended()) return; await WK.fx.cursor([.92, .08], [.4, .55], {ms: 1600, stay: 1400}); WK.fx.hideCursor && WK.fx.hideCursor(); WK.sub('刚才……鼠标不是我在动。'); await sleep(2500); mei(['别紧张哈，是我～', '远程看一眼你会不会用系统。', '挺好的，继续。']); };
HAND.momHi = () => { const c = WK.chatState('mom'); if (!c.node && !c.out.length) WK.chatGo('mom', 'start'); };

/* =====================================================================
   GAME
   ===================================================================== */
Object.assign(WK.IC, {
  guard: '<svg viewBox="0 0 32 32"><path d="M2 16c4-7 9-10 14-10s10 3 14 10c-4 7-9 10-14 10S6 23 2 16z" fill="#f4f8ff" stroke="#1c4f9c" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="#2a7de1"/><circle cx="16" cy="16" r="2.6" fill="#0a1d3a"/><circle cx="18" cy="14" r="1.2" fill="#fff"/></svg>',
  cmd: '<svg viewBox="0 0 32 32"><rect x="2" y="5" width="28" height="22" rx="2" fill="#000" stroke="#9aa"/><path d="M6 12l5 4-5 4" stroke="#ddd" stroke-width="2" fill="none"/><path d="M13 21h8" stroke="#ddd" stroke-width="2"/></svg>',
  oa: '<svg viewBox="0 0 32 32"><rect x="3" y="4" width="26" height="24" rx="3" fill="#2c64b4" stroke="#12356b"/><path d="M16 8c-4 5-6 8-6 11a6 6 0 0 0 12 0c0-3-2-6-6-11z" fill="#cfe6ff"/></svg>'
});
const BIOS = ['Award Modular BIOS v6.00PG, An Energy Star Ally', 'Copyright (C) 1984-2008, Award Software, Inc.', '', 'G31M-ES2L F7', '', 'Intel(R) Pentium(R) Dual-Core CPU E5200 @ 2.50GHz', 'Memory Testing : 2097152K OK', '', 'Detecting IDE drives ...', '  Primary Master  : ST3250310AS  250GB', '  USB Mass Storage: FANGYE  2GB', '', 'Asset Tag: QY-YEBAN-03', ''];
const INTRO = async () => {
  await WK.story(['二〇〇九年六月十二日，星期五，晚上十点。', '澜州市高新区，创业大厦 B 座十一楼。', '', '我叫方野。这是我在清源公司上夜班的第三夜，也是第一次一个人。', '他们说这里做的是“网络口碑管理”。写写好评，清清广告。', '', '我弟弟方舟，十六岁，四月被爸妈送进了“启明青少年成长指导中心”戒网瘾。', '学费一个月五千八。家里借遍了。', '启明的家长委员会说：家属可以来这家公司勤工，工资直接抵学费。'], {art: art('office'), btn: '点击继续'});
  await WK.story(['这个月的学费，还差两千三。', '凑不齐，小舟就要被转去“感恩劳动班”。', '', '整层楼只有 03 号工位亮着。', '这台电脑上一个用它的人，叫周恺。上个月底离职了。', '他的东西还在 D 盘里，没人清。', '', '我把 U 盘插上，按下了电源。'], {art: art('erbing2'), btn: '按下电源'});
};
window.GAME = {
  title: '查无此帖', saveKey: 'chawu-save-v1',
  clock: {start: '2009-06-12 22:00', speed: 1.5},
  paths: CW.paths, bin: CW.bin || [], evidence: true,
  homepage: 'http://oa.qingyuan.local/',
  wallpaper: art('wall') || 'linear-gradient(#0f2540,#06101f)',
  favorites: [{n: '清源 OA', u: 'http://oa.qingyuan.local/'}, {n: '搜搜看', u: 'http://www.sosokan.com/'}, {n: '百姓茶馆', u: 'http://bbs.lanzhou-online.cn/'}, {n: '澜州吧', u: 'http://tieba.sosokan.com/lanzhou'}, {n: '澜州美食点评', u: 'http://www.lzdianping.com/'}, {n: '金座花园业主论坛', u: 'http://bbs.jinzuo-home.com/'}, {n: '澜州都市报', u: 'http://www.lzdsb.com.cn/'}, {n: '启明中心官网', u: 'http://www.qiming-edu.cn/'}, {n: '启明家校通', u: 'http://jxt.qiming-edu.cn/'}],
  history: [
    {t: '2009-05-09 23:12', u: 'http://bbs.lanzhou-online.cn/forum-1.html', title: '百姓茶馆 - 澜州在线'},
    {t: '2009-05-12 02:40', u: 'http://www.lzdsb.com.cn/news/20090509a', title: '澜州都市报'},
    {t: '2009-05-20 01:15', u: 'http://tieba.sosokan.com/p/60516', title: '从启明跑出来的人 说几句真话 - 澜州吧'},
    {t: '2009-05-21 03:02', u: 'http://www.qiming-edu.cn/grad', title: '毕业典礼 - 启明中心'},
    {t: '2009-05-24 02:33', u: 'http://blog.lzdsb.com.cn/qinchuan', title: '秦川的记事本'},
    {t: '2009-05-26 23:45', u: 'http://pan.namiyun.com/', title: '纳米云盘'},
    {t: '2009-05-27 23:39', u: 'http://gl.qiming-edu.cn/', title: '启明中心 内部管理系统'}
  ],
  procs: PROCS, startup: STARTUP,
  tray: [{id: 'guard', ic: 'guard', title: '清源员工行为守护 - 正在保护您', when: () => !CW.monOff() && !WK.procKilled('qyguard.exe'), onClick: () => WK.balloon('清源员工行为守护 v2.1', '正在保护您。<br><small>截屏间隔 180 秒 · 主管端 192.168.10.2<br>本程序受管理员策略保护。</small>', 6000)}],
  start: {
    left: [{n: 'Internet Explorer', ic: 'ie', open: 'browser', sub: '清源 OA / 上网'}, {n: '信使邮件', ic: 'mail', open: 'mail', sub: '夜班公共邮箱'}, {n: '嘟嘟2008', ic: 'im', open: 'im', sub: '聊天'}, {n: '我的笔记', ic: 'notes', open: 'notes'}, {n: '扫雷', ic: 'mine', open: 'mine'}],
    right: [{n: '我的文档', ic: 'docs', open: (CW.paths || {}).docs}, {n: '我的电脑', ic: 'pc', open: '我的电脑'}],
    programs: [{n: '清源群发器', ic: 'exe', open: 'C:\\Program Files\\清源群发器\\QunFa.exe'}, {n: '马甲管理器', ic: 'exe', open: 'C:\\Program Files\\马甲管理器\\MajiaMgr.exe'}, {n: '删帖通道客户端', ic: 'exe', open: 'C:\\Program Files\\删帖通道客户端\\TongDao.exe'}]
  },
  boot: {bios: BIOS, logo: '视窗XP', edition: '专业版', intro: INTRO, login: {users: [{id: 'yeban03', name: '夜班03', pic: 'pic2', pw: null}], auto: 'yeban03'}}
};
})();
