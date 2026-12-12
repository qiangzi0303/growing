<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NCard, NEmpty, NSpace, NSpin, NTag } from 'naive-ui';
import { formatBeijingTime } from '@/utils/datetime';
import { verdictLabel } from '@/features/history/api';
import OriginalCanvas from '@/features/history/components/original-canvas.vue';
import type { ConsoleRole } from '@/features/students/api';
import { formatDuration } from '../api';
import { dailyPracticeStatus, getDailyPractice, practiceDiagram, practiceImage } from '../daily-practice-api';
import type { DailyPracticeDetail, DailyPracticeSummary } from '../daily-practice-api';

const props = defineProps<{ records: DailyPracticeSummary[]; studentId: string; role: ConsoleRole }>();
const selected = shallowRef<DailyPracticeSummary | null>(null);
const detail = shallowRef<DailyPracticeDetail | null>(null);
const loading = ref(false);
const error = ref('');
let controller: AbortController | null = null;
let sequence = 0;
const questions = computed(
  () =>
    detail.value?.questions.map(q => ({
      ...q,
      diagramDocument: q.diagram ? practiceDiagram(q.diagram) : '',
      imageUrls: (q.images ?? []).map(practiceImage).filter(Boolean)
    })) ?? []
);
const elapsed = computed(() => {
  const row = detail.value?.summary;
  return row?.startedAt != null && row.submittedAt != null
    ? formatDuration((row.submittedAt - row.startedAt) / 60000)
    : null;
});
function clear() {
  sequence++;
  controller?.abort();
  controller = null;
  selected.value = null;
  detail.value = null;
  loading.value = false;
  error.value = '';
}
async function open(row: DailyPracticeSummary) {
  clear();
  selected.value = row;
  const current = sequence;
  controller = new AbortController();
  loading.value = true;
  try {
    const result = await getDailyPractice(props.role, props.studentId, row.id, controller.signal);
    if (current === sequence) detail.value = result;
  } catch (cause) {
    if (current === sequence) error.value = cause instanceof Error ? cause.message : '练习记录加载失败。';
  } finally {
    if (current === sequence) loading.value = false;
  }
}
function retry() {
  if (selected.value) void open(selected.value);
}
function started(row: DailyPracticeSummary) {
  return row.startedAt == null ? '尚未开始' : formatBeijingTime(new Date(row.startedAt).toISOString());
}
watch(() => [props.studentId, props.role, props.records], clear, { flush: 'sync' });
onUnmounted(clear);
</script>

<template>
  <section class="daily-practices" aria-label="每日一练记录">
    <link rel="stylesheet" href="/vendor/katex/katex.min.css" />
    <template v-if="selected">
      <NButton class="practice-back" @click="clear">返回练习列表</NButton>
      <NSpin :show="loading">
        <NAlert v-if="error" type="error" title="练习记录加载失败" role="alert">
          <p>{{ error }}</p>
          <NButton @click="retry">重试</NButton>
        </NAlert>
        <template v-if="detail">
          <h3>
            {{ detail.summary.nodeTitle }} · 第 {{ detail.summary.round }} 轮 ·
            {{ dailyPracticeStatus[detail.summary.status] }}
          </h3>
          <NSpace class="practice-meta">
            <strong>{{ detail.summary.score === null ? '暂无总分' : `${detail.summary.score} / 10 分` }}</strong>
            <span>{{ started(detail.summary) }}</span>
            <span v-if="elapsed">用时 {{ elapsed }}</span>
            <span v-if="detail.attempt.parentAttemptId">重练</span>
            <span v-if="detail.attempt.automatic">计时结束交卷</span>
          </NSpace>
          <NCard v-for="(q, index) in questions" :key="q.id" size="small" class="practice-question">
            <h4>{{ index + 1 }}. {{ q.section || '题目' }}</h4>
            <p v-if="q.formatted" class="practice-text" v-html="q.formatted.title" />
            <p v-else class="practice-text">{{ q.title }}</p>
            <iframe
              v-if="q.diagramDocument"
              :srcdoc="q.diagramDocument"
              sandbox=""
              :title="`第 ${index + 1} 题题图`"
              class="practice-diagram"
            />
            <template v-else>
              <img
                v-for="(url, figure) in q.imageUrls"
                :key="url"
                :src="url"
                :alt="`第 ${index + 1} 题配图 ${figure + 1}`"
                class="practice-image"
              />
            </template>
            <NSpace align="center">
              <NTag
                :bordered="false"
                :type="q.verdict === 'correct' ? 'success' : q.verdict === 'review' ? 'warning' : 'default'"
              >
                {{ verdictLabel(q.verdict) }}
              </NTag>
              <strong>{{ q.score === null ? '待批改' : q.score }} / {{ q.points }} 分</strong>
            </NSpace>
            <p class="practice-text">
              <b>学生答案：</b>
              <span v-if="q.formatted" v-html="q.formatted.answer" />
              <span v-else>{{ q.answer || '未作答' }}</span>
            </p>
            <template v-if="q.doc">
              <OriginalCanvas
                v-for="(strokes, page) in q.doc.pages"
                :key="page"
                :strokes="strokes"
                :photo="q.doc.photos?.[page]"
                :page="page + 1"
              />
            </template>
            <p class="practice-text">
              <b>参考答案：</b>
              <span v-if="q.formatted" v-html="q.formatted.expectedAnswer" />
              <span v-else>{{ q.expectedAnswer }}</span>
            </p>
            <p v-if="q.feedback" class="practice-text">
              <b>批改意见：</b>
              <span v-if="q.formatted" v-html="q.formatted.feedback" />
              <span v-else>{{ q.feedback }}</span>
            </p>
            <p v-if="q.rubric" class="practice-text">
              <b>评分细则：</b>
              <span v-if="q.formatted" v-html="q.formatted.rubric" />
              <span v-else>{{ q.rubric }}</span>
            </p>
            <p v-if="q.explanation" class="practice-text">
              <b>解析：</b>
              <span v-if="q.formatted" v-html="q.formatted.explanation" />
              <span v-else>{{ q.explanation }}</span>
            </p>
          </NCard>
        </template>
      </NSpin>
    </template>
    <template v-else-if="records.length">
      <NCard v-for="row in records" :key="row.id" size="small" class="practice-round">
        <div class="practice-round-content">
          <div>
            <h3>{{ row.unitTitle }} · {{ row.nodeTitle }} · 第 {{ row.round }} 轮</h3>
            <p>{{ started(row) }}</p>
            <p>
              {{ dailyPracticeStatus[row.status] }}
              <strong v-if="row.score !== null">· {{ row.score }} / 10 分</strong>
            </p>
          </div>
          <NButton
            type="primary"
            secondary
            class="practice-open"
            :aria-label="`查看 ${row.unitTitle} ${row.nodeTitle} 第 ${row.round} 轮作答`"
            @click="open(row)"
          >
            查看作答
          </NButton>
        </div>
      </NCard>
    </template>
    <NEmpty v-else description="当天暂无每日一练记录" />
  </section>
</template>

<style scoped>
.daily-practices {
  min-width: 0;
}
h3,
h4 {
  margin: 0 0 10px;
  font-weight: 600;
}
h3 {
  font-size: 17px;
  overflow-wrap: anywhere;
}
h4 {
  font-size: 16px;
}
.practice-round,
.practice-question,
.practice-meta {
  margin-bottom: 16px;
}
.practice-round-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.practice-round p {
  margin: 6px 0;
}
.practice-open,
.practice-back {
  min-height: 44px;
}
.practice-back {
  margin-bottom: 16px;
}
.practice-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.8;
  margin: 12px 0;
}
.practice-text :deep(.katex-display) {
  max-width: 100%;
  overflow-x: auto;
}
.practice-diagram {
  border: 0;
  width: 100%;
  height: 280px;
  margin-bottom: 12px;
  background: white;
}
.practice-image {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 12px 0;
}
@media (max-width: 600px) {
  .practice-round-content {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
