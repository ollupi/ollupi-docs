<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { ChevronRight, BookOpen } from '@lucide/vue'
import { onContentUpdated, useData, withBase } from 'vitepress'
import Theme from 'vitepress/theme'
import { sections } from '../navigation'
import EngineVersion from './EngineVersion.vue'

const { lang, page } = useData()
const locale = computed(() => lang.value.startsWith('zh') ? 'zh' : 'en')
const chapters = computed(() => sections.map(s => ({
  title: s[locale.value],
  compact: s.compact[locale.value],
  link: (locale.value === 'zh' ? '/zh/' : '/') + s.groups[0].items[0].link,
  groups: s.groups,
})))
const route = computed(() => page.value.relativePath.replace(/^zh\//, '').replace(/(\/|^)index\.md$/, '$1').replace(/\.md$/, ''))
const section = computed(() => chapters.value.find(s => s.groups.some(g => g.items.some(item => item.link === route.value))))
const group = computed(() => section.value?.groups.find(g => g.items.some(item => item.link === route.value)))

// A direct link can open a previously collapsed group below the fold.
// Move only the sidebar, leaving document and anchor scrolling to VitePress.
onContentUpdated(async () => {
  await nextTick()
  const rail = document.querySelector('.VPSidebar')
  const active = rail?.querySelector('.VPSidebarItem.is-active')
  if (!rail || !active) return
  const bounds = active.getBoundingClientRect()
  const frame = rail.getBoundingClientRect()
  const top = frame.top + parseFloat(getComputedStyle(rail).paddingTop)
  if (bounds.top < top || bounds.bottom > frame.bottom) {
    rail.scrollTop += bounds.top - (top + frame.bottom - bounds.height) / 2
  }
})
</script>

<template>
  <Content v-if="page.frontmatter.layout === 'product'" />
  <Theme.Layout v-else class="docs-layout">
    <template #nav-bar-title-after>
      <span v-if="lang.startsWith('zh')" class="brand-zh">欧噜比</span>
    </template>
    <template #doc-before>
      <nav class="chapters" :aria-label="locale === 'zh' ? '文档栏目' : 'Documentation sections'">
        <a v-for="chapter in chapters" :key="chapter.link" :href="withBase(chapter.link)"
           :aria-label="chapter.title" :aria-current="chapter === section ? 'location' : undefined">
          {{ chapter.compact }}
        </a>
      </nav>
      <nav v-if="section" class="crumb" :aria-label="lang.startsWith('zh') ? '导航路径' : 'Breadcrumbs'">
        <a :href="withBase(section.link)"><BookOpen :size="16" aria-hidden="true" />{{ section.title }}</a>
        <template v-if="group">
          <ChevronRight :size="14" aria-hidden="true" />
          <span>{{ group[locale] }}</span>
        </template>
      </nav>
    </template>
    <template #doc-footer-before><EngineVersion /></template>
  </Theme.Layout>
</template>

<style scoped>
.crumb, .crumb a { display: flex; align-items: center; gap: 8px; }
.crumb { flex-wrap: wrap; color: var(--vp-c-text-2); font-size: 13px; margin: 0 0 16px; }
.crumb a { color: var(--vp-c-brand-1); font-weight: 650; }
.crumb a:hover { text-decoration: underline; text-underline-offset: 3px; }
.crumb > svg { opacity: .6; }
.chapters { display: none; }
@media (max-width: 767px) {
  .crumb { display: none; }
  .chapters { display: flex; gap: 2px; margin: -8px -4px 14px; }
  .chapters a {
    flex: 1 0 auto;
    text-align: center;
    font-size: 14px;
    font-weight: 650;
    padding: 9px 0;
    border-radius: 12px;
    color: var(--vp-c-text-2);
  }
  .chapters a[aria-current] { background: var(--vp-c-brand-soft); color: var(--vp-c-brand-1); }
}
@media (max-width: 359px) {
  .chapters a { font-size: 12px; }
}
</style>
