<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { onContentUpdated, useData, withBase, type DefaultTheme } from 'vitepress'
import Theme from 'vitepress/theme'
import { sections } from '../navigation'
import EngineVersion from './EngineVersion.vue'

const { lang, page, theme } = useData<DefaultTheme.Config>()
const section = computed(() => theme.value.nav?.find(
  (item): item is DefaultTheme.NavItemWithLink =>
    'link' in item && !!item.activeMatch && new RegExp(item.activeMatch).test('/' + page.value.relativePath),
))

const group = computed(() => {
  const route = page.value.relativePath.replace(/^zh\//, '').replace(/(\/|^)index\.md$/, '$1').replace(/\.md$/, '')
  return sections.flatMap(s => s.groups).find(g => g.items.some(item => item.link === route))
})
const guides = computed(() => page.value.relativePath.startsWith('zh/') ? '/zh/app/' : '/app/')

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
  <Theme.Layout v-else>
    <template #nav-bar-title-after>
      <span v-if="lang.startsWith('zh')" class="brand-zh">欧噜比</span>
    </template>
    <template #nav-bar-content-before>
      <a v-if="section" class="mobile-section" :href="withBase(section.link)">
        {{ section.text }}
      </a>
    </template>
    <template #doc-before>
      <nav v-if="section" class="crumb" :aria-label="guides === '/app/' ? 'Breadcrumbs' : '导航路径'">
        <a :href="withBase(guides)">{{ guides === '/app/' ? 'Docs' : '文档' }}</a>
        <template v-if="section.link !== guides">
          <span>/</span><a :href="withBase(section.link)">{{ section.text }}</a>
        </template>
        <template v-if="group"><span>/</span>{{ guides === '/app/' ? group.en : group.zh }}</template>
      </nav>
    </template>
    <template #doc-footer-before><EngineVersion /></template>
  </Theme.Layout>
</template>

<style scoped>
.crumb { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 22px; color: var(--vp-c-text-2); font-size: 13px; }
.crumb span { opacity: .5; }
.crumb a { color: var(--vp-c-brand-1); font-weight: 650; }
.crumb a:hover { text-decoration: underline; }
.mobile-section {
  margin-right: auto;
  margin-left: 10px;
  padding-left: 10px;
  border-left: 1px solid var(--vp-c-divider);
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
}
@media (min-width: 768px) {
  .mobile-section { display: none; }
}
@media (max-width: 399px) {
  :lang(zh).mobile-section { display: none; }
}
</style>
