/*
  姓名：wlq | 学号：24002120127
  时间：2026-11-27 | 大模型：GLM-5.3-Flash
  说明：模拟小红书页面逻辑，原生 JS，无第三方库；
        通过 fetch 调用 Supabase REST API 读取 users / notes / comments
*/

(function () {
  'use strict';

  // ===== Supabase REST 配置（anon 公开密钥，仅可读） =====
  var WLQ_REST = 'https://tqlndhlqwijeurnlybqa.supabase.co/rest/v1';
  var WLQ_KEY = 'sb_publishable_yjnm8hIqwt8s91PyMWzYpQ_taaW_NbO';

  // ===== 全局状态 =====
  var wlqNotes = [];      // 全部笔记（含作者信息）
  var wlqActiveTag = '全部'; // 当前选中的标签

  var wlqMasonry = document.getElementById('wlq_masonry');
  var wlqLoading = document.getElementById('wlq_loading');
  var wlqError = document.getElementById('wlq_error');
  var wlqTagbar = document.getElementById('wlq_tagbar');
  var wlqMask = document.getElementById('wlq_mask');
  var wlqModalBody = document.getElementById('wlq_modal_body');
  var wlqModalClose = document.getElementById('wlq_modal_close');

  // ===== 工具函数 =====

  // Supabase GET 请求封装
  function wlqFetch(path) {
    return fetch(WLQ_REST + path, {
      headers: { apikey: WLQ_KEY }
    }).then(function (res) {
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      return res.json();
    });
  }

  // 时间格式化：2026-11-25 14:30
  function wlqFormatTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    var pad = function (n) { return n < 10 ? '0' + n : n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // 简单 HTML 转义，防止注入
  function wlqEscape(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ===== 数据加载 =====

  // 拉取笔记（联表带出作者昵称和头像），按点赞数倒序
  function wlqLoadNotes() {
    return wlqFetch('/notes?select=*,users(nickname,avatar_url)&order=likes_count.desc')
      .then(function (data) {
        console.log('[xiaohongshu] 笔记数据：', data);
        wlqNotes = data || [];
        wlqRenderTags();
        wlqRenderCards();
      })
      .catch(function (err) {
        console.error('[xiaohongshu] 笔记加载失败：', err);
        wlqLoading.hidden = true;
        wlqError.hidden = false;
      });
  }

  // ===== 渲染 =====

  // 根据笔记数据提取标签并渲染筛选按钮
  function wlqRenderTags() {
    var seen = {};
    var tags = ['全部'];
    wlqNotes.forEach(function (n) {
      if (n.tag && !seen[n.tag]) {
        seen[n.tag] = true;
        tags.push(n.tag);
      }
    });
    wlqTagbar.innerHTML = tags.map(function (t) {
      var cls = 'wlq_tag_btn' + (t === wlqActiveTag ? ' wlq_tag_active' : '');
      return '<button type="button" class="' + cls + '" data-tag="' + wlqEscape(t) + '">' +
        wlqEscape(t) + '</button>';
    }).join('');
  }

  // 渲染笔记卡片瀑布流
  function wlqRenderCards() {
    var list = wlqActiveTag === '全部'
      ? wlqNotes
      : wlqNotes.filter(function (n) { return n.tag === wlqActiveTag; });

    wlqLoading.hidden = true;
    wlqError.hidden = true;

    if (!list.length) {
      wlqMasonry.innerHTML = '<div class="wlq_loading"><p>该话题下暂无笔记</p></div>';
      return;
    }

    wlqMasonry.innerHTML = list.map(function (n) {
      var user = n.users || {};
      return '<article class="wlq_card" data-id="' + n.id + '">' +
        '<img class="wlq_card_img" src="' + wlqEscape(n.image_url) + '" alt="' + wlqEscape(n.title) + '" loading="lazy">' +
        '<div class="wlq_card_body">' +
          '<h3 class="wlq_card_title">' + wlqEscape(n.title) + '</h3>' +
          '<div class="wlq_card_footer">' +
            '<span class="wlq_card_user">' +
              '<img class="wlq_card_avatar" src="' + wlqEscape(user.avatar_url) + '" alt="">' +
              '<span class="wlq_card_nickname">' + wlqEscape(user.nickname) + '</span>' +
            '</span>' +
            '<span class="wlq_card_likes">' + (n.likes_count || 0) + '</span>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  // 弹层：显示笔记详情 + 评论
  function wlqOpenModal(noteId) {
    var note = null;
    for (var i = 0; i < wlqNotes.length; i++) {
      if (wlqNotes[i].id === noteId) { note = wlqNotes[i]; break; }
    }
    if (!note) return;
    var user = note.users || {};

    wlqModalBody.innerHTML =
      '<img class="wlq_detail_img" src="' + wlqEscape(note.image_url) + '" alt="">' +
      '<h2 class="wlq_detail_title">' + wlqEscape(note.title) + '</h2>' +
      '<div class="wlq_detail_meta">' +
        '<img class="wlq_detail_avatar" src="' + wlqEscape(user.avatar_url) + '" alt="">' +
        '<span class="wlq_detail_nickname">' + wlqEscape(user.nickname) + '</span>' +
        (note.tag ? '<span class="wlq_detail_tag"># ' + wlqEscape(note.tag) + '</span>' : '') +
      '</div>' +
      '<p class="wlq_detail_content">' + wlqEscape(note.content) + '</p>' +
      '<p class="wlq_detail_time">发布于 ' + wlqFormatTime(note.created_at) + '</p>' +
      '<p class="wlq_detail_likes">' + (note.likes_count || 0) + ' 人觉得有用</p>' +
      '<h3 class="wlq_cmt_title">评论</h3>' +
      '<div id="wlq_cmt_list"><div class="wlq_cmt_empty">评论加载中...</div></div>';

    wlqMask.hidden = false;
    document.body.style.overflow = 'hidden';

    // 拉取该笔记的评论（联表带出评论者）
    wlqFetch('/comments?note_id=eq.' + noteId + '&select=*,users(nickname,avatar_url)&order=created_at.asc')
      .then(function (comments) {
        console.log('[xiaohongshu] 评论数据：', comments);
        var box = document.getElementById('wlq_cmt_list');
        if (!box) return;
        if (!comments || !comments.length) {
          box.innerHTML = '<div class="wlq_cmt_empty">还没有评论，快来抢沙发~</div>';
          return;
        }
        box.innerHTML = comments.map(function (c) {
          var cu = c.users || {};
          return '<div class="wlq_cmt_item">' +
            '<img class="wlq_cmt_avatar" src="' + wlqEscape(cu.avatar_url) + '" alt="">' +
            '<div>' +
              '<div class="wlq_cmt_nickname">' + wlqEscape(cu.nickname) + '</div>' +
              '<div class="wlq_cmt_content">' + wlqEscape(c.content) + '</div>' +
            '</div>' +
          '</div>';
        }).join('');
      })
      .catch(function (err) {
        console.error('[xiaohongshu] 评论加载失败：', err);
        var box = document.getElementById('wlq_cmt_list');
        if (box) box.innerHTML = '<div class="wlq_cmt_empty">评论加载失败</div>';
      });
  }

  // 关闭弹层
  function wlqCloseModal() {
    wlqMask.hidden = true;
    document.body.style.overflow = '';
  }

  // ===== 事件绑定 =====

  // 标签点击（事件委托）
  wlqTagbar.addEventListener('click', function (e) {
    var btn = e.target.closest('.wlq_tag_btn');
    if (!btn) return;
    wlqActiveTag = btn.getAttribute('data-tag');
    wlqRenderTags();
    wlqRenderCards();
  });

  // 卡片点击打开详情（事件委托）
  wlqMasonry.addEventListener('click', function (e) {
    var card = e.target.closest('.wlq_card');
    if (!card) return;
    wlqOpenModal(card.getAttribute('data-id'));
  });

  // 关闭弹层：按钮 / 点击遮罩
  wlqModalClose.addEventListener('click', wlqCloseModal);
  wlqMask.addEventListener('click', function (e) {
    if (e.target === wlqMask) wlqCloseModal();
  });

  // ===== 初始化 =====
  wlqLoadNotes();
})();
