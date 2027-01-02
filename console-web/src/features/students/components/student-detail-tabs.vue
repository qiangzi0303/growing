<script setup lang="ts">
import { computed, ref } from 'vue';
import { NButton, NCard, NDescriptions, NDescriptionsItem, NSpace, NTabPane, NTabs } from 'naive-ui';
import HistoryPanel from '@/features/history/components/history-panel.vue';
import { legacy } from '@/features/legacy/links';
import DailyLearning from '@/features/reports/components/daily-learning.vue';
import PomodoroDaily from '@/features/reports/components/pomodoro-daily.vue';
import ReportPanel from '@/features/reports/components/report-panel.vue';
import RewardLedger from '@/features/rewards/components/reward-ledger.vue';
import type { StudentDetail } from '../api';

const props = defineProps<{ detail: StudentDetail; showReports?: boolean }>();
const emit = defineEmits<{ refresh: [] }>();
const tab = ref(props.showReports ? 'report' : 'daily');
const profile = computed(() => props.detail.student.studyProfile);
const grades = { 7: '七年级', 8: '八年级', 9: '九年级' };
const books = { suke: '苏科版', yilin: '译林版', pep: '人教版' };
function refresh() {
  emit('refresh');
}
</script>

<template>
  <div class="flex-col gap-16px min-w-0">
    <NCard :title="detail.student.displayName" :bordered="false" size="small" class="card-wrapper">
      <template #header-extra>
        <RouterLink v-slot="{ href, navigate }" to="/students" custom>
          <NButton tag="a" :href="href" @click="navigate">返回学生列表</NButton>
        </RouterLink>
      </template>
      <NDescriptions label-placement="left" :column="2" size="small">
        <NDescriptionsItem label="账号">{{ detail.student.username || '已绑定孩子' }}</NDescriptionsItem>
        <NDescriptionsItem v-if="profile" label="年级">{{ grades[profile.grade] }}</NDescriptionsItem>
        <NDescriptionsItem v-if="profile" label="教材" :span="2">
          数学{{ books[profile.editions.math] }} · 英语{{ books[profile.editions.english] }}
          <span v-if="profile.grade !== 7">· 物理{{ books[profile.editions.physics] }}</span>
        </NDescriptionsItem>
      </NDescriptions>
    </NCard>
    <NTabs v-model:value="tab" type="line" animated>
      <NTabPane name="daily" display-directive="show:lazy">
        <template #tab><button type="button" :aria-pressed="tab === 'daily'">每日学习</button></template>
        <DailyLearning :student="detail.student" />
      </NTabPane>
      <NTabPane name="report" display-directive="show:lazy">
        <template #tab><button type="button" :aria-pressed="tab === 'report'">学习报告</button></template>
        <ReportPanel :student="detail.student" :report="detail.report" :growth="detail.growth" />
      </NTabPane>
      <NTabPane name="pomodoro" display-directive="show:lazy">
        <template #tab><button type="button" :aria-pressed="tab === 'pomodoro'">番茄钟</button></template>
        <PomodoroDaily :student="detail.student" />
      </NTabPane>
      <NTabPane name="history" display-directive="show:lazy">
        <template #tab><button type="button" :aria-pressed="tab === 'history'">作答历史</button></template>
        <NSpace class="mb-16px">
          <NButton
            tag="a"
            :href="legacy.link('question-bank', `/console/students/${detail.student.id}`, detail.student.id)"
          >
            拍照题库
          </NButton>
          <NButton
            tag="a"
            :href="legacy.link('my-papers', `/console/students/${detail.student.id}`, detail.student.id)"
          >
            我的试卷
          </NButton>
        </NSpace>
        <HistoryPanel :student="detail.student" />
      </NTabPane>
      <NTabPane name="rewards" display-directive="show:lazy">
        <template #tab><button type="button" :aria-pressed="tab === 'rewards'">奖励记录</button></template>
        <RewardLedger :student="detail.student" :rewards="detail.rewards" @refresh="refresh" />
      </NTabPane>
    </NTabs>
  </div>
</template>

<style scoped>
:deep(.n-tabs-tab__label > button) {
  background: transparent;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
</style>
