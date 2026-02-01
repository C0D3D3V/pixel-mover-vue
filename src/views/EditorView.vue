<template>
  <div class="p-4 space-y-6">
    <CanvasStage
      :screen="screen"
      v-model:menuOpen="menuOpen"
      v-model:image="image"
      :loading="loading"
      @update-position="updatePosition"
      @update-size="updateSize"
    />

    <ControlMenu
      :menuOpen="menuOpen"
      :screen="screen"
      v-model:image="image"
      v-model:fps="fps"
      v-model:imageIndex="imageIndex"
      :loading="loading"
      @update-position="updatePosition"
      @update-size="updateSize"
      @update-fps="updateFps"
      @update-index="updateIndex"
      @toggle-tick="toggleTick"
      @reset-size="resetSize"
      @upload="uploadImages"
    />
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from "vue";
import CanvasStage from "@/components/CanvasStage.vue";
import ControlMenu from "@/components/ControlMenu.vue";
import { useImageApi } from "@/composables/useImageApi";

const menuOpen = ref(false);

const screen = reactive({ width: 800, height: 600 });
const image = reactive({ x_pos: 0, y_pos: 0, width: 100, height: 100 });
const imageIndex = ref(0);
const fps = ref(30);
const loading = ref(false);

const {
  fetchData,
  updatePosition,
  updateSize,
  resetSize,
  updateIndex,
  updateFps,
  toggleTick,
  uploadImages,
} = useImageApi({
  screen,
  image,
  imageIndex,
  fps,
  loading,
});

onMounted(fetchData);
</script>
