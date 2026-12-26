(function () {
  var listEl = document.getElementById('post-list');
  var countEl = document.getElementById('post-count');
  var emptyEl = document.getElementById('reader-empty');
  var articleEl = document.getElementById('article');
  var badgeEl = document.getElementById('source-badge');
  var posts = [];

  function slugFromHash() {
    var hash = decodeURIComponent(location.hash || '').replace(/^#\/?/, '');
    var match = hash.match(/^p\/([^/?#]+)/);
    return match ? match[1] : '';
  }

  function setBadge() {
    var mode = window.EARN.content.getSourceMode();
    badgeEl.textContent = mode === 'github' ? '内容来自 GitHub' : '内容来自本站';
  }

  function renderList(activeSlug) {
    listEl.innerHTML = '';
    posts.forEach(function (post) {
      var a = document.createElement('a');
      a.className = 'post-link' + (post.slug === activeSlug ? ' active' : '');
      a.href = '#/p/' + encodeURIComponent(post.slug);
      var meta = [];
      if (post.date) meta.push(post.date);
      if (post.score !== undefined && post.score !== null && post.score !== '') {
        meta.push('搞钱指数 ' + post.score);
      }
      a.innerHTML =
        '<strong>' + window.EARN.content.escapeHtml(post.title || post.slug) + '</strong>' +
        '<span class="post-meta">' + window.EARN.content.escapeHtml(meta.join(' · ')) + '</span>';
      listEl.appendChild(a);
    });
  }

  function showEmpty(message) {
    document.body.classList.remove('reading');
    document.body.classList.toggle('missing', Boolean(message));
    articleEl.hidden = true;
    emptyEl.hidden = false;
    if (message) {
      emptyEl.innerHTML = '<h2>没有找到这篇</h2><p class="error">' + window.EARN.content.escapeHtml(message) + '</p>';
    }
  }

  async function showPost(post) {
    document.body.classList.remove('missing');
    document.body.classList.add('reading');
    emptyEl.hidden = true;
    articleEl.hidden = false;
    articleEl.innerHTML = '<p>正在打开实操详情…</p>';
    try {
      var doc = await window.EARN.content.loadMarkdown(post.path);
      var title = doc.meta.title || post.title || post.slug;
      var bits = [];
      if (doc.meta.date || post.date) bits.push(window.EARN.content.escapeHtml(doc.meta.date || post.date));
      var score = doc.meta.score !== undefined ? doc.meta.score : post.score;
      if (score !== undefined && score !== null && score !== '') {
        bits.push('<span class="score-pill">搞钱指数 ' + window.EARN.content.escapeHtml(score) + ' 分</span>');
      }
      var tags = doc.meta.tags || post.tags || [];
      if (Array.isArray(tags) && tags.length) {
        bits.push(window.EARN.content.escapeHtml(tags.join(' ')));
      }
      var kicker = bits.length ? '<div class="article-kicker">' + bits.join('<span> · </span>') + '</div>' : '';
      var bodyHasTitle = /^\s*<h1[\s>]/i.test(doc.html);
      articleEl.innerHTML = kicker + (bodyHasTitle ? '' : '<h1>' + window.EARN.content.escapeHtml(title) + '</h1>') + doc.html;
      document.title = title + ' · 搞钱实操';
      setBadge();
    } catch (err) {
      articleEl.innerHTML = '<p class="error">这篇实操详情暂时读不到。</p>';
    }
  }

  async function route() {
    var slug = slugFromHash();
    window.scrollTo(0, 0);
    renderList(slug);
    if (!posts.length) {
      showEmpty();
      document.title = '搞钱实操';
      return;
    }
    if (!slug) {
      if (window.matchMedia('(max-width: 800px)').matches) {
        document.body.classList.remove('reading');
        document.body.classList.remove('missing');
        articleEl.hidden = true;
        emptyEl.hidden = false;
        emptyEl.innerHTML = '<h2>选一篇实操详情</h2><p>从列表打开，或使用帖子末尾的链接直接进入对应文章。</p>';
      } else {
        await showPost(posts[0]);
        renderList(posts[0].slug);
      }
      return;
    }
    var post = posts.find(function (item) { return item.slug === slug; });
    if (!post) {
      showEmpty('链接里的文章不在目录中：' + slug);
      return;
    }
    await showPost(post);
  }

  async function boot() {
    try {
      var manifest = await window.EARN.content.loadManifest();
      posts = Array.isArray(manifest.posts) ? manifest.posts.slice() : [];
      posts.sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
      countEl.textContent = posts.length ? posts.length + ' 篇' : '暂无文章';
      setBadge();
      await route();
    } catch (err) {
      countEl.textContent = '目录读取失败';
      badgeEl.textContent = '内容加载失败';
      showEmpty('目录 content/manifest.json 读取失败。请用静态服务器打开，不要直接双击 index.html。');
    }
  }

  window.addEventListener('hashchange', function () { route(); });
  boot();
})();
