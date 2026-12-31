# 缓存参考（最重要的坑）

## 共享 `global_data` 缓存冲突

三容器共享 Redis db0 的 `global_data_<locale>_<pageId>` 键——**key 只含 pageId+locale，不含容器角色**。way 或 clipper 预热写入的 siteInfo 标题可能被 app 读回 → 串站。

读缓存后的 env 覆写（`fetchGlobalAllData`）能兜底，但**改站点身份配置后仍应清缓存**。

## 清理命令

```bash
ssh tencent-vps 'cd /opt/notionnext && sudo docker compose exec -T redis sh -c "
  redis-cli --scan --pattern \"global_data_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"fallback:global_data_*\" | xargs -r redis-cli del
"'
# 然后强制刷新三站首页触发再生
curl -s -o /dev/null https://www.one2agi.com/
curl -s -o /dev/null https://way.one2agi.com/
curl -s -o /dev/null https://clipper.one2agi.com/
```

## 补充事实

- 内容缓存文件在独立卷：`notion-cache`（app）、`notion-cache-way`（way）、`notion-cache-clipper`（clipper）的 `/app/.next/cache`；`down/up` 不清卷，必要时手动清（见 `troubleshooting.md` F2）。
- `docker compose ps` 的 `unhealthy` 可能是 HEALTHCHECK 偶发误报，以 `curl 127.0.0.1:<port>/api/health`（端口 3030, 3031, 3032）返回 `{"ok":true}` 为准。

