// All words shown to players live here.
export default {
  title: '地下鵝場',
  loading: p => `開燈中 ${p}%`, enter: '坐下來玩', noWebgl: '這台裝置開不了 3D 畫面，請換一個瀏覽器試試。',
  placeBets: '請下注', noMoreBets: '停止下注', spinning: '停止下注', ranking: '今晚排行', recent: '最近開出', owes: '欠', you: '你',
  color: { red: '紅', black: '黑', green: '零' },
  call: (n, c) => n === 0 ? '零' : `${n}　${c === 'red' ? '紅' : '黑'}　${n % 2 ? '單' : '雙'}`,
  lines: { open: ['請下注', '來，請下注'], hurry: '最後五秒', close: '停止下注', nobody: '沒人中，謝謝大家' },
  spot: id => id[0] === 'n' ? id.slice(1) : ({ dozen1: '第一打', dozen2: '第二打', dozen3: '第三打', col1: '第一排', col2: '第二排', col3: '第三排', red: '紅', black: '黑', odd: '單', even: '雙', low: '1–18', high: '19–36' })[id],
  odds: p => `贏了賠 ${p} 倍`,
  phone: { chips: '籌碼', bet: '已下', drag: '把籌碼拖到桌上，或往上推', undo: '收回', again: '重押', ready: '好了', waiting: '等大家下好', look: '看大螢幕', won: n => `贏 ${n}`, lost: n => `輸 ${n}`, even: '不輸不贏', none: '這把沒下注', limit: n => `這格最多 ${n}`, broke: '籌碼不夠', loan: n => `老闆借你 ${n}，記在欠條上`, seconds: s => `${s} 秒`, debt: n => `欠老闆 ${n}` },
  sound: { on: '聲音開', off: '聲音關' }, phoneTab: '手機', note: '籌碼只是分數，不能買、不能換錢。',
};
