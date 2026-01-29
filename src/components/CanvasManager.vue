<template>
  <div class="p-4 space-y-6">
    <!-- Canvas wrapper -->
    <div class="w-full flex justify-center">
      <!-- Menu toggle button -->
      <button
        class="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition"
        @click="toggleMenu"
      >
        <span v-if="!menuOpen">☰</span>
        <span v-else>✕</span>
      </button>

      <div class="relative bg-white" :style="canvasStyle">
        <!-- Image -->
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

        <!-- Loading overlay -->
        <div
          v-if="loading"
          class="absolute inset-0 bg-gray-400 bg-opacity-50 flex items-center justify-center"
        >
          <span class="loader">Loading...</span>
        </div>
      </div>
    </div>

    <!-- Menu overlay -->
    <div
      v-if="menuOpen"
      class="absolute inset-0 z-10 flex items-center justify-center"
    >
      <div class="menu-panel">
        <!-- FORM START -->
        <div class="space-y-4 max-w-xl mx-auto">
          <div class="menu-group">
            <label>Screen Size:</label>
            <div class="menu-readonly">
              {{ screen.width }} × {{ screen.height }}
            </div>
          </div>

          <div class="menu-group">
            <label>Image Position:</label>
            <div class="flex items-center gap-2 w-full">
              <input
                type="number"
                v-model.number="image.x_pos"
                @blur="updatePosition"
                class="menu-input flex-1"
              />
              <span class="menu-separator">×</span>
              <input
                type="number"
                v-model.number="image.y_pos"
                @blur="updatePosition"
                class="menu-input flex-1"
              />
            </div>
          </div>

          <div class="menu-group">
            <label>Image Size:</label>
            <div class="flex items-center gap-2">
              <input
                type="number"
                v-model.number="image.width"
                @blur="updateSize"
                class="menu-input flex-1"
              />
              <span class="menu-separator">×</span>
              <input
                type="number"
                v-model.number="image.height"
                @blur="updateSize"
                class="menu-input flex-1"
              />
            </div>

            <button class="menu-button w-full" @click="resetSize">Reset</button>
          </div>

          <div class="menu-group">
            <label>Image Index:</label>
            <input
              type="number"
              v-model.number="imageIndex"
              @blur="updateIndex"
              class="menu-input"
            />
          </div>

          <div class="menu-group">
            <label>FPS:</label>
            <input
              type="number"
              v-model.number="fps"
              @blur="updateFps"
              class="menu-input"
              step="0.1"
            />
          </div>

          <div class="menu-group">
            <button class="menu-button w-full" @click="toggleTick">
              Toggle Tick
            </button>
          </div>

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

            <!-- Button -->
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

            <p
              v-if="filesToUpload.length"
              class="text-xs opacity-60 text-center"
            >
              {{ filesToUpload.length }} Datei(en) ausgewählt
            </p>
            <button
              type="button"
              class="menu-button menu-button-primary w-full mt-3"
              :disabled="!filesToUpload.length || loading"
              @click="uploadImages"
            >
              Upload starten
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, computed, onBeforeUnmount } from "vue";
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

const margin = 32; // nice margin to screen border (px)
const containerWidth = ref(window.innerWidth);

const scale = computed(() => {
  return (containerWidth.value - margin * 2) / screen.width;
});

const menuOpen = ref(false);

function toggleMenu() {
  menuOpen.value = !menuOpen.value;
}

const canvasStyle = computed<CSSProperties>(() => ({
  width: `${screen.width * scale.value}px`,
  height: `${screen.height * scale.value}px`,
  border: "1px solid black",
}));

const imageStyle = computed<CSSProperties>(() => ({
  left: image.x_pos * scale.value + "px",
  top: image.y_pos * scale.value + "px",
  width: image.width * scale.value + "px",
  height: image.height * scale.value + "px",
}));

const filesToUpload = ref<File[]>([]);

const fileInput = ref<HTMLInputElement | null>(null);

const previewUrls = new Map<File, string>();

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

function updateContainerWidth() {
  containerWidth.value = window.innerWidth;
}

onMounted(async () => {
  window.addEventListener("resize", updateContainerWidth);
  updateContainerWidth();
  await fetchData();
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateContainerWidth);
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
});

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
}

// Dragging
function startDrag(e: MouseEvent) {
  dragging.value = true;
  dragStart.x = e.clientX / scale.value - image.x_pos;
  dragStart.y = e.clientY / scale.value - image.y_pos;
  window.addEventListener("mousemove", onDrag);
  window.addEventListener("mouseup", stopDrag);
}

function onDrag(e: MouseEvent) {
  image.x_pos = Math.round(
    Math.min(
      Math.max(e.clientX / scale.value - dragStart.x, 0),
      screen.width - image.width,
    ),
  );
  image.y_pos = Math.round(
    Math.min(
      Math.max(e.clientY / scale.value - dragStart.y, 0),
      screen.height - image.height,
    ),
  );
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
  const deltaX = (e.clientX - sizeStart.mouseX) / scale.value;
  const deltaY = (e.clientY - sizeStart.mouseY) / scale.value;

  image.width = Math.round(
    Math.min(
      Math.max(sizeStart.width + deltaX, 10),
      screen.width - image.x_pos,
    ),
  );
  image.height = Math.round(
    Math.min(
      Math.max(sizeStart.height + deltaY, 10),
      screen.height - image.y_pos,
    ),
  );
}

async function stopResize() {
  resizing.value = false;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  await updateSize();
}

// API updates
async function updatePosition() {
  image.x_pos = Math.round(image.x_pos);
  image.y_pos = Math.round(image.y_pos);
  if (image.x_pos === lastImage.x_pos && image.y_pos === lastImage.y_pos)
    return;
  loading.value = true;
  try {
    await api.post("/move_image", { x_pos: image.x_pos, y_pos: image.y_pos });
    lastImage.x_pos = image.x_pos;
    lastImage.y_pos = image.y_pos;
  } finally {
    loading.value = false;
  }
}
async function updateSize() {
  image.width = Math.round(image.width);
  image.height = Math.round(image.height);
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
  menuOpen.value = false;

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
