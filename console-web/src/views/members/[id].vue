<script setup lang="ts">
import { computed, h, onUnmounted, ref, shallowRef, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { NAlert, NButton, NCard, NDataTable, NDescriptions, NDescriptionsItem, NSpin, NEmpty } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { formatBeijingTime } from '@/utils/datetime';
import { useAuthStore } from '@/store/modules/auth';
import { getMember } from '@/features/members/api';
import type { MemberDetail, Relation, LedgerRow } from '@/features/members/api';
import FamilyEditor from '@/features/members/components/family-editor.vue';
import PasswordForm from '@/features/members/components/password-form.vue';
import RoleForm from '@/features/members/components/role-form.vue';
import StudentOverview from '@/features/students/components/student-overview.vue';

const route = useRoute();
const auth = useAuthStore();
const data = shallowRef<MemberDetail | null>(null);
const error = ref('');
const loading = ref(false);
const actionNotice = ref('');
const roleNames = { Admin: '管理员', Parent: '家长', Student: '学生' };
const relations = computed(() => (data.value?.member.role === 'Student' ? data.value.parents : data.value?.children));
let generation = 0;
let controller: AbortController | null = null;
async function load() {
  const current = ++generation;
  controller?.abort();
  controller = new AbortController();
  data.value = null;
  error.value = '';
  loading.value = false;
  if (!route.params.id || !/^\/members\/[^/]+\/?$/.test(route.path)) return;
  if (auth.profile?.role !== 'Admin') {
    error.value = '无权访问会员管理';
    return;
  }
  loading.value = true;
  try {
    const result = await getMember(String(route.params.id), controller.signal);
    if (current === generation) data.value = result;
  } catch (cause) {
    if (current === generation) error.value = cause instanceof Error ? cause.message : '会员详情加载失败';
  } finally {
    if (current === generation) loading.value = false;
  }
}
function refreshAfterAction(notice = '') {
  actionNotice.value = notice;
  void load();
}
function memberLink(id: string, name: string, testId?: string) {
  return h(
    RouterLink,
    { to: { path: `/members/${encodeURIComponent(id)}`, query: route.query }, custom: true },
    {
      default: ({ href, navigate }: { href: string; navigate: (event: MouseEvent) => void }) =>
        h(
          NButton,
          { tag: 'a', href, text: true, type: 'primary', 'data-testid': testId, onClick: navigate },
          { default: () => name }
        )
    }
  );
}
function rowKey(row: Relation | LedgerRow): string {
  return row.id;
}
const relationColumns: DataTableColumns<Relation> = [
  { title: '姓名', key: 'displayName', minWidth: 180, render: row => memberLink(row.id, row.displayName, 'relation') },
  { title: '绑定时间', key: 'createdAt', width: 180, render: row => formatBeijingTime(row.createdAt) }
];
const confirmationColumns: DataTableColumns<LedgerRow> = [
  { title: '学生', key: 'studentName', minWidth: 180, render: row => memberLink(row.studentId, row.studentName) },
  {
    title: '奖励',
    key: 'amount',
    width: 160,
    render: row => (row.kind === 'cash' ? `${(row.amount / 100).toFixed(2)} 元` : `${row.amount} 分钟`)
  },
  { title: '确认时间', key: 'confirmedAt', width: 180, render: row => formatBeijingTime(row.confirmedAt) }
];
watch(
  () => [route.path, route.params.id, auth.profile?.id, auth.profile?.role, auth.sessionRevision],
  () => {
    actionNotice.value = '';
    void load();
  },
  { immediate: true, flush: 'sync' }
);
onUnmounted(() => {
  generation++;
  controller?.abort();
});
</script>
<template>
  <main class="console-page">
    <header class="flex flex-wrap items-center justify-between gap-12px">
      <h1>会员详情</h1>
      <RouterLink v-slot="{ href, navigate }" custom :to="{ path: '/members', query: route.query }">
        <NButton tag="a" text type="primary" :href="href" @click="navigate" data-testid="back">返回会员列表</NButton>
      </RouterLink>
    </header>
    <NAlert v-if="actionNotice" type="info" role="status">{{ actionNotice }}</NAlert>
    <NSpin v-if="loading" size="small"><span role="status">正在加载会员…</span></NSpin>
    <NAlert v-else-if="error" type="error" title="加载失败">
      <p>{{ error }}</p>
      <NButton data-testid="retry" @click="load">重试</NButton>
    </NAlert>
    <template v-else-if="data">
      <NCard :title="data.member.displayName" size="small" :bordered="false" class="card-wrapper">
        <NDescriptions :column="2" label-placement="top" size="small" class="mb-16px">
          <NDescriptionsItem label="账号">{{ data.member.username }}</NDescriptionsItem>
          <NDescriptionsItem label="身份">{{ roleNames[data.member.role] }}</NDescriptionsItem>
          <NDescriptionsItem label="注册时间">{{ formatBeijingTime(data.member.createdAt) }}</NDescriptionsItem>
        </NDescriptions>
        <RouterLink
          v-slot="{ href, navigate }"
          custom
          :to="{
            path: '/rewards',
            query: data.member.role === 'Student' ? { student: data.member.id } : { parent: data.member.id }
          }"
        >
          <NButton tag="a" text type="primary" :href="href" @click="navigate" data-testid="ledger">
            查看该会员确认账本
          </NButton>
        </RouterLink>
      </NCard>
      <NCard
        :title="data.member.role === 'Student' ? '关联家长' : '绑定学生'"
        size="small"
        :bordered="false"
        class="card-wrapper"
      >
        <NEmpty v-if="!relations?.length" description="暂无关联" />
        <NDataTable
          v-else
          :data="relations ?? []"
          :columns="relationColumns"
          :row-key="rowKey"
          :bordered="false"
          :scroll-x="440"
        />
      </NCard>
      <PasswordForm :key="`password-${data.member.id}`" :member="data.member" />
      <RoleForm :key="`role-${data.member.id}`" :member="data.member" @refresh="refreshAfterAction" />
      <FamilyEditor
        v-if="data.member.role === 'Parent'"
        :key="`family-${data.member.id}`"
        :member="data.member"
        :children="data.children ?? []"
        @refresh="refreshAfterAction"
      />
      <StudentOverview v-if="data.member.role === 'Student'" :key="data.member.id" :student-id="data.member.id" />
      <NCard v-else title="最近确认记录" size="small" :bordered="false" class="card-wrapper">
        <p>共 {{ data.confirmations?.total ?? 0 }} 条 · 第 {{ data.confirmations?.page ?? 1 }} 页</p>
        <NEmpty v-if="!data.confirmations?.rows.length" description="暂无确认记录" />
        <NDataTable
          v-else
          :data="data.confirmations?.rows ?? []"
          :columns="confirmationColumns"
          :row-key="rowKey"
          :bordered="false"
          :scroll-x="520"
        />
        <p v-if="data.confirmations && data.confirmations.total > data.confirmations.rows.length">
          此处展示最近 {{ data.confirmations.pageSize }} 条，查看该会员确认账本可浏览全部记录。
        </p>
      </NCard>
    </template>
  </main>
</template>
<style scoped>
h2 {
  font-size: 20px;
}
h2,
p {
  overflow-wrap: anywhere;
}
</style>
