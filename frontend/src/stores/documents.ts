import { defineStore } from 'pinia'
import { ref } from 'vue'
import { socket } from '../socket'

interface MarkdownFile {
  id: string
  name: string
  path: string
  content: string
}

export const useDocumentsStore = defineStore('documents', () => {
  const files = ref<MarkdownFile[]>([])
  const selectedFileId = ref<string | null>(null)

  const init = () => {
    socket.on('files:initial', (initialFiles: MarkdownFile[]) => {
      files.value = initialFiles
      if (initialFiles.length > 0) {
        selectedFileId.value = initialFiles[0].id
      }
    })

    socket.on('file:added', (file: MarkdownFile) => {
      files.value.push(file)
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

  const selectedFile = () => {
    return files.value.find((f) => f.id === selectedFileId.value)
  }

  return {
    files,
    selectedFileId,
    init,
    selectFile,
    selectedFile,
  }
})
