<script setup lang="ts">
import { onMounted, computed } from 'vue'
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { useDocumentsStore } from './stores/documents'

const store = useDocumentsStore()
const md = new MarkdownIt()

onMounted(() => {
  store.init()
})

const selectedFileContent = computed(() => {
  const file = store.selectedFile()
  if (!file) return ''
  const html = md.render(file.content)
  return DOMPurify.sanitize(html)
})
</script>

<template>
  <h1>Markdown Viewer</h1>
  <ul>
    <li
      v-for="file in store.files"
      :key="file.id"
      @click="store.selectFile(file.id)"
      :style="{
        backgroundColor: store.selectedFileId === file.id ? '#e0e0e0' : 'transparent'
      }"
    >
      {{ file.name }}
    </li>
  </ul>
  <div
    v-if="selectedFileContent"
    class="markdown-content"
    v-html="selectedFileContent"
  ></div>
</template>
