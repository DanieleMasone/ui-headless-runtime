<script setup>
import { withBase } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
</script>

<template>
  <DefaultTheme.Layout>
    <template #not-found>
      <main class="not-found">
        <h1>Page not found</h1>
        <a :href="withBase('/')">Return to documentation</a>
      </main>
    </template>
  </DefaultTheme.Layout>
</template>
