// 問題を作る場所。画面には触らないので、テストで正しさを確かめられる
import * as T from './theory.js'; import * as S from './styles.js';
const { pick, shuffle, deck, chordOf, pretty, pcOf, mod, semi, degName, KEYS, near } = T;
const EASY = ['C', 'F', 'G'], MID = ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb'];
const N = (t, n, d = 1, v = .75) => ({ t, n: [].concat(n), d, v });
const kn = k => pretty(k);
const cadence = (key, end = 0) => S.progEvents(key, ['I', 'IV', 'V', 'I'], 'block', 1).map(e => ({ ...e, t: e.t + end, v: .5 }));
const choice = (ask, score, choices, ans, why, o = {}) => ({ type: 'choice', ask, score, choices: choices.map(c => Array.isArray(c) ? { v: c[0], label: c[1] } : { v: c, label: String(c) }), ans, why, ...o });
const setQ = (key, c, ask, why, o = {}) => ({ type: 'set', ask, pcs: [...new Set(T.chordPcs(c))], bass: o.bass, center: near(pcOf(c.root), 64), names: T.chordNames(c).map(pretty), demo: { bpm: 60, events: [N(0, T.voiceLead([c])[0].concat(T.bassOf(c)), 2)] }, why, ...o });
const steps = (key, syms) => syms.map(s => { const c = chordOf(key, s); return { pcs: [...new Set(T.chordPcs(c))], label: T.chordLabel(c), sym: T.symLabel(s), names: T.chordNames(c).map(pretty) }; });
const names = (key, k) => T.scaleToks(k).map(t => degName(key, t));

function walk(key, len, r, { leap = 2, from = null, kind = 'major', lo = 58, hi = 79 } = {}) {
  const sc = T.scaleToks(kind).map(t => mod(pcOf(key) + semi(t))), ns = []; for (let n = lo; n <= hi; n++) if (sc.includes(mod(n))) ns.push(n);
  let i = ns.indexOf(near(pcOf(key), 63)); if (i < 0) i = 3; if (from === 'any') i += Math.floor(r() * 5);
  const o = [ns[i]]; while (o.length < len) { let j = i + (1 + Math.floor(r() * leap)) * (r() < .5 ? -1 : 1); if (j < 0 || j >= ns.length) j = i + (j < 0 ? 1 : -1); i = j; o.push(ns[i]); } return o;
}
const rhythm = (ns, r, plain) => { let t = 0; return ns.map((n, i) => { const d = plain ? 1 : i === ns.length - 1 ? 2 : pick([.5, 1, 1, 1.5], r); const e = N(t, n, d, .85); t += d; return e; }); };

// 理解度テスト：固定の問題（質問, 正解, まちがい…, 解説）
const BANK = {
  s1: [['半音とは、鍵盤でどういう動き？', 'すぐ隣の鍵盤（黒鍵もふくむ）へ動く', '白鍵を1つ動く', '黒鍵だけを1つ動く', '指1本ぶん動く', 'ミとファのように、白鍵どうしでも間に黒鍵がなければ半音です。'],
    ['完全5度をひっくり返す（下の音を1オクターブ上げる）と？', '完全4度', '完全5度', '長6度', '短3度', 'ひっくり返した2つの度数は、足すと必ず9になります（5＋4）。'],
    ['長3度をひっくり返すと？', '短6度', '長6度', '短3度', '完全4度', '3＋6＝9。長は短に、短は長に入れ替わります。'],
    ['相対音感とは？', '基準の音との距離で音をとらえる力', '音を聞くと必ず音名が浮かぶ力', '大きい音と小さい音を聞き分ける力', '速い曲を弾く力', '基準（ド）が変わっても同じように聞こえるので、大人からでも伸ばせます。'],
    ['移動ドで歌うとき、Gメジャーの「ド」は？', 'G', 'C', 'D', 'F', '移動ドは、そのキーの主音を「ド」と呼びます。'],
    ['ドから上へ数えて、いちばん「帰りたい」感じ（ドへ半音で進む）が強いのは？', 'シ（7番目）', 'ソ（5番目）', 'ミ（3番目）', 'ラ（6番目）', 'シは導音といい、半音上のドへ進みたがります。'],
    ['短3度と長3度のちがいは？', '半音1つぶん', '全音1つぶん', '半音3つぶん', '同じ広さで名前だけ違う', '短3度は半音3つ、長3度は半音4つです。']],
  s2: [['メジャースケールの並びは？（全＝全音、半＝半音）', '全全半全全全半', '全半全全半全全', '全全全半全全半', '半全全半全全全', 'ドレミファソラシドで、ミ→ファとシ→ドが半音です。'],
    ['ナチュラルマイナーの並びは？', '全半全全半全全', '全全半全全全半', '半全全全半全全', '全半全全全全半', 'ラから白鍵だけで上ると、この並びになります。'],
    ['ハーモニックマイナーは、ナチュラルマイナーのどこを変えたもの？', '7番目を半音上げる', '6番目を半音下げる', '3番目を半音上げる', '2番目を半音下げる', '主音へ半音で進む音（導音）を作るために、7番目を上げます。'],
    ['メロディックマイナー（上行）は、ナチュラルマイナーのどこを上げる？', '6番目と7番目', '3番目と7番目', '2番目と6番目', '7番目だけ', '6番目と7番目を半音上げ、なめらかに主音へ向かいます。'],
    ['メジャーペンタトニックは、メジャースケールから何番目を抜いた音階？', '4番目と7番目', '3番目と6番目', '2番目と5番目', '1番目と5番目', '半音でぶつかりやすい4番目と7番目がないので、即興で使いやすい音階です。'],
    ['五度圏で、Cから右へ1つ進むと？', 'G（シャープが1つ増える）', 'F（フラットが1つ増える）', 'D（シャープが2つ増える）', 'A（調号は同じ）', '右へ進むたびに、完全5度上のキーになりシャープが1つ増えます。']],
  s3: [['三和音の「メジャー」と「マイナー」を決める音は？', '3度の音', 'ルート', '5度の音', 'オクターブ上のルート', '3度が半音4つなら長三和音、3つなら短三和音です。'],
    ['第1転回形で、いちばん下に来る音は？', '3度の音', 'ルート', '5度の音', '7度の音', '基本形＝ルート、第1転回形＝3度、第2転回形＝5度が下です。'],
    ['七の和音の第3転回形で、いちばん下に来る音は？', '7度の音', '5度の音', '3度の音', 'ルート', '4つの音があるので、転回形も第3まであります。'],
    ['C7 と CM7 のちがいは？', '7度の音が半音ちがう', '3度の音が半音ちがう', '5度の音が半音ちがう', '名前だけちがう', 'C7 は B♭、CM7 は B をふくみます。'],
    ['C/E と書いてあったら？', 'Cコードを、ミをいちばん下にして弾く', 'CとEのどちらかを選んで弾く', 'CのあとにEを弾く', 'Eコードの上にドを足す', '分数コードの右側はベース（いちばん下の音）です。'],
    ['ディミニッシュの三和音は、どう積む？', '短3度＋短3度', '長3度＋短3度', '短3度＋長3度', '長3度＋長3度', '長3度＋長3度はオーギュメントです。'],
    ['転回形を使ういちばんの良さは？', '次のコードへ手の移動が小さくなる', '音が必ず大きくなる', 'コードの種類が変わる', 'キーが変わる', '近い音へつなぐと、なめらかに聞こえて弾くのも楽になります。']],
  s4: [['メジャーキーのダイアトニック三和音で、マイナーになるのは？', '2番目・3番目・6番目', '1番目・4番目・5番目', '2番目・5番目・7番目', '3番目・4番目・7番目', '1・4・5番目はメジャー、7番目はディミニッシュです。'],
    ['メジャーキーで、ふつうの7（ドミナント7th）が自然にできるのは何番目？', '5番目', '1番目', '4番目', '2番目', 'だから G7 が聞こえたら「キーはCかも」と予想できます。'],
    ['ダイアトニックコードとは？', 'そのキーの音階の音だけで作ったコード', '黒鍵を使わないコード', '必ずメジャーのコード', '音が2つだけのコード', '曲の大半はこの7つでできているので、耳コピの候補が一気にしぼれます。'],
    ['1番目と4番目に7度の音を重ねると、どちらも何になる？', 'メジャーセブンス（M7）', 'セブンス（7）', 'マイナーセブンス（m7）', 'ディミニッシュ', '1・4番目は M7、5番目だけが 7 です。'],
    ['7番目の七の和音は？', 'm7(♭5)', 'dim7', 'm7', '7', 'Cメジャーなら Bm7(♭5)＝シレファラです。']],
  s5: [['トニック（T）の役割は？', '落ち着く・家に帰った感じ', 'いちばん不安定', '少し外へ出かける感じ', '終わりを必ず先のばしする', 'T＝家、S＝おでかけ、D＝帰りたくなる、と覚えます。'],
    ['V7（ドミナントセブンス）が強く「帰りたい」感じになる理由は？', '4番目と7番目の音がぶつかり、1度の和音へ動きたがるから', '音が高いから', '音の数が多いから', 'マイナーコードだから', 'G7 のファとシ（増4度）が、ミとドへほどけます。'],
    ['V7 → I の終わり方は？', '全終止', '半終止', '変終止', '偽終止', 'いちばん「終わった」と感じる形です。'],
    ['IV → I の終わり方は？', '変終止（アーメン終止）', '全終止', '半終止', '偽終止', '讃美歌の「アーメン」で使われる、やわらかい終わり方です。'],
    ['V で止まって続きを待つ形は？', '半終止', '全終止', '変終止', '偽終止', 'Aメロの前半の終わりによく出ます。'],
    ['V → VIm のように、終わると思わせて外す形は？', '偽終止', '全終止', '変終止', '半終止', 'サビをもう一度くり返す前などに使われます。'],
    ['VIm は、だいたいどの役割？', 'トニックの代わり', 'ドミナントの代わり', 'サブドミナントの代わり', 'どれでもない', 'I と2つの音が同じなので、代わりに使えます。'],
    ['IIm は、だいたいどの役割？', 'サブドミナントの代わり', 'トニックの代わり', 'ドミナントの代わり', 'どれでもない', 'IV と2つの音が同じです。II-V-I は S→D→T の流れです。']],
  s6: [['カノン進行のベースの特徴は？（転回形を使った場合）', '階段のように下りていく', 'ずっと同じ音', '半音で上がり続ける', '1オクターブずつ飛ぶ', 'ドシラソファミ…と下ります。下りるベースが聞こえたらカノン系を疑います。'],
    ['丸サ進行（IVM7→III7→VIm7→I7）で、キーの外の音を連れてくるコードは？', 'III7 と I7', 'IVM7 と VIm7', 'IVM7 だけ', 'VIm7 だけ', 'III7 は VIm へ、I7 は最初の IV へ進むための、借りもののドミナントです。'],
    ['II-V-I を、ルートの動きで言うと？', '4度上（5度下）へ進み続ける', '2度ずつ上がる', '3度ずつ下がる', '同じ音を続ける', '4度上への進行は強い推進力があります。'],
    ['循環進行が、イントロや即興の土台に向くのは？', '最後の V7 が最初の I に戻りたがるから', 'コードが1つしかないから', '必ずマイナーで終わるから', 'テンポが決まっているから', '何周でも自然に回せます。'],
    ['進行を度数（I・IV・V…）で覚える良さは？', 'どのキーの曲でも同じ形だと気づける', '音が大きくなる', '指番号が決まる', '楽譜が短くなる', 'C-G-Am-F も G-D-Em-C も同じ「1564」です。']],
  s7: [['低い音域で3度などのせまい和音を弾くと？', '音がにごって聞こえる', '明るく聞こえる', '音が消える', 'テンポが上がる', '低いところは、1音・5度・オクターブのように広く空けます。'],
    ['シェルボイシングとは？', 'ルート・3度・7度だけの形', '5度を2つ重ねた形', '全部の音を右手で弾く形', 'ベースを弾かない形', 'コードの性格は3度と7度で決まるので、5度は省けます。'],
    ['歌のメロディーがある所で、右手の伴奏の置き場所は？', 'メロディーより下か、すき間', 'メロディーと同じ高さで重ね続ける', 'いつもいちばん高い音域', '低音だけに置く', '主役の音域を空けると歌が聞こえます。'],
    ['ワルツの伴奏の基本は？', '低音・和音・和音の3拍', '低音・和音の2拍', '8分音符を8つ', '4拍のばす', '3拍子の「ズン・チャッ・チャッ」です。'],
    ['メロディーにコードを付けるとき、まず見る音は？', '強い拍や長くのばす音', 'いちばん短い音', '最後の休符', '黒鍵の音だけ', '強い拍の音がコードの中に入っていると、落ち着いて聞こえます。'],
    ['バラードで静かに始めて、サビで盛り上げたい。合う工夫は？', '音の数と音域を少しずつ増やす', '最初から全部の音を強く弾く', 'サビで音を減らし続ける', 'ずっと同じ形で弾く', '引き算から始めると、サビが広く聞こえます。'],
    ['アルベルティ・バスの順番は？', '低い・高い・真ん中・高い', '低い・真ん中・高い・真ん中', '高い・低い・高い・低い', '全部いっしょ', 'ドソミソの形。モーツァルトのソナタでおなじみです。']],
  s8: [['コードを耳コピするとき、最初に取るとよい音は？', 'ベース（いちばん低い音）', '真ん中の音', 'いちばん短い音', '打楽器の音', 'ベースはルートのことが多く、候補が一気に減ります。'],
    ['キーを見つける近道は？', '曲が「終わった」と感じる音をさがす', 'いちばん高い音をさがす', '最初の音を必ずキーとみなす', 'テンポをはかる', '落ち着く音がキーの主音です。最初の音とは限りません。'],
    ['ベースがミで、コードはCに聞こえる。書き方は？', 'C/E', 'E/C', 'Em', 'CM7', 'ルート以外のコードの音がベースに来ると転回形です。C/E は第1転回形です。'],
    ['ベースがラと分かった（キーはC）。最初に試すコードは？', 'Am', 'A', 'Adim', 'A♭', 'キーの中のコードから試すのがいちばん速い方法です。'],
    ['メロディーを取るとき、先に決めるとよいのは？', '強い拍と、のばしている音', '飾りの細かい音', '休符の長さ', '音色', '骨組みの音が決まると、間の音は順番に埋まります。'],
    ['取ったコードが合っているか確かめる方法は？', '原曲と重ねて弾き、メロディーとぶつからないか聴く', '指の形が楽か見る', '音の数を数える', '目で楽譜の見た目を見る', 'ぶつかったら、メジャーとマイナー、7度の順に疑います。'],
    ['キーの中にないメジャーコードが出てきた。よくある正体は？', '次のコードへ進むための借りもののドミナント', '必ず聞きまちがい', '別の曲', '転回形', 'セカンダリードミナントといい、III7 や VI7 がよく出ます。']],
  s9: [['ジャズのスウィングで、8分音符はどう弾く？', '長い・短いの組で、はねる', '全部同じ長さ', '全部短く切る', '全部のばす', '3連符の「1つめ＋3つめ」に近い長さです。'],
    ['セカンダリードミナントとは？', 'I 以外のコードへ進むために借りた V7', '2番目に大きい音', '左手だけのコード', 'ベースのないコード', 'Am の前の E7、Dm の前の A7 などです。'],
    ['裏コード（トライトーン代理）で、G7 の代わりに使うのは？', 'D♭7', 'F7', 'B♭7', 'E♭7', 'G7 と D♭7 は、いちばん大事な2音（シとファ）が同じです。'],
    ['サブドミナントマイナーの代表は？（キーC）', 'Fm', 'Am', 'Em', 'Dm', 'IV を IVm に変えると、切ない影がつきます。'],
    ['9th（ナインス）は、ルートの何の音？', '1オクターブ上の2度', '1オクターブ上の3度', '6度', '7度の半音上', 'テンションは、響きに色を足す音です。'],
    ['同じ曲をバラードらしくする工夫は？', 'テンポを落とし、広いアルペジオで余白を作る', 'テンポを上げて全部の拍をたたく', 'コードを半分捨てる', 'いつもスタッカートで弾く', '間（ま）を作ると、メロディーが歌います。'],
    ['ポップスの8ビートらしさを作るのは？', '8分の刻みと、拍の裏に入るベース', '3拍子の揺れ', '全音符だけの伴奏', '高い音だけの伴奏', '左手が「1・2裏・3・4裏」に入ると前へ進みます。']],
  s10: [['即興で、強い拍に置くと安心な音は？', 'そのときのコードの音', 'キーの外の音', '必ずルートだけ', 'いちばん高い音', '1拍目と3拍目にコードの音を置くと、でたらめに聞こえません。'],
    ['Cコードの上で、長くのばすとぶつかりやすい音は？', 'ファ', 'ソ', 'ミ', 'レ', 'ミと半音でぶつかります。通りすぎるだけなら使えます。'],
    ['フレーズらしく聞こえる工夫は？', '短い形を作り、くり返して少し変える', '休まず弾き続ける', '毎回まったくちがう音にする', '音の数をできるだけ増やす', '休む所があると、会話のように聞こえます。'],
    ['連弾で、低い側（セコンド）の一番の役目は？', '拍とコードを安定させる', 'メロディーより目立つ', '好きなときに止まる', '同じメロディーを重ねる', '土台が止まらなければ、上の人は安心して遊べます。'],
    ['即興連弾で役割を入れ替えるとき、分かりやすい合図は？', '4小節や8小節の区切りで、目線や音型で知らせる', '急に止まる', '相手の音域に入る', '音量を最大にする', '区切りを先に決めておくと、ぶつかりません。'],
    ['まちがえた音を弾いてしまったら？', '半音か全音となりのコードの音へ進める', '止まって最初から弾き直す', 'その音をのばし続ける', 'テンポを変える', '次の音で解決すれば、経過音に聞こえます。'],
    ['相手がどのコードにいるか分からないとき、まず使うとよい音階は？', 'そのキーのメジャーペンタトニック', '半音階', '全音音階', '使わない（弾かない）', 'ぶつかりやすい4番目と7番目がないので、はずれにくい音階です。']],
};
// 理解度テスト：毎回変わる問題
const GEN = {
  s1: r => { const i = 1 + Math.floor(r() * 12); if (r() < .5) return ['半音' + i + 'つぶんの音程は？', T.INTERVALS[i], ...shuffle(T.INTERVALS.filter((x, j) => j && j !== i), r).slice(0, 3), '半音の数と名前をセットで覚えます。' + T.INTERVALS[i] + '＝半音' + i + 'つです。'];
    const k = pick(MID, r), d = pick(['3', '4', '5', '6', '7', '2'], r), q = { 2: '長2度', 3: '長3度', 4: '完全4度', 5: '完全5度', 6: '長6度', 7: '長7度' }[d]; return [`${kn(k)} の${q}上は？`, kn(degName(k, d)), ...others(degName(k, d), r), `半音${semi(d)}つ上です。`]; },
  s2: r => { const k = pick(KEYS, r), sig = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6 }, w = n => n ? (n > 0 ? '♯' : '♭') + Math.abs(n) + 'つ' : 'なし';
    if (r() < .35) return [`${kn(k)}メジャーの調号は？`, w(sig[k]), ...shuffle([...new Set([w(-sig[k] || 1), w(sig[k] + 1 || -1), w(sig[k] - 1 || -2), w(4), w(-3)])].filter(x => x !== w(sig[k])), r).slice(0, 3), '五度圏を右へ進むと♯、左へ進むと♭が1つずつ増えます。'];
    if (r() < .5) { const m = degName(k, '6'); return [`${kn(k)}メジャーと同じ調号のマイナーキーは？`, kn(m) + 'm', ...others(m, r).map(x => x + 'm'), 'メジャーの6番目の音から始めると、同じ音のマイナーキー（平行調）になります。']; }
    const d = pick(['3', '4', '6', '7'], r); return [`${kn(k)}メジャースケールの${d}番目の音は？`, kn(degName(k, d)), ...others(degName(k, d), r), names(k, 'major').map(pretty).join('・') + ' です。']; },
  s3: r => { const c = { root: pick(KEYS, r), q: pick(['', 'm', 'M7', '7', 'm7', 'dim'], r) }, ns = x => T.chordNames(x).map(pretty).join('・'); return [`${T.chordLabel(c)} の音は？`, ns(c), ...shuffle(['', 'm', 'M7', '7', 'm7', 'dim', 'aug', 'sus4', 'mM7', 'm7b5'].filter(q => q !== c.q && T.chordToks(q).length === T.chordToks(c.q).length), r).slice(0, 3).map(q => ns({ ...c, q })), 'ルートから ' + T.chordToks(c.q).map(pretty).join('・') + ' 度を積みます。']; },
  s4: r => { const k = pick(KEYS, r), i = Math.floor(r() * 7), sev = r() < .5, L = sev ? T.SEVENTHS : T.TRIADS, a = T.chordLabel(chordOf(k, L[i]));
    if (r() < .5) return [`${kn(k)}メジャーの${i + 1}番目のコード（${sev ? '七の和音' : '三和音'}）は？`, a, ...shuffle([['', 'm', 'dim', 'aug'], ['M7', 'm7', '7', 'm7b5']][+sev].map(q => T.chordLabel({ root: degName(k, String(i + 1)), q })).filter(x => x !== a), r).slice(0, 3), `${kn(k)}メジャーは ${L.map(s => T.chordLabel(chordOf(k, s))).join('・')} です。`];
    return [`キーが${kn(k)}メジャーのとき、${a} は何番目？`, i + 1 + '番目', ...shuffle([1, 2, 3, 4, 5, 6, 7].filter(x => x !== i + 1), r).slice(0, 3).map(x => x + '番目'), 'コードを番号で言えると、どのキーでも同じ曲に聞こえてきます。']; },
  s5: r => { const k = pick(MID, r), i = pick([0, 1, 3, 4, 5], r), c = T.chordLabel(chordOf(k, T.TRIADS[i])), nm = { T: 'トニック', S: 'サブドミナント', D: 'ドミナント' }; return [`${kn(k)}メジャーで、${c} の役割は？`, nm[T.FUNC[i]], ...Object.values(nm).filter(x => x !== nm[T.FUNC[i]]), `${c} は${i + 1}番目のコードです。`]; },
  s6: r => { const nm = x => S.PROGS[x][0].replace(/（\d+）/, '').replace(/^\d+(?:進行)?（(.*)）$/, '$1'), id = pick(Object.keys(S.PROGS), r), p = S.PROGS[id], k = pick(MID, r), f = s => s.map(x => T.chordLabel(chordOf(k, x))).join(' → ');
    if (r() < .5) return [`${nm(id)}を ${kn(k)}メジャーで弾くと？`, f(p[1]), ...shuffle(Object.keys(S.PROGS).filter(x => x !== id), r).slice(0, 3).map(x => f(S.PROGS[x][1])), `度数で言うと ${p[1].map(T.symLabel).join(' → ')} です。`];
    return [`${f(p[1])}（キー ${kn(k)}）は、どの進行？`, nm(id), ...shuffle(Object.keys(S.PROGS).filter(x => x !== id), r).slice(0, 3).map(nm), `度数で言うと ${p[1].map(T.symLabel).join(' → ')} です。`]; },
  s9: r => { const k = pick(MID, r), t = pick(['IIm', 'V', 'VIm', 'IIIm', 'IV'], r), c = chordOf(k, t), v = { root: degName(c.root, '5'), q: '7' }; return [`キー ${kn(k)}。${T.chordLabel(c)} へ進むセカンダリードミナントは？`, T.chordLabel(v), ...others(v.root, r).map(x => x + '7'), `行きたいコードのルートの、完全5度上の7thコードです。`]; },
};
GEN.s8 = r => { const k = pick(MID, r), i = pick([0, 1, 2, 3, 4, 5], r), c = chordOf(k, T.TRIADS[i]); return [`キーは ${kn(k)}。ベースが ${kn(c.root)}。まず試すコードは？`, T.chordLabel(c), ...['', 'm', 'dim', 'aug'].filter(q => q !== c.q).map(q => T.chordLabel({ root: c.root, q })), 'キーの中のコードから試します。']; };
GEN.s10 = r => { const k = pick(MID, r), c = chordOf(k, pick(['I', 'IV', 'V', 'VIm', 'IIm'], r)), a = pick(T.chordNames(c), r), bad = names(k, 'major').filter(x => !T.chordNames(c).includes(x)); return [`キー ${kn(k)}、コードは ${T.chordLabel(c)}。強い拍に置くと安心な音は？`, kn(a), ...shuffle(bad, r).slice(0, 3).map(pretty), `${T.chordLabel(c)} の音は ${T.chordNames(c).map(pretty).join('・')} です。`]; };
GEN.s7 = r => { const c = { root: pick(MID, r), q: pick(['M7', '7', 'm7'], r) }, n = T.chordNames(c).map(pretty), f = a => a.join('・'); return [`${T.chordLabel(c)} のシェルボイシング（ルート・3度・7度）は？`, f([n[0], n[1], n[3]]), f([n[0], n[2], n[3]]), f([n[0], n[1], n[2]]), f([n[1], n[2], n[3]]), '5度を省いて、性格を決める3度と7度を残します。']; };
function others(name, r) { const p = pcOf(name), s = new Set(), ks = name.includes('#') || (!name.slice(1) && r() < .5) ? ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] : KEYS; for (const d of shuffle([1, -1, 2, -2, 3, -3], r)) { s.add(pretty(ks[mod(p + d)])); if (s.size === 3) break; } return [...s]; }
function test(sk, r, n = 10) {
  const st = shuffle(BANK[sk], r).slice(0, 5), seen = new Set(st.map(x => x[0])), g = []; let guard = 0;
  while (g.length < n - st.length && guard++ < 200) { const q = GEN[sk](r); if (!seen.has(q[0]) && new Set(q.slice(1, -1)).size === q.length - 2) { seen.add(q[0]); g.push(q); } }
  return shuffle([...st, ...g], r).map(q => choice(q[0], null, shuffle(q.slice(1, -1), r), q[1], q[q.length - 1]));
}
const IV_HINT = { 1: 'となりの音。ぶつかって緊張します', 2: 'ドレミの「ドレ」', 3: '暗い響きの3度', 4: '明るい響きの3度', 5: 'アメイジング・グレイスの出だし（ソ→ド）', 6: 'いちばん不安定', 7: 'まっすぐで安定。「きらきら星」のド→ソ', 8: '切なく広い', 9: '明るく広い', 10: '7thコードの外側の2音', 11: 'オクターブに半音足りない', 12: '同じ名前の音' };
const Q = [['', 'メジャー'], ['m', 'マイナー'], ['dim', 'ディミニッシュ'], ['aug', 'オーギュメント'], ['sus4', 'サスフォー（3度が4度に変わる）'], ['M7', 'メジャーセブンス（M7）'], ['7', 'セブンス（7）'], ['m7', 'マイナーセブンス（m7）'], ['m7b5', 'ハーフディミニッシュ（m7♭5）']];
const qs = a => Q.filter(x => a.includes(x[0]));
const scoreOf = (events, bpm = 80) => ({ events, bpm });
const scaleEv = (key, kind) => { const b = near(pcOf(key), 62), t = T.scaleToks(kind).map(x => b + semi(x)); return [...t, b + 12].map((n, i) => N(i * .5, n, .55)); };
const scaleQ = (key, kind) => { const nm = names(key, kind), b = near(pcOf(key), 62), tg = [...T.scaleToks(kind).map(x => b + semi(x)), b + 12]; return { type: 'seq', ask: `${kn(key)} ${T.SCALES[kind][0]}を、下から上へ8つの音で弾く`, target: tg, center: b + 6, names: [...nm, nm[0]].map(pretty), why: nm.map(pretty).join('・'), demo: scoreOf(scaleEv(key, kind)) }; };

// 練習の一覧。n＝問題数、pass＝ステージごとの合格数、lv＝ステージの内容
export const DRILLS = {
  's1.interval': { kind: 'ear', name: '音程の聞き分け', n: [10, 10, 12], pass: [8, 8, 11], lv: ['3度・5度・オクターブ（上へ）', '7種類（上へ・下へ）', '12種類すべて（上・下・同時）'], make: (l, r, n) => deck([[3, 4, 7, 12], [2, 3, 4, 5, 7, 9, 12], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]][l], n, r).map(i => { const a = 54 + Math.floor(r() * 12), m = l === 2 ? pick(['up', 'dn', 'both'], r) : l ? pick(['up', 'dn'], r) : 'up', x = m === 'dn' ? [a + i, a] : [a, a + i]; return choice(m === 'both' ? '同時に鳴る2つの音の音程は？' : m === 'up' ? '上がる2つの音の音程は？' : '下がる2つの音の音程は？', scoreOf(m === 'both' ? [N(0, x, 3)] : [N(0, x[0], 1.2), N(1.2, x[1], 2)]), [[3, 4, 7, 12], [2, 3, 4, 5, 7, 9, 12], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]][l].map(k => [k, T.INTERVALS[k]]), i, `${T.INTERVALS[i]}（半音${i}つ）。${IV_HINT[i]}。`, { reveal: x }); }) },
  's1.degree': { kind: 'ear', name: 'ドレミで聞き取る', n: [10, 10, 12], pass: [8, 8, 11], lv: ['ドレミファソ（Cメジャー）', 'ドレミファソラシ（いろいろなキー）', '半音もふくむ12音（12キー）'], make: (l, r, n) => { const set = [[0, 2, 4, 5, 7], [0, 2, 4, 5, 7, 9, 11], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]][l], ks = l ? deck(l === 1 ? MID : KEYS, n, r) : Array(n).fill('C'); return deck(set, n, r).map((d, i) => { const m = near(pcOf(ks[i]), 62) + d; return choice('キーを決める和音のあとに鳴る音は、ドレミのどれ？', scoreOf([...cadence(ks[i]), N(5, m, 3, .85)], 110), set.map(x => [x, T.SOLFA[x]]), d, `キーは ${kn(ks[i])}。主音を「ド」と呼ぶと「${T.SOLFA[d]}」です。`, { reveal: [m] }); }); } },
  's1.copy': { kind: 'hand', name: '短いメロディーをまねる', n: [6, 6, 8], pass: [5, 5, 7], lv: ['3音・となりへ動く（ドから）', '4音・3度の跳びあり', '5音・いろいろなキー'], make: (l, r, n) => Array.from({ length: n }, () => copyQ(l ? l === 1 ? pick(EASY, r) : pick(KEYS, r) : 'C', 3 + l, r, l ? 2 : 1, true, true)) },
  's2.ear': { kind: 'ear', name: '音階の聞き分け', n: [8, 10, 12], pass: [7, 8, 10], lv: ['メジャーかマイナーか', '＋ハーモニックマイナー・ペンタトニック', '7種類（ドリアン・ミクソリディアンなど）'], make: (l, r, n) => { const s = [['major', 'minor'], ['major', 'minor', 'harm', 'penta'], ['major', 'minor', 'harm', 'mel', 'dorian', 'mixo', 'mpenta']][l]; return deck(s, n, r).map(k => { const key = pick(KEYS, r); return choice('いま鳴った音階は？', scoreOf(scaleEv(key, k)), s.map(x => [x, T.SCALES[x][0]]), k, `${kn(key)} の${T.SCALES[k][0]}。度数は ${pretty(T.scaleToks(k).join('・'))} です。`); }); } },
  's2.major': { kind: 'hand', name: 'メジャースケールを弾く', n: [4, 8, 12], pass: [4, 7, 11], lv: ['C・G・F・D', '♯♭が4つまでの8キー', '12キーすべて'], make: (l, r, n) => deck([['C', 'G', 'F', 'D'], ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb', 'E'], KEYS][l], n, r).map(k => scaleQ(k, 'major')) },
  's2.minor': { kind: 'hand', name: 'マイナースケールを弾く', n: [4, 8, 12], pass: [4, 7, 11], lv: ['ナチュラル（A・E・D・B）', 'ハーモニック（8キー）', '3種類をまぜて12キー'], make: (l, r, n) => deck([['A', 'E', 'D', 'B'], ['A', 'E', 'D', 'B', 'G', 'C', 'F', 'F#'], T.MINKEYS][l], n, r).map(k => scaleQ(k, l === 0 ? 'minor' : l === 1 ? 'harm' : pick(['minor', 'harm', 'mel'], r))) },
  's3.ear': { kind: 'ear', name: 'コードの響き当て', n: [10, 10, 12], pass: [8, 8, 10], lv: ['メジャー・マイナー', '三和音5種類', '七の和音もふくむ9種類'], make: (l, r, n) => { const s = [['', 'm'], ['', 'm', 'dim', 'aug', 'sus4'], Q.map(x => x[0])][l]; return deck(s, n, r).map(q => { const c = { root: pick(KEYS, r), q }, b = near(pcOf(c.root), 59), ns = T.chordToks(q).map(t => b + semi(t)); return choice('このコードの種類は？', scoreOf([N(0, ns, 2.4), ...ns.map((x, i) => N(3 + i * .5, x, 1))]), qs(s), q, `${T.chordLabel(c)}（${T.chordNames(c).map(pretty).join('・')}）です。`, { reveal: ns }); }); } },
  's3.build': { kind: 'hand', name: 'コードを押さえる', n: [8, 10, 12], pass: [7, 9, 11], lv: ['よく使う三和音', '三和音5種類を12のルートで', '七の和音を12のルートで'], make: (l, r, n) => { const roots = deck(l ? KEYS : ['C', 'D', 'E', 'F', 'G', 'A'], n, r); return roots.map(root => { const c = { root, q: pick([['', 'm'], ['', 'm', 'dim', 'aug', 'sus4'], ['M7', '7', 'm7', 'm7b5']][l], r) }; return setQ(root, c, `${T.chordLabel(c)} を押さえる（順番は自由）`, `${T.chordNames(c).map(pretty).join('・')}`); }); } },
  's3.inv': { kind: 'hand', name: '転回形を押さえる', n: [8, 10, 12], pass: [7, 9, 11], lv: ['第1転回形（よく使う三和音）', '第1・第2転回形（12のルート）', '七の和音の転回形'], make: (l, r, n) => deck(l ? KEYS : ['C', 'D', 'E', 'F', 'G', 'A'], n, r).map(root => { const c = { root, q: pick(l < 2 ? ['', 'm'] : ['M7', '7', 'm7'], r) }, i = l ? 1 + Math.floor(r() * (l + 1)) : 1, nm = T.chordNames(c); return setQ(root, c, `${T.chordLabel(c)} の第${i}転回形（いちばん下は${['', '3度', '5度', '7度'][i]}）`, `下から ${[...nm.slice(i), ...nm.slice(0, i)].map(pretty).join('・')} です。`, { bass: pcOf(nm[i]), center: near(pcOf(nm[i]), 60) + 5, demo: scoreOf([N(0, invert(c, i), 2)], 60) }); }) },
  's4.ear': { kind: 'ear', name: '何番目のコードか当てる', n: [10, 10, 12], pass: [8, 8, 10], lv: ['I・IV・V', '＋IIm・IIIm・VIm', '七の和音で7つすべて'], make: (l, r, n) => { const s = [['I', 'IV', 'V'], T.TRIADS.slice(0, 6), T.SEVENTHS][l]; return deck(s, n, r).map(x => { const k = l ? pick(KEYS, r) : pick(EASY, r); return choice('キーを決める和音のあとに鳴るコードは？', scoreOf([...cadence(k), ...S.progEvents(k, [x], 'block', 3).map(e => ({ ...e, t: e.t + 5 }))], 100), s.map(y => [y, T.symLabel(y)]), x, `キー ${kn(k)} の ${T.symLabel(x)}＝${T.chordLabel(chordOf(k, x))} です。`); }); } },
  's4.play': { kind: 'hand', name: '番号からコードを弾く', n: [8, 12, 12], pass: [7, 11, 11], lv: ['C・G・F の三和音', '12キーの三和音', '12キーの七の和音'], make: (l, r, n) => deck(l ? KEYS : EASY, n, r).map(k => { const s = pick(l < 2 ? T.TRIADS : T.SEVENTHS, r), c = chordOf(k, s), i = (l < 2 ? T.TRIADS : T.SEVENTHS).indexOf(s) + 1; return setQ(k, c, `キー ${kn(k)}メジャーの ${i}番目（${l < 2 ? '三和音' : '七の和音'}）を弾く`, `${T.symLabel(s)}＝${T.chordLabel(c)}（${T.chordNames(c).map(pretty).join('・')}）`); }) },
  's5.ear': { kind: 'ear', name: '終わり方の聞き分け', n: [8, 9, 12], pass: [7, 8, 11], lv: ['全終止・半終止', '＋変終止', '＋偽終止'], make: (l, r, n) => { const C = { full: ['全終止（V7→I）', ['I', 'IIm', 'V7', 'I']], half: ['半終止（V で止まる）', ['I', 'VIm', 'IIm', 'V']], pl: ['変終止（IV→I）', ['I', 'VIm', 'IV', 'I']], dec: ['偽終止（V→VIm）', ['I', 'IV', 'V7', 'VIm']] }, s = ['full', 'half', 'pl', 'dec'].slice(0, l + 2); return deck(s, n, r).map(x => { const k = pick(KEYS, r); return choice('この終わり方は？', scoreOf(S.progEvents(k, C[x][1], 'block', 2), 84), s.map(y => [y, C[y][0]]), x, `${C[x][1].map(T.symLabel).join(' → ')}（キー ${kn(k)}）です。`); }); } },
  's5.play': { kind: 'hand', name: 'カデンツを弾く', n: [3, 6, 8], pass: [3, 5, 7], lv: ['I-IV-V-I（C・F・G）', 'I-IV-V7-I を手の移動を小さく', 'IIm7-V7-IM7 を手の移動を小さく（12キーから8つ）'], make: (l, r, n) => deck([EASY, MID, KEYS][l], n, r).map(k => progQ(k, [['I', 'IV', 'V', 'I'], ['I', 'IV', 'V7', 'I'], ['IIm7', 'V7', 'IM7']][l], l > 0)) },
  's6.ear': { kind: 'ear', name: '進行の聴き比べ・進行当て', n: [6, 8, 10], pass: [5, 7, 9], lv: ['AとBを聴き比べる', '5つの進行から当てる', '8つの進行・いろいろな伴奏で当てる'], make: (l, r, n) => { const ids = Object.keys(S.PROGS), sc = (id, k, st) => scoreOf(S.progEvents(k, S.PROGS[id][1], st), 104); const pool = l < 2 ? ['oudou', 'canon', 'junkan', 'komuro', 'blues3'] : ids; return deck(pool, n, r).map(id => { const k = l ? pick(KEYS, r) : 'C', p = S.PROGS[id], why = `${p[0]}：${p[1].map(T.symLabel).join(' → ')}。${p[2]}。`; if (!l) { const o = pick(pool.filter(x => x !== id), r), a = r() < .5; return choice(`${p[0]}は、AとBのどっち？`, null, [['A', 'A'], ['B', 'B']], a ? 'A' : 'B', why, { scores: (a ? [id, o] : [o, id]).map((x, i) => ({ label: 'AB'[i], ...sc(x, k, 'pulse') })) }); } return choice('この進行は？', sc(id, k, l === 1 ? 'pulse' : pick(['pulse', 'arp', 'rootchord', 'ballad'], r)), pool.map(x => [x, S.PROGS[x][0]]), id, why); }); } },
  's6.play': { kind: 'hand', name: '定番進行を弾く', n: [4, 6, 8], pass: [4, 5, 7], lv: ['Cメジャーで4つの進行', '5つのキーで', '12キーから8つ'], make: (l, r, n) => { const ids = deck(['oudou', 'komuro', 'pop4', 'junkan', 'marusa', 'iivi'].slice(0, l ? 6 : 4), n, r); return deck([['C'], ['C', 'G', 'F', 'D', 'Bb'], KEYS][l], n, r).map((k, i) => { const p = S.PROGS[ids[i]], s = p[1].filter((x, j) => !j || x !== p[1][j - 1]); return { ...progQ(k, s, false), ask: `${p[0]}を ${kn(k)}メジャーで弾く` }; }); } },
  's7.ear': { kind: 'ear', name: '伴奏の型を聞き分ける', n: [6, 8, 10], pass: [5, 7, 9], lv: ['3つの型', '5つの型', '6つの型・いろいろな進行'], make: (l, r, n) => styleQ(['block', 'arp', 'waltz', 'rootchord', 'pulse', 'alberti'].slice(0, [3, 5, 6][l]), l, r, n, 'この伴奏の型は？') },
  's7.harm': { kind: 'hand', name: 'メロディーにコードを付ける', n: [3, 4, 5], pass: [3, 3, 4], lv: ['I・IV・V から選ぶ（C）', '6つのコードから（C・F・G）', '6つのコードから（いろいろなキー）'], make: (l, r, n) => Array.from({ length: n }, () => harmQ(l, r)) },
  's7.pattern': { kind: 'hand', name: '左手の伴奏を拍に合わせて弾く', n: [1, 1, 1], pass: [80, 80, 85], pct: true, lv: ['ルートと5度（2分音符・テンポ66）', '1-5-8-5（4分音符・テンポ76）', '1-5-8-10-8-5-8-5（8分音符・テンポ72・いろいろなキー）'], make: (l, r) => { const k = l === 2 ? pick(MID, r) : 'C', p = pick(l ? ['pop4', 'komuro'] : ['blues3', 'pop4'], r), cs = S.progChords(k, S.PROGS[p][1]), ev = []; cs.forEach((c, i) => { const b = T.bassOf(c), pc = T.chordPcs(c), f = near(pc[2], b + 7), t = near(pc[1], b + 16), a = [[b, f], [b, f, b + 12, f], [b, f, b + 12, t, b + 12, f, b + 12, f]][l]; const nm = T.chordNames(c); a.forEach((x, j) => ev.push({ ...N(i * 4 + j * 4 / a.length, x, 4 / a.length), nm: pretty(nm[pc.indexOf(mod(x))]) })); }); return [{ type: 'pattern', ask: `${S.PROGS[p][0]}（キー ${kn(k)}）`, chords: cs.map(T.chordLabel), events: ev, bpm: [66, 76, 72][l], center: 52 }]; } },
  's8.melody': { kind: 'ear', name: 'メロディーの耳コピ', n: [5, 5, 5], pass: [4, 4, 4], lv: ['4音・Cメジャー', '6音・跳びあり・最初の音は教える', '8音・リズム付き・最初の音も自分で'], make: (l, r, n) => Array.from({ length: n }, () => copyQ(l ? pick(l === 1 ? MID : KEYS, r) : 'C', 4 + l * 2, r, 1 + l, l < 2, l < 2)) },
  's8.bass': { kind: 'ear', name: 'ベースの耳コピ', n: [4, 5, 6], pass: [3, 4, 5], lv: ['I・IV・V のベース（C）', '6つのコードのベース（いろいろなキー）', '転回形（分数コード）もふくむ'], make: (l, r, n) => Array.from({ length: n }, () => { const k = l ? pick(l === 1 ? MID : KEYS, r) : 'C', s = ['I', ...rnd4([['I', 'IV', 'V'], ['IIm', 'IIIm', 'IV', 'V', 'VIm'], ['I/3', 'V/3', 'IV', 'V', 'VIm', 'IIm', 'IV/3']][l], 3, r)], cs = S.progChords(k, s), b = cs.map(T.bassOf); return { type: 'seq', free: true, anyOct: true, ask: `キー ${kn(k)}。4つのコードの、いちばん低い音だけを順番に弾く`, score: scoreOf(S.accomp(cs, 'pulse', 2).map(e => e.n.length === 1 ? { ...e, v: 1 } : { ...e, v: .35 }), 76), target: b, center: 54, given: b[0], names: cs.map(c => pretty(c.on || c.root)), why: cs.map(T.chordLabel).join(' → ') }; }) },
  's8.chords': { kind: 'ear', name: 'コード進行の耳コピ', n: [4, 5, 6], pass: [3, 4, 5], lv: ['I・IV・V の4つ並び', '6つのコードの4つ並び', '借りもののコード（III7・IVm）もふくむ'], make: (l, r, n) => Array.from({ length: n }, () => { const k = l ? pick(KEYS, r) : 'C', opt = [['I', 'IV', 'V'], T.TRIADS.slice(0, 6), [...T.TRIADS.slice(0, 6), 'III7', 'IVm']][l]; const s = [pick(['I', opt[opt.length > 3 ? 5 : 0]], r), ...rnd4(opt, 3, r)]; return { type: 'slots', ask: `最初の4つはキー（${kn(k)}）を決める和音。そのあとの4つのコードは？`, score: scoreOf([...cadence(k), ...S.progEvents(k, s, 'pulse', 2).map(e => ({ ...e, t: e.t + 5 }))], 84), slots: 4, options: opt.map(x => [x, T.symLabel(x), T.chordLabel(chordOf(k, x))]), accept: s.map(x => [x]), previewKey: k, why: s.map(x => `${T.symLabel(x)}（${T.chordLabel(chordOf(k, x))}）`).join(' → ') }; }) },
  's9.style': { kind: 'ear', name: 'ジャンルの弾き方を聞き分ける', n: [6, 8, 10], pass: [5, 7, 9], lv: ['ポップス・バラード・ジャズ', '＋ボサノバ・ワルツ', '＋ストライド'], make: (l, r, n) => styleQ(['pops', 'ballad', 'swing', 'bossa', 'waltz', 'stride'].slice(0, [3, 5, 6][l]), l, r, n, 'どのジャンルの弾き方？') },
  's9.reharm': { kind: 'ear', name: 'アレンジの種類を聞き分ける', n: [6, 8, 10], pass: [5, 7, 8], lv: ['2種類', '3種類', '4種類'], make: (l, r, n) => { const H = { sec: ['セカンダリードミナント（VIm7→VI7）', ['IM7', 'VI7', 'IIm7', 'V7', 'IM7'], 'IIm へ強く引っぱる借りものの7thです'], sdm: ['サブドミナントマイナー（IIm7→IVm6）', ['IM7', 'VIm7', 'IVm6', 'V7', 'IM7'], '3つめに切ない影がつきます'], tri: ['裏コード（V7→♭II7）', ['IM7', 'VIm7', 'IIm7', 'bII7', 'IM7'], 'ベースが半音ずつ下りて着地します'], dim: ['パッシングディミニッシュ（♯Idim7）', ['IM7', '#Idim7', 'IIm7', 'V7', 'IM7'], 'ベースが半音ずつ上がります'] }, s = ['sec', 'tri', 'sdm', 'dim'].slice(0, l + 2), base = ['IM7', 'VIm7', 'IIm7', 'V7', 'IM7']; return deck(s, n, r).map(x => { const k = l ? pick(KEYS, r) : 'C'; return choice('もと（A）を B に変えました。使った工夫は？', null, s.map(y => [y, H[y][0]]), x, `${H[x][1].map(y => T.chordLabel(chordOf(k, y))).join(' → ')}。${H[x][2]}。`, { scores: [base, H[x][1]].map((p, i) => ({ label: ['A（もと）', 'B（アレンジ）'][i], ...scoreOf(S.progEvents(k, p, 'block', 2), 88) })) }); }); } },
  's9.tension': { kind: 'hand', name: '色のあるコードを押さえる', n: [6, 8, 12], pass: [5, 7, 11], lv: ['add9・6（度数のヒントあり）', 'M9・m9・9', '13・7(♭9)・6/9 も、12のルートで'], make: (l, r, n) => deck(l ? l === 1 ? MID : KEYS : ['C', 'D', 'F', 'G', 'A'], n, r).map(root => { const q = pick([['add9', '6'], ['M9', 'm9', '9'], ['M9', 'm9', '9', '13', '7b9', '6/9']][l], r), c = { root, q }; return setQ(root, c, `${T.chordLabel(c)} を押さえる${l === 0 || q === '13' ? `（${pretty(T.chordToks(q).join('・'))}度）` : ''}`, `${T.chordNames(c).map(pretty).join('・')}（${pretty(T.chordToks(q).join('・'))}度）${l ? '。5度は省いても正解です。' + (q === '13' ? '9度を足しても正解です。' : '') : ''}`, l ? { opt: q === '13' ? [7, 2].map(x => mod(pcOf(root) + x)) : [mod(pcOf(root) + 7)] } : {}); }) },
  's10.call': { kind: 'hand', name: 'まねして返す（コール＆レスポンス）', n: [5, 6, 6], pass: [4, 5, 5], lv: ['4音・2回まで聴ける', '5音・2回まで聴ける', '6音・1回だけ聴ける'], make: (l, r, n) => Array.from({ length: n }, () => { const k = pick([EASY, MID, KEYS][l], r), w = walk(k, 4 + l, r, { kind: 'penta', leap: 1 + (l > 0), from: 'any', lo: 57 }); return { type: 'seq', free: true, maxPlays: l === 2 ? 1 : 2, ask: `${kn(k)}のペンタトニックのフレーズを、すぐにまねする`, score: scoreOf(rhythm(w, r), 92), target: w, given: w[0], center: 66, names: w.map(x => pretty(nameIn(k, x))), why: w.map(x => pretty(nameIn(k, x))).join('・') }; }) },
  's10.improv': { kind: 'hand', name: '伴奏の上で8小節の即興', n: [1, 1, 1], pass: [80, 80, 100], pct: true, lv: ['Cメジャー・ゆっくり', '王道進行・いろいろなキー', 'II-V-I・スウィング'], make: (l, r) => { const k = l ? pick(l === 1 ? MID : KEYS, r) : 'C', p = ['pop4', 'oudou', 'iivi'][l], st = ['ballad', 'pops', 'swing'][l], cs = [...S.progChords(k, S.PROGS[p][1]), ...S.progChords(k, S.PROGS[p][1])]; return [{ type: 'improv', ask: `${S.PROGS[p][0]}（キー ${kn(k)}）の上で、右手で自由にメロディーを弾く`, chords: cs, backing: S.accomp(cs, st), bpm: [66, 84, 100][l], scale: names(k, 'major').map(pcOf), hint: names(k, 'penta').map(pretty).join('・'), center: 70 }]; } },
};
for (const s of Object.keys(BANK)) DRILLS[s + '.test'] = { kind: 'test', name: '理解度テスト', n: [10], pass: [9], lv: ['10問・ヒントなし'], make: (l, r, n) => test(s, r, n) };

function nameIn(key, m) { for (const t of ['1', '2', '3', '4', '5', '6', '7', 'b7', 'b3', 'b6', '#4', 'b2']) if (mod(pcOf(key) + semi(t)) === mod(m)) return degName(key, t); }
function invert(c, i) { const p = T.chordPcs(c), o = [...p.slice(i), ...p.slice(0, i)]; const v = [near(o[0], 60)]; for (const x of o.slice(1)) v.push(v[v.length - 1] + 1 + mod(x - v[v.length - 1] - 1)); return v; }
function copyQ(k, len, r, leap, given, plain) { const w = walk(k, len, r, { leap }), ev = rhythm(w, r, plain); return { type: 'seq', free: true, ask: given ? `聞こえた${len}つの音を弾く（最初の音は光っています）` : `キーを決める和音のあとの${len}つの音を弾く`, score: scoreOf(given ? ev : [...cadence(k), ...ev.map(e => ({ ...e, t: e.t + 5 }))], given ? 84 : 92), target: w, given: given ? w[0] : null, center: 66, names: w.map(x => pretty(nameIn(k, x))), why: `キー ${kn(k)}：${w.map(x => pretty(nameIn(k, x))).join('・')}` }; }
function rnd4(o, n, r) { const a = []; while (a.length < n) { const x = pick(o, r); if (x !== a[a.length - 1]) a.push(x); } return a; }
function progQ(k, syms, lead) { const cs = S.progChords(k, syms); return { type: 'prog', ask: `キー ${kn(k)}：${syms.map(T.symLabel).join(' → ')}`, steps: steps(k, syms), lead, center: 64, demo: scoreOf(T.voiceLead(cs).map((v, i) => N(i * 2, [...v, T.bassOf(cs[i])], 2)), 84), why: cs.map(T.chordLabel).join(' → ') }; }
function styleQ(s, l, r, n, ask) { return deck(s, n, r).map(x => { const k = l ? pick(KEYS, r) : 'C', p = l === 2 ? pick(['oudou', 'pop4', 'junkan', 'komuro'], r) : 'pop4'; return choice(ask, scoreOf(S.progEvents(k, S.PROGS[p][1], x), x === 'ballad' ? 72 : x === 'swing' ? 120 : 100), s.map(y => [y, S.STYLES[y][0]]), x, `${S.STYLES[x][0]}です。進行は${S.PROGS[p][0]}（キー ${kn(k)}）。`); }); }
function harmQ(l, r) {
  const k = [['C'], EASY, KEYS][l], key = pick(k, r), P = l ? [['I', 'VIm', 'IV', 'V'], ['I', 'IIIm', 'IV', 'I'], ['VIm', 'IV', 'V', 'I'], ['I', 'VIm', 'IIm', 'V'], ['IV', 'V', 'IIIm', 'VIm']] : [['I', 'IV', 'V', 'I'], ['I', 'V', 'IV', 'I'], ['I', 'IV', 'I', 'V']];
  const syms = pick(P, r), cs = S.progChords(key, syms), mel = S.melodyOver(cs, key, r), opt = l ? T.TRIADS.slice(0, 6) : ['I', 'IV', 'V'];
  // 強い拍（1拍目・3拍目）の音が両方コードの中にあれば、どのコードでも正解にする
  const accept = syms.map((_, i) => opt.filter(o => { const p = T.chordPcs(chordOf(key, o)); return mel.filter(e => e.t === i * 4 || e.t === i * 4 + 2).every(e => p.includes(mod(e.n[0]))); }));
  return { type: 'slots', harm: true, ask: `4小節のメロディーに、1小節ずつコードを付ける（キー ${kn(key)}）`, score: scoreOf(mel, 88), melody: mel, slots: 4, bars: syms.map((_, i) => mel.filter(e => Math.floor(e.t / 4) === i).map(e => ({ n: pretty(nameIn(key, e.n[0])), strong: e.t % 2 === 0 }))), options: opt.map(x => [x, T.symLabel(x), T.chordLabel(chordOf(key, x))]), accept, previewKey: key, why: '例：' + syms.map(x => T.chordLabel(chordOf(key, x))).join(' → ') + '。強い拍（1拍目と3拍目）の音がコードに入っていれば正解です。' };
}
export const makeDrill = (id, lv, seed) => { const d = DRILLS[id], l = Math.min(lv, d.n.length) - 1; return d.make(l, T.rngOf(seed), d.n[l]); };
export function preview(q, vals) { const cs = vals.map(v => chordOf(q.previewKey, v)); return q.harm ? { bpm: 88, events: [...q.melody, ...S.accomp(cs, 'block', 4).map(e => ({ ...e, v: .4, n: e.n.filter(n => n < 60).length ? e.n.filter(n => n < 60) : e.n }))].sort((a, b) => a.t - b.t) } : { bpm: 84, events: S.progEvents(q.previewKey, vals, 'pulse', 2) }; }

// ---- 答え合わせ ----
export function judge(q, a) {
  if (q.type === 'choice') return a === q.ans;
  if (q.type === 'set') { const p = [...new Set(a.map(n => mod(n)))]; if (q.opt) return q.pcs.filter(x => !q.opt.includes(x)).every(x => p.includes(x)) && p.every(x => q.pcs.includes(x) || q.opt.includes(x)); return p.length === q.pcs.length && q.pcs.every(x => p.includes(x)) && (q.bass == null || mod(Math.min(...a)) === q.bass); }
  if (q.type === 'seq') return a.length === q.target.length && a.every((n, i) => mod(n) === mod(q.target[i])) && (q.anyOct || shape(a, q.target));
  if (q.type === 'slots') return a.length === q.slots && a.every((v, i) => q.accept[i].includes(v));
}
// オクターブ全体のずれは許すが、上がる・下がるの形は合っていること
const shape = (a, t) => a.every((n, i) => !i || n - a[i - 1] === t[i] - t[i - 1]);
export function judgeStep(q, i, notes, prev) {
  if (!judge({ type: 'set', pcs: q.steps[i].pcs }, notes)) return 'wrong';
  if (q.lead && prev) { const far = notes.filter(n => Math.min(...prev.map(p => Math.abs(p - n))) > 4); if (far.length) return 'far'; }
  return 'ok';
}
// 拍に合わせる課題：予定の音ごとに、近い時刻に同じ音が弾かれたかを見る
// MIDIで弾いた時は音の高さも見る（全体のオクターブ移動だけ許す）。画面の鍵盤は音の名前だけを見る
export function judgePattern(ev, bpm, hits) {
  if (hits.some(h => h.src === 'midi')) return [-24, -12, 0, 12, 24].map(s => score1(ev, bpm, hits, (h, e) => h.n === e.n[0] + s)).sort((a, b) => b.pct - a.pct)[0];
  return score1(ev, bpm, hits, (h, e) => mod(h.n) === mod(e.n[0]));
}
function score1(ev, bpm, hits, same) {
  const spb = 60 / bpm, tol = Math.min(.2, spb * .42), used = new Set(); let ok = 0; const marks = ev.map(e => { let b = -1, bd = tol; hits.forEach((h, i) => { const d = Math.abs(h.t - e.t * spb); if (!used.has(i) && d <= bd && same(h, e)) { b = i; bd = d; } }); if (b < 0) return 0; used.add(b); ok++; return 1; });
  return { pct: Math.round(100 * ok / (ev.length + (hits.length - used.size) * .5)), marks, extra: hits.length - used.size };
}
export function judgeImprov(q, hits) {
  const spb = 60 / q.bpm, H = hits.filter(h => h.t > -.15 && h.t < q.chords.length * 4 * spb).sort((a, b) => a.t - b.t), n = H.length || 1;
  const strong = H.filter(h => { const b = h.t / spb, k = Math.round(b / 2) * 2; return Math.abs(b - k) < .3; });
  const inChord = strong.filter(h => T.chordPcs(q.chords[Math.min(q.chords.length - 1, Math.max(0, Math.floor((Math.round(h.t / spb / 2) * 2) / 4)))]).includes(mod(h.n)));
  let gaps = 0; for (let i = 1; i < H.length; i++) { const end = Math.max(...H.slice(0, i).map(h => h.t + (h.d || .2))); if (H[i].t - end >= spb * .9) gaps++; }
  const bars = new Set(H.map(h => Math.min(q.chords.length - 1, Math.max(0, Math.floor(h.t / spb / 4 + .02))))).size;
  const items = [['16音以上弾いた', H.length >= 16, H.length + '音'], ['キーの中の音が85%以上', H.length && H.filter(h => q.scale.includes(mod(h.n))).length / n >= .85, Math.round(100 * H.filter(h => q.scale.includes(mod(h.n))).length / n) + '%'],
    ['1・3拍目で4音以上弾き、60%以上がコードの音', strong.length >= 4 && inChord.length / strong.length >= .6, strong.length ? `${inChord.length} / ${strong.length}音` : '1・3拍目の音なし'], ['1拍ほどの休みを2回以上作った', gaps >= 2, gaps + '回'], ['8小節のうち6小節以上で弾いた', bars >= 6, bars + '小節']];
  return { pct: items.filter(x => x[1]).length * 20, items };
}
