<script setup lang="ts">
import { computed, ref } from 'vue'
import { Laptop, Smartphone, Server } from '@lucide/vue'
import { useProduct } from './product/site'

const { t } = useProduct()
const active = ref(0)
const steps = computed(() => [
  {
    title: t('发出请求', 'Send'),
    server: t('保存消息', 'Store message'),
    mac: t('提交任务', 'Submit task'),
    phone: t('可离线', 'Can be offline'),
    detail: t('Mac 把要求发给网关。服务器保存消息，调度器选择可执行的会话。此时 iPhone 可以离线。', 'The Mac sends the request to the gateway. The server stores it and the scheduler selects runnable work. The phone can be offline.'),
  },
  {
    title: t('等待审批', 'Wait'),
    server: t('保存待审批操作', 'Store pending action'),
    mac: t('可断开', 'Can disconnect'),
    phone: t('查看请求', 'Review request'),
    detail: t('写入操作需要审批。服务器保存调用内容，释放会话执行槽位。iPhone 登录相同身份后能读取这项请求。', 'The write requires approval. The server saves the proposed call and releases the execution slot. An iPhone using the same profile can fetch the request.'),
  },
  {
    title: t('手机批准', 'Approve'),
    server: t('调度工具', 'Schedule tool'),
    mac: t('可断开', 'Can disconnect'),
    phone: t('提交决定', 'Send decision'),
    detail: t('手机把决定交给网关。引擎核对待审批调用，获准后调度执行环境写文件。批准时，写入还没有完成。', 'The phone submits the decision to the gateway. The engine checks the pending call and schedules the authorized write in its execution environment. The write has yet to finish.'),
  },
  {
    title: t('核对结果', 'Verify'),
    server: t('记录工具结果', 'Store result'),
    mac: t('检查改动', 'Check diff'),
    phone: t('读取回复', 'Read reply'),
    detail: t('工具返回后，引擎记录结果。两端读取同一份会话，项目文件保存在执行环境中。Mac 重连后可以核对实际差异。', 'The engine records the tool result. Both clients read the same conversation. Files stay in the execution environment. The Mac can inspect the diff after reconnecting.'),
  },
])
const step = computed(() => steps.value[active.value])
</script>

<template>
  <div class="flow">
    <div role="group" :aria-label="t('查看任务阶段', 'Explore a stage')">
      <button v-for="(item, i) of steps" :key="item.title" type="button" :aria-pressed="active === i" @click="active = i">
        {{ item.title }}
      </button>
    </div>
    <div class="nodes">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M25 78L50 22" :class="{ live: active === 0 || active === 3 }" />
        <path d="M75 78L50 22" :class="{ live: active > 0 }" />
      </svg>
      <div class="server"><Server :size="18" />Ollupi<small>{{ step.server }}</small></div>
      <div><Laptop :size="18" />Mac<small>{{ step.mac }}</small></div>
      <div><Smartphone :size="18" />iPhone<small>{{ step.phone }}</small></div>
    </div>
    <div class="explanation" aria-live="polite">{{ step.detail }}</div>
  </div>
</template>

<style scoped>
.flow { margin: 24px 0; padding: 16px; border: 1px solid var(--vp-c-divider); border-radius: 18px; background: var(--vp-c-bg-alt); }
[role="group"] { display: grid; grid-template-columns: repeat(4,1fr); gap: 3px; }
button { padding: 7px 0; font-size: 14px; font-weight: 600; color: var(--vp-c-text-2); border-radius: 9px; }
button:hover { background: var(--vp-c-brand-soft); }
button[aria-pressed="true"] { color: var(--vp-button-brand-text); background: var(--vp-button-brand-bg); }
button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.nodes { position: relative; display: grid; grid-template-columns: 1fr 1fr; justify-items: center; gap: 38px 0; margin: 20px auto; max-width: 450px; }
.nodes > svg { position: absolute; width: 100%; height: 100%; }
path { stroke: var(--vp-c-divider); stroke-width: 2; vector-effect: non-scaling-stroke; }
path.live { stroke: var(--vp-c-brand-1); }
.nodes > div { position: relative; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; column-gap: 6px; width: min(158px,94%); padding: 10px 3px; background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 12px; font-size: 15px; line-height: 1.55; font-weight: 700; }
.nodes .server { grid-column: 1 / -1; color: var(--vp-c-brand-1); }
small { width: 100%; text-align: center; font-size: 13px; font-weight: 500; color: var(--vp-c-text-2); }
.explanation { line-height: 1.75; font-size: 15px; padding: 14px 4px 0; border-top: 1px solid var(--vp-c-divider); }
@media(max-width: 520px) {
  .flow { padding: 10px; }
  button { font-size: 12px; }
  small { font-size: 12px; }
}
</style>
