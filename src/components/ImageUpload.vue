<template>
  <div class="menu-group">
    <label>Images</label>

    <!-- Hidden file input -->
    <input
      ref="fileInput"
      type="file"
      multiple
      class="hidden"
      @change="handleFiles"
    />

    <!-- Button to trigger file input -->
    <button class="menu-button w-full" @click="fileInput?.click()">
      Dateien auswählen
    </button>

    <!-- Drop area -->
    <div class="drop-area" @dragover.prevent @drop.prevent="handleDrop">
      <!-- Empty state -->
      <p v-if="!filesToUpload.length" class="drop-placeholder">
        Dateien hier ablegen
      </p>

      <!-- Preview grid -->
      <div v-else class="preview-grid">
        <div
          v-for="(file, index) in filesToUpload"
          :key="file.name + index"
          class="preview-item"
        >
          <!-- Image preview -->
          <img
            v-if="file.type.startsWith('image/')"
            :src="getPreviewUrl(file)"
            class="preview-image"
          />

          <!-- Non-image fallback -->
          <div v-else class="preview-fallback">
            {{ file.name }}
          </div>

          <!-- Remove button -->
          <button class="remove-button" @click.stop="removeFile(index)">
            ✕
          </button>
        </div>
      </div>
    </div>

    <p v-if="filesToUpload.length" class="text-xs opacity-60 text-center">
      {{ filesToUpload.length }} Datei(en) ausgewählt
    </p>

    <button
      type="button"
      class="menu-button menu-button-primary w-full mt-3"
      :disabled="!filesToUpload.length || loading"
      @click="doUpload"
    >
      Upload starten
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from "vue";

const props = defineProps<{
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: "upload", files: File[]): void;
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const filesToUpload = ref<File[]>([]);
const previewUrls = new Map<File, string>();

function handleFiles(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files) filesToUpload.value = Array.from(target.files);
}

function handleDrop(e: DragEvent) {
  if (!e.dataTransfer?.files) return;
  const newFiles = Array.from(e.dataTransfer.files);
  filesToUpload.value.push(...newFiles);
}

function getPreviewUrl(file: File) {
  if (!previewUrls.has(file)) {
    previewUrls.set(file, URL.createObjectURL(file));
  }
  return previewUrls.get(file)!;
}

function removeFile(index: number) {
  const file = filesToUpload.value[index];
  if (!file) return;
  const url = previewUrls.get(file);
  if (url) URL.revokeObjectURL(url);
  previewUrls.delete(file);
  filesToUpload.value.splice(index, 1);
}

function doUpload() {
  emit("upload", filesToUpload.value);
}

onBeforeUnmount(() => {
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
});
</script>
