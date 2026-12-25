# Obsidian Prism Lite Edition

本项目是 [RMvdesi / Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) 的非官方精简版，适用于 Antigravity 桌面客户端。2026-12-25 修改了安装清单、通道、编译和注入流程、守护进程、设置与测试。

## 安装和还原

使用 Node.js 22 或更高版本，在解压后的项目根目录执行。运行时不需要第三方 npm 包。

```sh
node tools/install-plugin.cjs --install
node tools/install-plugin.cjs --status
```

安装沿用上游插件 ID 和安装目录，不能与完整版并行使用。切换前请备份原配置并卸载旧版。按安装提示完全退出 Antigravity，再从已配置的快捷方式或启动器打开。Lite 通过本机 CDP 注入，请勿把调试端口公开到网络。

左下角 **◇ Lite** 面板跟随系统显示中文或英文。

| 通道 | 功能 |
| --- | --- |
| Ch7 wallpaper | 默认关闭。可选本地 PNG、JPEG 或 WebP（最大 3 MiB），调节不透明度，或恢复默认背景 |
| Ch13 telemetry | 输入区附近的上下文和缓存进度、实体瓶 |
| Ch24 contextGuard | 默认关闭。自动压缩阈值可选 75%、80%、85%、90%。关闭进度条后仍可单独运行 |
| Ch16 contextMenu | 右键菜单和 `/btw` 侧聊 |
| Ch14 effortSlider | 宿主支持的模型思考程度滑杆 |
| Ch20 prismDock | 五项开关、背景、压缩阈值及卸载还原 |

点击面板中的 **卸载并还原** 并确认，或在源码目录运行下列命令。卸载程序停止守护进程、清理可连接窗口中的注入、恢复受管理的快捷方式并注销插件。重启宿主可清除未连接窗口的残留。

```sh
node tools/install-plugin.cjs --uninstall
```

如还需清除用户配置和缓存，卸载时额外传入 `--purge-data`。单独运行 `node remove.js` 仅用于停止注入和清理窗口，不等同于完整卸载。

## 验证和许可

运行 `npm run check` 和 `npm test`。Lite 使用 Node 安装器，未打包上游独立原生安装器。背景图保存在本机插件配置中。

Copyright (C) 2026 RMvdesi. 基于 Obsidian Prism 和上游贡献者的工作，按 [GPL-3.0-only](LICENSE) 发布。参见 [NOTICE](NOTICE) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。
