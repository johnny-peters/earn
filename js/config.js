(function () {
  window.EARN = window.EARN || {};

  var config = {
    // 部署到 GitHub 后填写。留空则只读取本站同源的 content/。
    owner: '',
    repo: '',
    branch: 'main',
    contentRoot: 'content',
    sessionCachePrefix: 'earn.cache.v1.',
    remoteTimeoutMs: 5000,
    localTimeoutMs: 12000
  };

  config.remoteEnabled = Boolean(config.owner && config.repo);
  config.rawBaseUrl = config.remoteEnabled
    ? 'https://raw.githubusercontent.com/' + config.owner + '/' + config.repo + '/' + config.branch
    : '';

  config.toRemoteUrl = function (relPath) {
    var clean = String(relPath || '').replace(/^\/+/, '');
    return config.rawBaseUrl + '/' + clean;
  };

  config.toLocalUrl = function (relPath) {
    return String(relPath || '').replace(/^\/+/, '');
  };

  window.EARN.config = config;
})();
