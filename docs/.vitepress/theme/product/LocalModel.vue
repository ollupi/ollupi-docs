<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight, MessageSquare, Settings2, Sparkles } from '@lucide/vue'
import { useProduct } from './site'

const { t, doc } = useProduct()
const settings = ref(false)
</script>

<template>
  <section id="qwen4" class="wrap local" aria-labelledby="qwen-title">
    <div class="intro">
      <h2 id="qwen-title">{{ t('本地运行 Qwen4，', 'Qwen4 on your Mac.') }}<br>
        <span>{{ t('不用买 Token。', 'No per-token fees.') }}</span>
      </h2>
      <p>{{ t('用 Mac 自己的算力处理对话。Ollupi 会显示用了多少 Token，本地推理不产生云端模型调用费。', 'Your Mac runs the model. Ollupi counts tokens so you can track usage, with no bill from a cloud provider for local requests.') }}</p>
    </div>

    <div class="preview">
      <div class="display">
        <div class="example" aria-live="polite">
          <div class="titlebar">
            <i aria-hidden="true"></i>
            {{ settings ? t('添加提供方 · 示例', 'Add provider · Example') : t('本地对话 · 示例', 'Local chat · Example') }}
          </div>
          <dl v-if="settings">
            <dt>{{ t('名称', 'Name') }}</dt><dd>local</dd>
            <dt>API</dt><dd>{{ t('OpenAI 兼容', 'OpenAI compatible') }}</dd>
            <dt>Base URL</dt><dd>http://127.0.0.1:8000/v1</dd>
            <dt>{{ t('API 密钥', 'API key') }}</dt><dd>{{ t('未启用鉴权时留空', 'Blank if no auth required') }}</dd>
            <dt>{{ t('模型', 'Model') }}</dt><dd>qwen4</dd>
          </dl>
          <div v-else class="chat">
            <div class="prompt">{{ t('怎么跟客户说周五交付前要复测？', 'Tell the client we still need to retest before Friday’s delivery.') }}</div>
            <div class="sender"><Sparkles :size="16" /> Ollupi</div>
            <div>{{ t('我们会在周五交付前再测一次，测完就把结果发给您。', 'We’ll retest before Friday’s delivery and share the results with you.') }}</div>
          </div>
          <div class="status">
            <span>local/qwen4</span>
            <strong>{{ t('云端 Token 费用 ¥0', 'Cloud token cost $0') }}</strong>
          </div>
        </div>
      </div>
      <div class="base" aria-hidden="true"></div>
      <div class="switcher" role="group" :aria-label="t('切换 Mac 示例', 'Choose a Mac preview')">
        <button :aria-pressed="!settings" @click="settings = false"><MessageSquare :size="16" />{{ t('对话示例', 'Sample chat') }}</button>
        <button :aria-pressed="settings" @click="settings = true"><Settings2 :size="16" />{{ t('接入设置', 'Settings') }}</button>
      </div>
    </div>

    <div class="setup">
      <ol>
        <li>{{ t('在兼容的 Mac 上用 Splash 启动 Qwen4。已有本地模型服务可跳过这一步。', 'Start Qwen4 with Splash on a compatible Mac, or use your existing local service.') }}</li>
        <li>{{ t('在 Ollupi 本机模式下，打开「模型 → 添加提供方 → 其他…」。选择「OpenAI 兼容」，填入本机服务地址。', 'Choose “Start on this Mac”. In Models → Add provider → Other, select “OpenAI compatible” and enter the local service URL.') }}</li>
        <li>{{ t('保存模型，新建对话。在输入框旁选中本地模型，例如 local/qwen4，就可以开始了。', 'Save the model and start a chat. Select your local model, such as local/qwen4, beside the message box.') }}</li>
      </ol>
      <a :href="doc('app/models#qwen4')">{{ t('查看部署命令和接入步骤', 'Qwen4 setup guide') }} <ArrowRight /></a>
    </div>
  </section>
</template>

<style scoped>
.local {
  display: grid;
  grid-template-columns: 51% 43%;
  grid-template-areas: 'preview intro' 'preview setup';
  column-gap: 6%;
  margin-top: clamp(80px, 9vw, 136px);
  scroll-margin-top: 8vh;
}
.intro { grid-area: intro; }
.local .intro h2 { font-size: clamp(34px, 3.55vw, 50px); line-height: 1.2; }
.intro h2 span { color: var(--violet); }
.intro p { margin: 20px 0 22px; }
.setup { grid-area: setup; }
.setup ol { counter-reset: step; list-style: none; display: grid; gap: 14px; margin-bottom: 24px; }
.setup li { counter-increment: step; display: flex; gap: 12px; font-size: 15px; line-height: 1.65; }
.setup li::before {
  content: counter(step);
  flex: 0 0 25px;
  height: 25px;
  text-align: center;
  border-radius: 50%;
  background: #ede7f5;
  color: var(--violet);
  font-size: 13px;
  line-height: 25px;
  font-weight: 740;
}
.preview { grid-area: preview; align-self: center; min-width: 0; container-type: inline-size; }
.display {
  width: 90%;
  margin: auto;
  padding: 6% 6% 9%;
  border: 1.45cqw solid #262230;
  border-radius: 3.8cqw 3.8cqw 1cqw 1cqw;
  background: url('/dusk.webp') 80% center / cover;
  box-shadow: 0 0 0 2px #a39fa8, 0 14px 54px #57417426;
}
.base {
  height: 3cqw;
  border-radius: 2px 2px 10cqw 10cqw / 2px 2px 3cqw 3cqw;
  background: linear-gradient(#e6e4eb, #bcbac5 58%, #777784);
  box-shadow: 0 8px 12px -4px #30263755;
}
.base::before { content: ''; display: block; width: 16%; height: 46%; margin: auto; background: #aaa8b6; border-radius: 0 0 10px 10px; }
.example {
  background: #fffdfbf7;
  border-radius: 12px;
  box-shadow: 0 6px 26px #382d5740;
  font-size: clamp(12px, 2.65cqw, 14px);
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.titlebar, .status, .sender, .switcher, .switcher button { display: flex; align-items: center; }
.titlebar {
  position: relative;
  justify-content: center;
  font-size: .95em;
  font-weight: 650;
  padding: .75em;
  border-bottom: 1px solid #312c4317;
}
.titlebar i { position: absolute; left: 1em; width: .65em; height: .65em; border-radius: 50%; background: #f58077; box-shadow: 1em 0 #f7be60, 2em 0 #77c89c; }
.chat, dl { min-height: 14em; padding: 1.2em 1.4em; }
.prompt { width: fit-content; max-width: 87%; margin-left: auto; padding: .55em .92em; border-radius: 13px 13px 3px 13px; background: #eee8f6; }
.sender { font-weight: 700; color: var(--violet); margin: 1.1em 0 .35em; gap: 6px; }
dl { display: grid; margin: 0; grid-template-columns: auto 1fr; gap: .45em 1em; align-items: center; }
dt { color: var(--body); }
dd { margin: 0; font-weight: 620; }
.status { justify-content: space-between; gap: 6px; flex-wrap: wrap; border-top: 1px solid #312c4317; padding: 1em 1.4em; font-size: .92em; }
.status span::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: #358563; }
.status strong { color: var(--violet); }
.switcher { margin: 26px auto 0; width: fit-content; border-radius: 30px; background: #f0ecf3; padding: 4px; }
.switcher button { border-radius: 25px; padding: 10px 16px; gap: 7px; color: var(--body); font-size: 14px; font-weight: 650; }
.switcher button:hover { color: var(--ink); }
.switcher [aria-pressed=true] { background: white; color: var(--violet); box-shadow: 0 2px 6px #3018511c; }
@container (max-width: 400px) {
  .display { width: 95%; padding: 5% 3% 7%; }
  .status, .chat, dl { padding-inline: .9em; }
  .switcher button { padding-inline: 11px; font-size: 13px; }
  .titlebar i { left: .7em; }
}
@media (max-width: 900px) {
  .product .local { max-width: 560px; grid-template-columns: 100%; grid-template-areas: 'intro' 'preview' 'setup'; }
  .local .intro h2 { font-size: clamp(29px, 7.8vw, 44px); }
  .preview { margin: 12px 0 30px; }
}
</style>
