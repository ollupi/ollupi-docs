<script setup lang="ts">
import { ArrowDown } from '@lucide/vue'
import { desktop } from '../engine.json'
import { download, releases, useProduct } from './product/site'

const { t } = useProduct()
</script>

<template>
  <div class="mac-download">
    <a class="installer" :href="download">
      <ArrowDown :size="18" />
      {{ t('下载 Mac 版', 'Download for Mac') }}
    </a>
    <span>{{ desktop }} · DMG</span>
    <a :href="releases + '/latest'">{{ t('查看正式版发布页', 'Release notes') }}</a>
  </div>
</template>

<style scoped>
.mac-download {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin: 24px 0;
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.mac-download .installer {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  background: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  padding: 10px 22px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
  text-decoration: none;
}
.mac-download .installer:hover { background: var(--vp-button-brand-hover-bg); }
</style>
