<template>
  <div
    v-if="menuOpen"
    class="absolute inset-0 z-10 flex items-center justify-center"
  >
    <div class="menu-panel space-y-4 max-w-xl mx-auto">
      <!-- Screen Size -->
      <div class="menu-group">
        <label>Screen Size:</label>
        <div class="menu-readonly">
          {{ screen.width }} × {{ screen.height }}
        </div>
      </div>

      <!-- Image Position -->
      <div class="menu-group">
        <label>Image Position:</label>
        <div class="flex items-center gap-2 w-full">
          <input
            type="number"
            v-model.number="image.x_pos"
            @blur="$emit('update-position')"
            class="menu-input flex-1"
          />
          <span class="menu-separator">×</span>
          <input
            type="number"
            v-model.number="image.y_pos"
            @blur="$emit('update-position')"
            class="menu-input flex-1"
          />
        </div>
      </div>

      <!-- Image Size -->
      <div class="menu-group">
        <label>Image Size:</label>
        <div class="flex items-center gap-2">
          <input
            type="number"
            v-model.number="image.width"
            @blur="$emit('update-size')"
            class="menu-input flex-1"
          />
          <span class="menu-separator">×</span>
          <input
            type="number"
            v-model.number="image.height"
            @blur="$emit('update-size')"
            class="menu-input flex-1"
          />
        </div>
        <button class="menu-button w-full" @click="$emit('reset-size')">
          Reset
        </button>
      </div>

      <!-- Image Index -->
      <div class="menu-group">
        <label>Image Index:</label>
        <input
          type="number"
          v-model.number="imageIndex"
          @blur="$emit('update-index')"
          class="menu-input"
        />
      </div>

      <!-- FPS -->
      <div class="menu-group">
        <label>FPS:</label>
        <input
          type="number"
          v-model.number="fps"
          @blur="$emit('update-fps')"
          class="menu-input"
          step="0.1"
        />
      </div>

      <!-- Toggle Tick -->
      <div class="menu-group">
        <button class="menu-button w-full" @click="$emit('toggle-tick')">
          Toggle Tick
        </button>
      </div>

      <!-- Image Upload -->
      <ImageUpload :loading="loading" @upload="upload" />
    </div>
  </div>
</template>

<script setup lang="ts">
import ImageUpload from "./ImageUpload.vue";
import type { ImageInfo } from "@/types/image";

const props = defineProps<{
  menuOpen: boolean;
  screen: { width: number; height: number };
  loading: boolean;
}>();

const image = defineModel<ImageInfo>("image", {
  required: true,
});

const fps = defineModel<number>("fps", {
  required: true,
});

const imageIndex = defineModel<number>("imageIndex", {
  required: true,
});

const emit = defineEmits<{
  "update-position": [];
  "update-size": [];
  "reset-size": [];
  "update-index": [];
  "update-fps": [];
  "toggle-tick": [];
  upload: [files: File[]];
}>();

function upload(files: File[]) {
  emit("upload", files);
}
</script>
