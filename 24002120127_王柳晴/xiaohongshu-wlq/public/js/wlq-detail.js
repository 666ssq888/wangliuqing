/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-detail.js  笔记详情页逻辑
 * 说明：JS效果：轮播图(自动播放+手势切换)、本地存储(点赞收藏)、表单交互(评论)
 */

/* ---------- 轮播图组件 ---------- */
class wlq_carousel {
  constructor(trackEl, dotsEl) {
    this.track = trackEl; this.dots = dotsEl;
    this.idx = 0; this.timer = null;
    this.bind();
  }
  render(imgs) {
    this.count = imgs.length;
    this.track.innerHTML = imgs.map(src => `<img src="${src}" alt="轮播图" loading="lazy">`).join('');
    this.dots.innerHTML = imgs.map((_, i) => `<i class="${i === 0 ? 'wlq_on' : ''}"></i>`).join('');
    this.play();
  }
  go(i) {
    if (!this.count) return;
    this.idx = (i + this.count) % this.count;
    this.track.style.transform = `translateX(-${this.idx * 100}%)`;
    [...this.dots.children].forEach((d, j) => d.classList.toggle('wlq_on', j === this.idx));
  }
  play() {                                  // 自动播放
    clearInterval(this.timer);
    this.timer = setInterval(() => this.go(this.idx + 1), 3200);
  }
  bind() {                                  // 手势滑动切换
    let sx = 0;
    this.track.parentElement.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    this.track.parentElement.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) { this.go(this.idx + (dx < 0 ? 1 : -1)); this.play(); }
    }, { passive: true });
  }
}

/* ---------- 详情渲染 ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  const id = new URLSearchParams(location.search).get('id') || 1;
  const r = await wlq_api('/api/wlq/notes/' + id);
  if (r.code !== 0) return wlq_toast(r.msg);
  const n = r.data;

  // 轮播图
  const imgs = n.wlq_images?.length ? n.wlq_images : [n.wlq_cover];
  new wlq_carousel(
    document.getElementById('wlq_carousel-track'),
    document.getElementById('wlq_carousel-dots')
  ).render(imgs);

  // 笔记主体
  document.getElementById('wlq_detail').innerHTML = `
    <div class="wlq_detail-body">
      <h2>${n.wlq_title}</h2>
      <p>${n.wlq_content || '（暂无正文）'}</p>
      <p class="wlq_sub-text">${n.wlq_created_at} · ${n.wlq_channel}${n.wlq_city ? ' · ' + n.wlq_city : ''}</p>
      <div class="wlq_detail-author">
        <img src="${n.wlq_author_avatar}" alt="${n.wlq_author_name}">
        <span>${n.wlq_author_name}</span>
        <button onclick="wlq_toast('关注成功')">+ 关注</button>
      </div>
    </div>`;

  // 点赞/收藏（本地存储保持 + 动画）
  const liked = wlq_store.get('likes', []), collected = wlq_store.get('collects', []);
  const likeBtn = document.getElementById('wlq_btn-like');
  const colBtn = document.getElementById('wlq_btn-collect');
  const syncBtns = () => {
    likeBtn.textContent = (liked.includes(n.id) ? '❤' : '♡') + ' 点赞 ' + wlq_fmt_num(n.wlq_likes + (liked.includes(n.id) ? 1 : 0));
    likeBtn.classList.toggle('wlq_on', liked.includes(n.id));
    colBtn.textContent = (collected.includes(n.id) ? '★' : '☆') + ' 收藏';
    colBtn.classList.toggle('wlq_on', collected.includes(n.id));
  };
  likeBtn.onclick = () => {
    liked.includes(n.id) ? liked.splice(liked.indexOf(n.id), 1) : liked.push(n.id);
    wlq_store.set('likes', liked); syncBtns();
  };
  colBtn.onclick = () => {
    collected.includes(n.id) ? collected.splice(collected.indexOf(n.id), 1) : collected.push(n.id);
    wlq_store.set('collects', collected); syncBtns();
    wlq_toast(collected.includes(n.id) ? '已收藏' : '取消收藏');
  };
  syncBtns();

  // 评论区（本地模拟数据）
  const cmts = wlq_store.get('cmts_' + id, [
    { name: '小雨滴', text: '拍得也太好了吧，求教程！' },
    { name: 'momo', text: '收藏了，周末就去打卡～' }
  ]);
  const cmtList = document.getElementById('wlq_cmt-list');
  const renderCmts = () => {
    document.getElementById('wlq_cmt-count').textContent = cmts.length;
    cmtList.innerHTML = cmts.map(c => `
      <div class="wlq_cmt-item">
        <img src="assets/img/a${(c.name.length % 8) + 1}.jpg" alt="">
        <div><b>${c.name}</b><p>${c.text}</p></div>
      </div>`).join('');
  };
  renderCmts();
  document.getElementById('wlq_cmt-send').onclick = () => {
    const input = document.getElementById('wlq_cmt-text');
    if (!input.value.trim()) return wlq_toast('评论内容不能为空');
    cmts.unshift({ name: '我', text: input.value.trim() });
    wlq_store.set('cmts_' + id, cmts);
    input.value = ''; renderCmts(); wlq_toast('评论成功');
  };
});
