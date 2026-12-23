---
title: macOS 桌面端
description: 下载并安装 Ollupi，连接模型，选择工作区。在 Mac 上管理对话、自动化、权限和本地数据。
image: /dusk.webp
---

<script setup>
import MacDownload from '../../.vitepress/theme/MacDownload.vue'
</script>

# 开始使用 Mac 版

在 Mac 上直接使用 Ollupi，只需要一台搭载 Apple 芯片、运行 macOS 12 或更新版本的电脑和一个模型服务。已有服务器时，准备好服务器地址和用户令牌即可。

<MacDownload />

## 第一次打开

双击 DMG，把 Ollupi 拖进「应用程序」并打开。如果系统阻止启动，查看[安装与更新](/zh/app/install)。

- **在这台 Mac 上开始**。Ollupi 会自动启动本机服务。可以[接入本地 Qwen4](/zh/app/models#qwen4)，无需购买 Token。也可以用 API 密钥[连接云端模型](/zh/app/models#cloud)。
- **连接服务器**。按[服务器连接步骤](/zh/app/connection#remote)填写地址和令牌。选择已有的模型和工作区，即可继续那里的对话。

## 处理自己的文件

只需要阅读材料，直接把附件拖进[对话](/zh/app/sessions)。要让 Ollupi 修改原文件，在侧栏[添加本地文件夹或仓库](/zh/app/workspaces)，核对当前工作区和环境。

想在写入前逐项决定，先在[审批策略](/zh/app/permissions)选择「什么都先问我」，检查已有的例外规则。操作结束后，在[改动面板](/zh/app/panels)核对实际差异。

## 持续跟进

- **每周整理进展**。打开原会话，设置[定时消息](/zh/app/automation)。到点没收到结果时，先看[任务在等什么](/zh/app/troubleshooting)。
- **同时跟进几个项目**。用 [Super Agent](/zh/app/delegate) 安排分工，再回到各项目查看结果。
- **离开电脑后在手机上接着做**。确认[服务和文件都能独立运行](/zh/intro/overview)，让 [iPhone 连接同一台服务器](/zh/iphone/connect)。

[常用快捷键](/zh/reference/features) · [备份与换机](/zh/app/config) · [反馈桌面端问题](https://github.com/ollupi/ollupi-desktop/issues)
