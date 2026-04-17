<script setup lang="ts">
import { onMounted, computed, ref, watch } from 'vue'
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { useDocumentsStore, type SortBy } from './stores/documents'

const store = useDocumentsStore()
const md = new MarkdownIt()

const SIDEBAR_COLLAPSED_KEY = 'sidebar_collapsed'
const sidebarCollapsed = ref<boolean>(() => {
  const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
  return saved ? JSON.parse(saved) : false
})

watch(sidebarCollapsed, (newValue) => {
  localStorage.setItem(SIDEBAR_COLLAPSED_KEY, JSON.stringify(newValue))
})

onMounted(() => {
  store.init()
})

const removeMdExtension = (name: string) => {
  return name.replace(/\.md$/, '')
}

const selectedFileContent = computed(() => {
  const file = store.selectedFile()
  if (!file) return ''
  const html = md.render(file.content)
  return DOMPurify.sanitize(html)
})
</script>

<template>
  <div class="app-container">
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed }">
      <button class="toggle-btn" @click="sidebarCollapsed = !sidebarCollapsed">
        {{ sidebarCollapsed ? '→' : '←' }}
      </button>
      <div v-if="!sidebarCollapsed" class="sidebar-content">
        <h2 class="sidebar-title">Posts</h2>
        <div class="sort-selector">
          <label>
            <input
              type="radio"
              v-model="store.sortBy"
              value="name"
              @change="store.setSortBy('name')"
            />
            By Name
          </label>
          <label>
            <input
              type="radio"
              v-model="store.sortBy"
              value="date"
              @change="store.setSortBy('date')"
            />
            By Date
          </label>
        </div>
        <ul class="file-list">
          <li
            v-for="file in store.sortedFiles"
            :key="file.id"
            class="file-item"
            @click="store.selectFile(file.id)"
            :class="{ active: store.selectedFileId === file.id }"
          >
            <div class="file-item-title">{{ file.frontmatter.title || removeMdExtension(file.name) }}</div>
            <div class="file-item-meta">
              <span class="file-item-date">{{ new Date(file.mtimeMs).toLocaleDateString() }}</span>
              <span v-if="file.frontmatter.author" class="file-item-author">{{ file.frontmatter.author }}</span>
            </div>
          </li>
        </ul>
      </div>
    </aside>
    <main class="main-content">
      <div class="app-info">Markdown Viewer ({{ store.appCommitHash }}) by <a href="https://gitee.com/yeyuan98/markdown-viewer" target="_blank">yeyuan98</a></div>
      <template v-if="store.selectedFile()">
        <div class="post-meta">
          <span v-if="store.selectedFile()?.frontmatter.author">{{ store.selectedFile()?.frontmatter.author }} </span>
          {{ new Date(store.selectedFile()?.mtimeMs || 0).toLocaleDateString() }}
        </div>
        <div
          v-if="selectedFileContent"
          class="markdown-content"
          v-html="selectedFileContent"
        ></div>
      </template>
    </main>
  </div>
</template>
