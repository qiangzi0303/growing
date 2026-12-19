<script setup>
defineProps({unit:Boolean});
</script>
<template>
 <span class="weak-point-marker" role="img" :aria-label="unit?'本单元有薄弱知识点':'薄弱知识点'" :title="unit?'本单元还有薄弱知识点':'通过费曼复述和应用练习后取消标记'">😞</span>
</template>
<style scoped>
.weak-point-marker{flex:none;font:normal 1.15em/1 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;vertical-align:-.08em;margin-inline-start:.38em}
.weak-point-marker::before{content:"\2060"}
</style>
