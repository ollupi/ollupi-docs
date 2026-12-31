---
title: 在 Mac 上安装并首次使用 Ollupi
description: 下载并安装 Ollupi，连接模型，选择工作区。在 Mac 上管理对话、自动化、权限和本地数据。
image: /dusk.webp
---

<script setup>
import MacDownload from '../../.vitepress/theme/MacDownload.vue'
</script>

# 在 Mac 上安装并首次使用 Ollupi {#开始使用-mac-版}

在 Mac 上直接使用 Ollupi，只需要一台搭载 Apple 芯片、运行 macOS 12 或更新版本的电脑和一个模型服务。已有服务器时，准备好服务器地址和用户令牌即可。

<MacDownload />

<span id="在-mac-上安装-ollupi"></span><span id="安装并打开"></span>

## 安装并打开 {#install}

1. 双击下载的 DMG，把 **Ollupi** 拖到 **应用程序** 文件夹。
2. 在 **应用程序** 中打开 Ollupi。当前版本未经 Apple 公证。如果 macOS 阻止打开，先核对下载来源，确认可信后再前往 **系统设置 → 隐私与安全性**，选择 **仍要打开**。
3. 出现欢迎页后，按你要使用的文件和服务器选择下一步。

<span id="第一次启动"></span>

## 第一次打开

- **在这台 Mac 上开始**。Ollupi 会自动启动本机服务。可以[接入本地 Qwen4](/zh/app/models#qwen4)，无需购买 Token。也可以用 API 密钥[连接云端模型](/zh/app/models#cloud)。
- **选择服务器**。按[服务器连接步骤](/zh/app/connection#remote)填写地址和令牌。选择已有的模型和工作区，即可继续那里的对话。

要重看首次引导，在 **设置 → 通用 → 欢迎引导** 点 **预览**。预览里的连接操作不会启动本机服务或切换服务器。按 Esc 返回设置。

## 试一次对话

按 **⌘N** 新建[对话](/zh/app/sessions)，发送「把这句话整理成待办清单。周五前核对报价，周一联系供应商」。收到两条待办后，按 **⌘K** 搜索「报价」，打开原会话继续提问。

没有收到回复时，先检查[服务器连接](/zh/app/connection)和[可用模型](/zh/app/models)。

## 处理自己的文件

只需要阅读材料，直接把附件拖进[对话](/zh/app/sessions)。要让 Ollupi 修改原文件，在侧栏[添加本地文件夹或仓库](/zh/app/workspaces)，核对当前工作区和环境。

想在写入前逐项决定，先在[权限模式](/zh/app/permissions)选择「只读优先」，检查已有的例外规则。操作结束后，在[改动面板](/zh/app/panels)核对实际差异。

## 持续跟进

- **每周整理进展**。打开原会话，设置[定时消息](/zh/app/automation)。到点没收到结果时，先看[任务在等什么](/zh/app/troubleshooting)。
- **同时跟进几个项目**。用 [Super Agent](/zh/app/delegate) 安排分工，再回到各项目查看结果。
- **离开电脑后在手机上接着做**。确认[服务和文件都能独立运行](/zh/integrate/#dependencies)，让 [iPhone 连接同一台服务器](/zh/iphone/connect)。

[常用快捷键](/zh/reference/features) · [备份与换机](/zh/app/config) · [反馈桌面端问题](https://github.com/ollupi/ollupi-desktop/issues)


## 更新 {#updates}

从「应用程序」启动 Ollupi。侧栏提示有新版本时，可以打开 **更新内容**，再点 **下载更新**。点 **稍后** 会收起这个版本的侧栏提示，在 **设置 → 通用** 仍能继续。

下载期间可以查看已下载量、总量和百分比。等应用准备好安装后，点 **立即重启**，或等下次退出 Ollupi 时自动安装。仅关闭窗口不会退出应用。

如果提示需要移动应用，展开 **当前位置** 核对路径。退出 Ollupi，将它移到「应用程序」文件夹，再从那里打开。其他失败可展开 **错误详情** 查看原因。

[查看所有版本](https://github.com/ollupi/ollupi-desktop/releases) · [数据与备份](/zh/app/config)
