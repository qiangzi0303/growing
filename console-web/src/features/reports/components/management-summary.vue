<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NDescriptions, NDescriptionsItem, NSpin } from 'naive-ui';
import { api } from '@/service/request';
import { useAuthStore } from '@/store/modules/auth';
import RoleChart from '@/views/home/modules/role-chart.vue';
import TrendChart from '@/views/home/modules/trend-chart.vue';

interface Overview {
  members: number;
  students: number;
  parents: number;
  admins: number;
  syncedThisWeek: number;
  confirmations: number;
  gameMinutes: number;
  cashCents: number;
}
const auth = useAuthStore();
const data = shallowRef<Overview | null>(null),
  error = ref(''),
  loading = ref(false);
let sequence = 0,
  controller: AbortController | null = null;
const roles = computed(() => ({
  students: data.value?.students ?? 0,
  parents: data.value?.parents ?? 0,
  admins: data.value?.admins ?? 0,
  others: Math.max(
    0,
    (data.value?.members ?? 0) - (data.value?.students ?? 0) - (data.value?.parents ?? 0) - (data.value?.admins ?? 0)
  )
}));
async function load(): Promise<void> {
  const current = ++sequence;
  controller?.abort();
  controller = new AbortController();
  data.value = null;
  error.value = '';
  loading.value = false;
  if (auth.profile?.role !== 'Admin') return;
  loading.value = true;
  try {
    const result = await api<Overview>('/admin/overview', { signal: controller.signal });
    if (current === sequence) data.value = result;
  } catch (cause) {
    if (current === sequence) error.value = cause instanceof Error ? cause.message : '账号汇总加载失败';
  } finally {
    if (current === sequence) loading.value = false;
  }
}
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], load, { immediate: true, flush: 'sync' });
onUnmounted(() => {
  sequence++;
  controller?.abort();
});
</script>

<template>
  <section class="flex-col gap-16px min-w-0">
    <NSpin v-if="loading" size="small" />
    <NAlert v-else-if="error" type="error">
      {{ error }}
      <NButton @click="load">重试</NButton>
    </NAlert>
    <template v-else-if="data">
      <NDescriptions label-placement="top" :column="2" bordered size="small">
        <NDescriptionsItem label="注册会员">{{ data.members }} 人</NDescriptionsItem>
        <NDescriptionsItem label="近 7 天同步学生">
          {{ data.syncedThisWeek }} / {{ data.students }} 人
        </NDescriptionsItem>
        <NDescriptionsItem label="云端奖励确认">{{ data.confirmations }} 次</NDescriptionsItem>
        <NDescriptionsItem label="已确认游戏分钟">{{ data.gameMinutes }} 分钟</NDescriptionsItem>
        <NDescriptionsItem label="已确认现金">{{ (data.cashCents / 100).toFixed(2) }} 元</NDescriptionsItem>
      </NDescriptions>
      <RoleChart v-bind="roles" />
      <TrendChart />
    </template>
  </section>
</template>
