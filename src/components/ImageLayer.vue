<template>
  <div
    class="absolute bg-blue-500 cursor-move"
    :style="style"
    @mousedown="startDrag"
  >
    <div
      class="absolute bottom-0 right-0 w-3 h-3 bg-red-500 cursor-se-resize"
      @mousedown.stop="startResize"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useDragResize } from "@/composables/useDragResize";
import type { CSSProperties } from "vue";
import type { ImageInfo } from "@/types/image";

const props = defineProps<{
  screen: any;
  scale: number;
}>();
const image = defineModel<ImageInfo>("image", {
  required: true,
});

const emit = defineEmits<{
  "update-position": [];
  "update-size": [];
}>();

const style = computed<CSSProperties>(() => ({
  left: image.value.x_pos * props.scale + "px",
  top: image.value.y_pos * props.scale + "px",
  width: image.value.width * props.scale + "px",
  height: image.value.height * props.scale + "px",
}));

const { startDrag, startResize } = useDragResize(
  props,
  () => emit("update-position"),
  () => emit("update-size"),
);
</script>
