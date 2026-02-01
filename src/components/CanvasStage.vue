<template>
  <div class="w-full flex justify-center relative">
    <!-- Menu toggle button -->
    <button
      class="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition"
      @click="toggleMenu"
    >
      <span v-if="!menuOpen">☰</span>
      <span v-else>✕</span>
    </button>

    <div class="relative bg-white" :style="canvasStyle">
      <ImageLayer
        v-model:image="image"
        :screen="screen"
        :scale="scale"
        @update-position="$emit('update-position')"
        @update-size="$emit('update-size')"
      />

      <div
        v-if="loading"
        class="absolute inset-0 bg-gray-400/50 flex items-center justify-center"
      >
        <span class="loader">Loading...</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from "vue";
import ImageLayer from "./ImageLayer.vue";
import type { CSSProperties } from "vue";
import type { ImageInfo } from "@/types/image";

const props = defineProps<{
  screen: { width: number; height: number };
  loading: boolean;
}>();
const image = defineModel<ImageInfo>("image", {
  required: true,
});
const menuOpen = defineModel<boolean>("menuOpen", {
  required: true,
});
const emit = defineEmits<{
  "update-position": [];
  "update-size": [];
}>();

const margin = 32;
const containerWidth = ref(window.innerWidth);

const scale = computed(
  () => (containerWidth.value - margin * 2) / props.screen.width,
);

const canvasStyle = computed<CSSProperties>(() => ({
  width: `${props.screen.width * scale.value}px`,
  height: `${props.screen.height * scale.value}px`,
  border: "1px solid black",
}));

function toggleMenu() {
  menuOpen.value = !menuOpen.value;
}

function updateWidth() {
  containerWidth.value = window.innerWidth;
}

onMounted(() => window.addEventListener("resize", updateWidth));
onBeforeUnmount(() => window.removeEventListener("resize", updateWidth));
</script>
