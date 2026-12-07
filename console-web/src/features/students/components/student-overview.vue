<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NCard, NEmpty, NSpin } from 'naive-ui';
import { useAuthStore } from '@/store/modules/auth';
import { listStudents } from '../api';
import type { StudentIdentity } from '../api';
import { createStudentSelection } from '../model';
import StudentDetailTabs from './student-detail-tabs.vue';
import StudentPicker from './student-picker.vue';

const props = defineProps<{ studentId?: string; showReports?: boolean }>();
const auth = useAuthStore();
const selection = createStudentSelection(
  () => auth.profile,
  () => auth.sessionRevision
);
const { data, loading, error } = selection;
const children = shallowRef<StudentIdentity[]>([]);
const listLoading = ref(false);
const listError = ref('');
const forbidden = ref(false);
let generation = 0;
let controller: AbortController | null = null;
const message = computed(() => (error.value instanceof Error ? error.value.message : '无法加载孩子概况，请重试。'));
async function initialize() {
  const current = ++generation;
  controller?.abort();
  controller = new AbortController();
  selection.clear();
  children.value = [];
  listError.value = '';
  forbidden.value = false;
  listLoading.value = false;
  if (!auth.profile || !['Admin', 'Parent'].includes(auth.profile.role)) return;
  if (auth.profile.role === 'Admin') {
    if (props.studentId) await selection.select({ id: props.studentId, displayName: '' });
    return;
  }
  listLoading.value = true;
  try {
    const result = await listStudents('Parent', { signal: controller.signal });
    if (current !== generation) return;
    children.value = result.rows;
    const target = props.studentId ? result.rows.find(child => child.id === props.studentId) : result.rows[0];
    if (props.studentId && !target) forbidden.value = true;
    if (target) void selection.select(target);
  } catch (cause) {
    if (current === generation) listError.value = cause instanceof Error ? cause.message : '无法加载孩子列表。';
  } finally {
    if (current === generation) listLoading.value = false;
  }
}
function choose(id: string) {
  const child = children.value.find(value => value.id === id);
  if (child) void selection.select(child);
}
watch(() => [props.studentId, auth.profile?.id, auth.profile?.role, auth.sessionRevision], initialize, {
  immediate: true,
  flush: 'sync'
});
onUnmounted(() => {
  generation++;
  controller?.abort();
  selection.dispose();
});
</script>

<template>
  <section class="student-overview">
    <NCard
      v-if="children.length && (!studentId || showReports) && !forbidden"
      :bordered="false"
      size="small"
      class="card-wrapper"
    >
      <StudentPicker
        v-if="children.length && (!studentId || showReports) && !forbidden"
        :students="children"
        :model-value="selection.student.value?.id ?? ''"
        @update:model-value="choose"
      />
    </NCard>
    <NSpin v-if="listLoading || loading" size="small">
      <template #description><span role="status">正在加载孩子概况…</span></template>
    </NSpin>
    <NAlert v-else-if="listError" type="error" title="孩子列表加载失败">
      <p>{{ listError }}</p>
      <NButton @click="initialize">重试</NButton>
    </NAlert>
    <NAlert v-else-if="forbidden" type="warning" title="无法查看">此孩子未绑定到当前账号，请返回我的孩子核对。</NAlert>
    <NAlert v-else-if="error" type="error" title="概况加载失败">
      <p>{{ message }}</p>
      <NButton @click="selection.student.value && selection.select(selection.student.value)">重试</NButton>
    </NAlert>
    <NEmpty v-else-if="!data && auth.profile?.role === 'Parent'" description="尚未添加孩子">
      <template #extra>
        <RouterLink v-slot="{ href, navigate }" to="/account" custom>
          <NButton tag="a" :href="href" @click="navigate">添加孩子</NButton>
        </RouterLink>
      </template>
    </NEmpty>
    <StudentDetailTabs
      v-else-if="data"
      :key="data.student.id"
      :detail="data"
      :show-reports="showReports"
      @refresh="selection.select(data.student)"
    />
  </section>
</template>

<style scoped>
.student-overview {
  display: grid;
  gap: 16px;
  min-width: 0;
}
</style>
