import { reactive, ref } from "vue";
import api from "../axios";

interface Screen {
  width: number;
  height: number;
}

interface ImageData {
  x_pos: number;
  y_pos: number;
  width: number;
  height: number;
}

export function useImageApi({
  screen,
  image,
  imageIndex,
  fps,
  loading,
}: {
  screen: Screen;
  image: ImageData;
  imageIndex: { value: number };
  fps: { value: number };
  loading: { value: boolean };
}) {
  // last known values, for skipping unnecessary update
  const lastImage = reactive({ ...image });
  const lastImageIndex = ref(imageIndex.value);
  const lastFps = ref(fps.value);

  // --- Fetch Initial Data ---
  async function fetchData() {
    loading.value = true;
    try {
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

      lastImage.x_pos = image.x_pos;
      lastImage.y_pos = image.y_pos;
      lastImage.width = image.width;
      lastImage.height = image.height;

      screen.width = screenRes.data.width;
      screen.height = screenRes.data.height;

      fps.value = fpsRes.data.fps;
      lastFps.value = fps.value;
    } finally {
      loading.value = false;
    }
  }

  // --- Update Position ---
  async function updatePosition() {
    image.x_pos = Math.round(image.x_pos);
    image.y_pos = Math.round(image.y_pos);
    if (image.x_pos === lastImage.x_pos && image.y_pos === lastImage.y_pos)
      return;

    loading.value = true;
    try {
      await api.post("/move_image", {
        x_pos: image.x_pos,
        y_pos: image.y_pos,
      });
      lastImage.x_pos = image.x_pos;
      lastImage.y_pos = image.y_pos;
    } finally {
      loading.value = false;
    }
  }

  // --- Update Size ---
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

  // --- Update Frame Index ---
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

  // --- Update FPS ---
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

  // --- Toggle Frame Tick ---
  async function toggleTick() {
    loading.value = true;
    try {
      await api.post("/toggle_image_tick");
    } finally {
      loading.value = false;
    }
  }

  // --- Upload Images ---
  async function uploadImages(files: File[]) {
    if (!files.length) return;

    loading.value = true;
    try {
      const formData = new FormData();
      for (const file of files) formData.append("images", file);

      await api.post("/update_image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await fetchData();
    } finally {
      loading.value = false;
    }
  }

  return {
    fetchData,
    updatePosition,
    updateSize,
    resetSize,
    updateIndex,
    updateFps,
    toggleTick,
    uploadImages,
  };
}
