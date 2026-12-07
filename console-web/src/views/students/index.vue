<script setup lang="ts">
import { useAuthStore } from '@/store/modules/auth';
import LearningOverview from '@/features/reports/components/learning-overview.vue';

const auth = useAuthStore();
</script>

<template>
  <main class="console-page list-page">
    <header>
      <h1>{{ auth.profile?.role === 'Parent' ? '我的孩子' : '学生档案' }}</h1>
    </header>
    <LearningOverview />
  </main>
</template>
