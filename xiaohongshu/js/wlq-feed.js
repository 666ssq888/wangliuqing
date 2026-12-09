/**
 * ============================================================
 * 文件名：wlq-feed.js  瀑布流页逻辑（首页/发现/关注/同城共用）
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * JS效果：tab选项卡、搜索过滤、滚动监听(无限加载)、本地存储(点赞)、
 *         本地存储(搜索历史)
 * ============================================================ */

/* 页面参数由各 html 通过 window.WLQ_FEED 配置注入 */
const wlqFeed = {
  tab: window.WLQ_FEED?.tab || '发现',
  channels: window.WLQ_FEED?.channels || ['推荐'],
  curChannel: '推荐',
  curKw: '',
  page: 1,
  size: 8,
  total: 0,
  loading: false,
  liked: wlqStore.get('likes', []),   // 本地存储：已点赞笔记id

  async load(reset = false) {
    if (this.loading) return;
    if (reset) { this.page = 1; this.colIdx = 0; }
    else if (this.listDone()) return;
    this.loading = true;
    document.getElementById('wlq-end')?.remove();

    // 骨架屏（加载动画）
    const cols = [...document.querySelectorAll('.wlq-column')];
    if (reset) cols.forEach(c => c.innerHTML = '');
    const skels = cols.map(c => { const d = document.createElement('div'); d.className = 'wlq-skeleton'; d.style.height = '220px'; c.appendChild(d); return d; });

    const params = new URLSearchParams({
      tab: this.tab, channel: this.curChannel, kw: this.curKw,
      page: this.page, size: this.size
    });
    const r = await wlqApi('/api/wlq/notes?' + params);
    skels.forEach(s => s.remove());
    this.loading = false;

    if (r.code !== 0) return wlqToast(r.msg);
    this.total = r.data.total;
    r.data.list.forEach(n => this.appendCard(n));
    this.page++;
    if (this.listDone()) {
      const end = document.createElement('p');
      end.className = 'wlq-feed-end'; end.id = 'wlq-end';
      end.textContent = `— 没有更多啦（共${this.total}条）—`;
      document.querySelector('.wlq-waterfall').after(end);
    }
  },

  listDone() { return this.total > 0 && (this.page - 1) * this.size >= this.total; },

  appendCard(n) {
    const cols = [...document.querySelectorAll('.wlq-column')];
    // 按序号交替分配到左右两列（封面比例统一，双列天然均衡瀑布流）
    const col = cols[(this.colIdx ?? 0) % cols.length];
    this.colIdx = (this.colIdx ?? 0) + 1;
    const liked = this.liked.includes(n.id);
    const card = document.createElement('article');
    card.className = 'wlq-note-card';
    card.dataset.id = n.id;
    card.innerHTML = `
      <div class="wlq-note-cover" onclick="location.href='detail.html?id=${n.id}'">
        <img src="${n.cover}" alt="${n.title}" loading="lazy">
        ${n.video ? '<span class="wlq-play"></span>' : ''}
      </div>
      <h3 class="wlq-note-title" onclick="location.href='detail.html?id=${n.id}'">${n.title}</h3>
      <div class="wlq-note-foot">
        <span class="wlq-author">
          <img src="${n.author_avatar}" alt="${n.author_name}">${n.author_name}
        </span>
        <span class="wlq-like ${liked ? 'wlq-liked' : ''}" data-likes="${n.likes}">
          <svg viewBox="0 0 24 24" onclick="wlqFeed.like(event,${n.id},this)"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>
          <i>${wlqFmtNum(n.likes)}</i>
        </span>
      </div>`;
    col.appendChild(card);
  },

  /* 点赞：本地存储保持 + 爱心缩放动画 */
  like(e, id, el) {
    e.stopPropagation();
    const wrap = el.closest('.wlq-like');
    const numEl = wrap.querySelector('i');
    let n = parseInt(wrap.dataset.likes);
    if (this.liked.includes(id)) {
      this.liked = this.liked.filter(x => x !== id);
      wrap.classList.remove('wlq-liked'); n--;
    } else {
      this.liked.push(id);
      wrap.classList.add('wlq-liked'); n++;
    }
    wlqStore.set('likes', this.liked);
    numEl.textContent = wlqFmtNum(n);
  },

  /* 频道 tab 切换 */
  switchChannel(el, name) {
    if (this.curChannel === name) return;
    document.querySelectorAll('.wlq-channel-row span').forEach(s => s.classList.remove('wlq-on'));
    el.classList.add('wlq-on');
    this.curChannel = name;
    this.total = 0;
    this.load(true);
  },

  /* 搜索过滤 */
  async search(kw) {
    this.curKw = kw.trim();
    wlqSaveHistory(this.curKw);
    this.total = 0;
    this.load(true);
    if (this.curKw) wlqToast(`搜索"${this.curKw}"`);
  }
};

/* ---------- 页面初始化 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // 渲染频道行
  const row = document.getElementById('wlq-channel-row');
  if (row) {
    row.innerHTML = wlqFeed.channels.map(c =>
      `<span class="${c === wlqFeed.curChannel ? 'wlq-on' : ''}" onclick="wlqFeed.switchChannel(this,'${c}')">${c}</span>`).join('');
  }
  // 首次加载
  wlqFeed.load(true);

  // 滚动监听：触底无限加载
  window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 300) {
      wlqFeed.load();
    }
  }, { passive: true });

  // 顶部搜索（下拉展开 + 搜索历史）
  const searchBtn = document.getElementById('wlq-search-toggle');
  const drop = document.getElementById('wlq-search-drop');
  if (searchBtn && drop) {
    searchBtn.onclick = () => {
      drop.classList.toggle('wlq-show');
      if (drop.classList.contains('wlq-show') && !drop.dataset.init) {
        drop.dataset.init = 1;
        drop.querySelector('button').onclick = () => wlqFeed.search(drop.querySelector('input').value);
        drop.querySelector('input').addEventListener('keydown', e => {
          if (e.key === 'Enter') wlqFeed.search(e.target.value);
        });
      }
    };
  }
});
