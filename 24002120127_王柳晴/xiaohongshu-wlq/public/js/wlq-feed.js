/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-feed.js  瀑布流页逻辑（首页/发现/关注/同城共用）
 * 说明：JS效果：tab选项卡、搜索过滤、滚动监听(无限加载)、本地存储(点赞)、
 *       本地存储(搜索历史)
 */

/* 页面参数由各 html 通过 window.WLQ_FEED 配置注入 */
const wlq_feed = {
  tab: window.WLQ_FEED?.tab || '发现',
  channels: window.WLQ_FEED?.channels || ['推荐'],
  curChannel: '推荐',
  curKw: '',
  page: 1,
  size: 8,
  total: 0,
  loading: false,
  liked: wlq_store.get('likes', []),   // 本地存储：已点赞笔记id

  async load(reset = false) {
    if (this.loading) return;
    if (reset) { this.page = 1; this.colIdx = 0; }
    else if (this.listDone()) return;
    this.loading = true;
    document.getElementById('wlq_end')?.remove();

    // 骨架屏（加载动画）
    const cols = [...document.querySelectorAll('.wlq_column')];
    if (reset) cols.forEach(c => c.innerHTML = '');
    const skels = cols.map(c => { const d = document.createElement('div'); d.className = 'wlq_skeleton'; d.style.height = '220px'; c.appendChild(d); return d; });

    const params = new URLSearchParams({
      tab: this.tab, channel: this.curChannel, kw: this.curKw,
      page: this.page, size: this.size
    });
    const r = await wlq_api('/api/wlq/notes?' + params);
    skels.forEach(s => s.remove());
    this.loading = false;

    if (r.code !== 0) return wlq_toast(r.msg);
    this.total = r.data.total;
    r.data.list.forEach(n => this.appendCard(n));
    this.page++;
    if (this.listDone()) {
      const end = document.createElement('p');
      end.className = 'wlq_feed-end'; end.id = 'wlq_end';
      end.textContent = `— 没有更多啦（共${this.total}条）—`;
      document.querySelector('.wlq_waterfall').after(end);
    }
  },

  listDone() { return this.total > 0 && (this.page - 1) * this.size >= this.total; },

  appendCard(n) {
    const cols = [...document.querySelectorAll('.wlq_column')];
    // 按序号交替分配到左右两列（封面比例统一，双列天然均衡瀑布流）
    const col = cols[(this.colIdx ?? 0) % cols.length];
    this.colIdx = (this.colIdx ?? 0) + 1;
    const liked = this.liked.includes(n.id);
    const card = document.createElement('article');
    card.className = 'wlq_note-card';
    card.dataset.id = n.id;
    card.innerHTML = `
      <div class="wlq_note-cover" onclick="location.href='detail.html?id=${n.id}'">
        <img src="${n.wlq_cover}" alt="${n.wlq_title}" loading="lazy">
        ${n.wlq_video ? '<span class="wlq_play"></span>' : ''}
      </div>
      <h3 class="wlq_note-title" onclick="location.href='detail.html?id=${n.id}'">${n.wlq_title}</h3>
      <div class="wlq_note-foot">
        <span class="wlq_author">
          <img src="${n.wlq_author_avatar}" alt="${n.wlq_author_name}">${n.wlq_author_name}
        </span>
        <span class="wlq_like ${liked ? 'wlq_liked' : ''}" data-likes="${n.wlq_likes}">
          <svg viewBox="0 0 24 24" onclick="wlq_feed.like(event,${n.id},this)"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>
          <i>${wlq_fmt_num(n.wlq_likes)}</i>
        </span>
      </div>`;
    col.appendChild(card);
  },

  /* 点赞：本地存储保持 + 爱心缩放动画 */
  like(e, id, el) {
    e.stopPropagation();
    const wrap = el.closest('.wlq_like');
    const numEl = wrap.querySelector('i');
    let n = parseInt(wrap.dataset.likes);
    if (this.liked.includes(id)) {
      this.liked = this.liked.filter(x => x !== id);
      wrap.classList.remove('wlq_liked'); n--;
    } else {
      this.liked.push(id);
      wrap.classList.add('wlq_liked'); n++;
    }
    wlq_store.set('likes', this.liked);
    numEl.textContent = wlq_fmt_num(n);
  },

  /* 频道 tab 切换 */
  switchChannel(el, name) {
    if (this.curChannel === name) return;
    document.querySelectorAll('.wlq_channel-row span').forEach(s => s.classList.remove('wlq_on'));
    el.classList.add('wlq_on');
    this.curChannel = name;
    this.total = 0;
    this.load(true);
  },

  /* 搜索过滤 */
  async search(kw) {
    this.curKw = kw.trim();
    wlq_save_history(this.curKw);
    this.total = 0;
    this.load(true);
    if (this.curKw) wlq_toast(`搜索"${this.curKw}"`);
  }
};

/* ---------- 页面初始化 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // 渲染频道行
  const row = document.getElementById('wlq_channel-row');
  if (row) {
    row.innerHTML = wlq_feed.channels.map(c =>
      `<span class="${c === wlq_feed.curChannel ? 'wlq_on' : ''}" onclick="wlq_feed.switchChannel(this,'${c}')">${c}</span>`).join('');
  }
  // 首次加载
  wlq_feed.load(true);

  // 滚动监听：触底无限加载
  window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 300) {
      wlq_feed.load();
    }
  }, { passive: true });

  // 顶部搜索（下拉展开 + 搜索历史）
  const searchBtn = document.getElementById('wlq_search-toggle');
  const drop = document.getElementById('wlq_search-drop');
  if (searchBtn && drop) {
    searchBtn.onclick = () => {
      drop.classList.toggle('wlq_show');
      if (drop.classList.contains('wlq_show') && !drop.dataset.init) {
        drop.dataset.init = 1;
        drop.querySelector('button').onclick = () => wlq_feed.search(drop.querySelector('input').value);
        drop.querySelector('input').addEventListener('keydown', e => {
          if (e.key === 'Enter') wlq_feed.search(e.target.value);
        });
      }
    };
  }
});
