import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { socket } from '../socket'

interface MarkdownFile {
  id: string
  name: string
  path: string
  content: string
  mtimeMs: number
  frontmatter: {
    title?: string
    author?: string
    [key: string]: unknown
  }
}

export type SortBy = 'name' | 'date'

export const useDocumentsStore = defineStore('documents', () => {
  const files = ref<MarkdownFile[]>([])
  const selectedFileId = ref<string | null>(null)
  const sortBy = ref<SortBy>('name')
  const appCommitHash = ref<string>('')

  const sortedFiles = computed(() => {
    return [...files.value].sort((a, b) => {
      if (sortBy.value === 'name') {
        return a.name.localeCompare(b.name)
      } else {
        return b.mtimeMs - a.mtimeMs
      }
    })
  })

  const setSortBy = (newSortBy: SortBy) => {
    sortBy.value = newSortBy
  }

  const init = () => {
    socket.on('app:info', (info: { commitHash: string }) => {
      appCommitHash.value = info.commitHash
    })

    socket.on('files:initial', (initialFiles: MarkdownFile[]) => {
      files.value = initialFiles
      if (initialFiles.length > 0) {
        selectedFileId.value = initialFiles[0].id
      }
    })

    socket.on('file:added', (file: MarkdownFile) => {
      const existingIndex = files.value.findIndex((f) => f.id === file.id)
      if (existingIndex === -1) {
        files.value.push(file)
      }
    })

    socket.on('file:changed', (file: MarkdownFile) => {
      const index = files.value.findIndex((f) => f.id === file.id)
      if (index !== -1) {
        files.value[index] = file
      }
    })

    socket.on('file:removed', ({ id }: { id: string }) => {
      files.value = files.value.filter((f) => f.id !== id)
      if (selectedFileId.value === id) {
        selectedFileId.value = files.value.length > 0 ? files.value[0].id : null
      }
    })
  }

  const selectFile = (id: string) => {
    selectedFileId.value = id
  }

  const selectedFile = computed(() => {
    return files.value.find((f) => f.id === selectedFileId.value) ?? null
  })

  return {
    files,
    selectedFileId,
    sortBy,
    sortedFiles,
    setSortBy,
    init,
    selectFile,
    selectedFile,
    appCommitHash,
  }
})
