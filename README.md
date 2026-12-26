# 搞钱实操

静态网页，仿 [LAGL](https://github.com/johnny-peters/LAGL)：页面读取 `content/` 里的 Markdown 并展示。

每发一条搞钱帖之前，先把这篇的实操详情写成 Markdown，放进本项目。帖子末尾再附上这篇的链接。

## 本地预览

直接双击 `index.html` 会被浏览器拦截本地文件读取。请用静态服务器：

```powershell
cd E:\projcs\earn
python -m http.server 4173
```

然后打开 `http://127.0.0.1:4173`。

## 新增一篇实操详情

1. 按 `docs/post-template.md` 写好 `content/posts/<slug>.md`。
2. 在 `content/manifest.json` 的 `posts` 里加一项：

```json
{
  "slug": "xianyu-ai-custom",
  "title": "闲鱼用AI接程序定制单",
  "date": "2026-12-26",
  "score": 60,
  "path": "content/posts/xianyu-ai-custom.md",
  "summary": "上架定制服务，小单攒评价"
}
```

3. 单篇链接格式：`站点地址/#/p/<slug>`。

例如本地预览：`http://127.0.0.1:4173/#/p/xianyu-ai-custom`。

公开站点：https://earn.btc-reborn.com/

单篇链接示例：https://earn.btc-reborn.com/#/p/xhs-ai-audio-study-kits

## 目录

- `index.html`：列表和正文
- `css/app.css`：阅读排版
- `js/config.js`：内容路径；以后若放到 GitHub，可填写仓库，同源读不到时再从 GitHub Raw 拉取
- `js/content.js`：读取 manifest 和 Markdown，解析 frontmatter，安全渲染
- `js/app.js`：列表、`#/p/<slug>` 跳转
- `vendor/`：marked 与 DOMPurify
- `content/manifest.json` 与 `content/posts/*.md`：实操详情
