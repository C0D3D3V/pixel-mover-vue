<template>
  <div class="flex p-4 gap-4">
    <!-- Canvas area -->
    <div class="relative" :style="canvasStyle">
      <div
        class="absolute bg-blue-500 cursor-move"
        :style="imageStyle"
        @mousedown="startDrag"
      >
        <div
          class="absolute bottom-0 right-0 w-3 h-3 bg-red-500 cursor-se-resize"
          @mousedown.stop="startResize"
        ></div>
      </div>
      <div
        v-if="loading"
        class="relative w-full h-full inset-0 bg-gray-400 bg-opacity-50 flex items-center justify-center"
      >
        <span class="loader">Loading...</span>
      </div>
    </div>

    <!-- Control panel -->
    <div class="flex-1 space-y-4">
      <div>
        <label>Screen Size:</label>
        <input
          type="number"
          v-model.number="screen.width"
          readonly
          class="border p-1 w-20"
        />
        x
        <input
          type="number"
          v-model.number="screen.height"
          readonly
          class="border p-1 w-20"
        />
      </div>

      <div>
        <label>Image Position:</label>
        <input
          type="number"
          v-model.number="image.x_pos"
          @blur="updatePosition"
          class="border p-1 w-20"
        />
        x
        <input
          type="number"
          v-model.number="image.y_pos"
          @blur="updatePosition"
          class="border p-1 w-20"
        />
      </div>

      <div>
        <label>Image Size:</label>
        <input
          type="number"
          v-model.number="image.width"
          @blur="updateSize"
          class="border p-1 w-20"
        />
        x
        <input
          type="number"
          v-model.number="image.height"
          @blur="updateSize"
          class="border p-1 w-20"
        />
        <button class="ml-2 p-1 border" @click="resetSize">Reset</button>
      </div>

      <div>
        <label>Image Index:</label>
        <input
          type="number"
          v-model.number="imageIndex"
          @blur="updateIndex"
          class="border p-1 w-20"
        />
      </div>

      <div>
        <label>FPS:</label>
        <input
          type="number"
          v-model.number="fps"
          @blur="updateFps"
          class="border p-1 w-20"
          step="0.1"
        />
      </div>

      <div>
        <label>Toggle Tick:</label>
        <button class="border p-1" @click="toggleTick">Toggle</button>
      </div>

      <div>
        <form @submit.prevent="uploadImages">
          <label>Upload Images:</label>
          <input type="file" multiple @change="handleFiles" />
          <button type="submit" class="border p-1 mt-2">Upload</button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from "vue";
import type { CSSProperties } from "vue";
import api from "../axios";

const loading = ref(false);
const dragging = ref(false);
const resizing = ref(false);
const dragStart = reactive({ x: 0, y: 0 });
const sizeStart = reactive({ width: 0, height: 0, mouseX: 0, mouseY: 0 });

const screen = reactive({ width: 800, height: 600 });
const image = reactive({ x_pos: 0, y_pos: 0, width: 100, height: 100 });
const lastImage = reactive({
  x_pos: image.x_pos,
  y_pos: image.y_pos,
  width: image.width,
  height: image.height,
});
const imageIndex = ref(0);
const lastImageIndex = ref(imageIndex.value);
const fps = ref(30);
const lastFps = ref(fps.value);

const canvasStyle = reactive<CSSProperties>({
  width: `${screen.width}px`,
  height: `${screen.height}px`,
  border: "1px solid black",
  position: "relative",
});
const imageStyle = reactive<CSSProperties>({
  left: image.x_pos + "px",
  top: image.y_pos + "px",
  width: image.width + "px",
  height: image.height + "px",
  position: "absolute",
});

const filesToUpload = ref<File[]>([]);

function updateCanvasStyle() {
  canvasStyle.width = screen.width + "px";
  canvasStyle.height = screen.height + "px";
}

function updateImageStyle() {
  imageStyle.left = image.x_pos + "px";
  imageStyle.top = image.y_pos + "px";
  imageStyle.width = image.width + "px";
  imageStyle.height = image.height + "px";
}

async function fetchData() {
  const [posRes, sizeRes, screenRes, fpsRes] = await Promise.all([
    api.get("/image_position"),
    api.get("/image_size"),
    api.get("/screen_size"),
    api.get("/fps"),
  ]);
  image.x_pos = posRes.data.x_pos;
  image.y_pos = posRes.data.y_pos;
  image.width = sizeRes.data.width;
  image.height = sizeRes.data.height;
  lastImage.x_pos = posRes.data.x_pos;
  lastImage.y_pos = posRes.data.y_pos;
  lastImage.width = sizeRes.data.width;
  lastImage.height = sizeRes.data.height;
  screen.width = screenRes.data.width;
  screen.height = screenRes.data.height;
  fps.value = fpsRes.data.fps;
  lastFps.value = fpsRes.data.fps;
  updateCanvasStyle();
  updateImageStyle();
}

onMounted(async () => {
  await fetchData();
});

// Dragging
function startDrag(e: MouseEvent) {
  dragging.value = true;
  dragStart.x = e.clientX - image.x_pos;
  dragStart.y = e.clientY - image.y_pos;
  window.addEventListener("mousemove", onDrag);
  window.addEventListener("mouseup", stopDrag);
}
function onDrag(e: MouseEvent) {
  image.x_pos = Math.min(
    Math.max(e.clientX - dragStart.x, 0),
    screen.width - image.width,
  );
  image.y_pos = Math.min(
    Math.max(e.clientY - dragStart.y, 0),
    screen.height - image.height,
  );
  updateImageStyle();
}
async function stopDrag() {
  dragging.value = false;
  window.removeEventListener("mousemove", onDrag);
  window.removeEventListener("mouseup", stopDrag);
  await updatePosition();
}

// Resize
function startResize(e: MouseEvent) {
  resizing.value = true;
  sizeStart.width = image.width;
  sizeStart.height = image.height;
  sizeStart.mouseX = e.clientX;
  sizeStart.mouseY = e.clientY;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
}
function onResize(e: MouseEvent) {
  const deltaX = e.clientX - sizeStart.mouseX;
  const deltaY = e.clientY - sizeStart.mouseY;
  image.width = Math.min(
    Math.max(sizeStart.width + deltaX, 10),
    screen.width - image.x_pos,
  );
  image.height = Math.min(
    Math.max(sizeStart.height + deltaY, 10),
    screen.height - image.y_pos,
  );
  updateImageStyle();
}
async function stopResize() {
  resizing.value = false;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  await updateSize();
}

// API updates
async function updatePosition() {
  if (image.x_pos === lastImage.x_pos && image.y_pos === lastImage.y_pos)
    return;
  loading.value = true;
  try {
    await api.post("/move_image", { x_pos: image.x_pos, y_pos: image.y_pos });
    lastImage.x_pos = image.x_pos;
    lastImage.y_pos = image.y_pos;
    updateImageStyle();
  } finally {
    loading.value = false;
  }
}
async function updateSize() {
  if (image.width === lastImage.width && image.height === lastImage.height)
    return;
  loading.value = true;
  try {
    await api.post("/change_size", {
      width: image.width,
      height: image.height,
    });
    lastImage.width = image.width;
    lastImage.height = image.height;
    updateImageStyle();
  } finally {
    loading.value = false;
  }
}
async function resetSize() {
  loading.value = true;
  try {
    await api.post("/reset_size");
    await fetchData();
  } finally {
    loading.value = false;
  }
}
async function updateIndex() {
  if (imageIndex.value === lastImageIndex.value) return;
  loading.value = true;
  try {
    await api.post("/update_image_index", { index: imageIndex.value });
    lastImageIndex.value = imageIndex.value;
  } finally {
    loading.value = false;
  }
}
async function updateFps() {
  if (fps.value === lastFps.value) return;
  loading.value = true;
  try {
    await api.post("/change_fps", { fps: fps.value });
    lastFps.value = fps.value;
  } finally {
    loading.value = false;
  }
}
async function toggleTick() {
  loading.value = true;
  try {
    await api.post("/toggle_image_tick");
  } finally {
    loading.value = false;
  }
}

// File upload
function handleFiles(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files) {
    filesToUpload.value = Array.from(target.files);
  }
}
async function uploadImages() {
  if (!filesToUpload.value.length) return;
  const formData = new FormData();
  for (const file of filesToUpload.value) formData.append("images", file);
  loading.value = true;
  try {
    await api.post("/update_image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    await fetchData();
  } finally {
    loading.value = false;
  }
}
</script>

<style>
.loader {
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}
</style>
