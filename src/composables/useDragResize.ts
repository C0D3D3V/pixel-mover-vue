import { reactive } from "vue";

export function useDragResize(
  props: any,
  onMoveEnd: () => void,
  onResizeEnd: () => void,
) {
  const dragStart = reactive({ x: 0, y: 0 });
  const sizeStart = reactive({ width: 0, height: 0, mouseX: 0, mouseY: 0 });

  function startDrag(e: MouseEvent) {
    dragStart.x = e.clientX / props.scale - props.image.x_pos;
    dragStart.y = e.clientY / props.scale - props.image.y_pos;
    window.addEventListener("mousemove", onDrag);
    window.addEventListener("mouseup", stopDrag);
  }

  function onDrag(e: MouseEvent) {
    props.image.x_pos = Math.round(
      Math.min(
        Math.max(e.clientX / props.scale - dragStart.x, 0),
        props.screen.width - props.image.width,
      ),
    );
    props.image.y_pos = Math.round(
      Math.min(
        Math.max(e.clientY / props.scale - dragStart.y, 0),
        props.screen.height - props.image.height,
      ),
    );
  }

  function stopDrag() {
    window.removeEventListener("mousemove", onDrag);
    window.removeEventListener("mouseup", stopDrag);
    onMoveEnd();
  }

  function startResize(e: MouseEvent) {
    sizeStart.width = props.image.width;
    sizeStart.height = props.image.height;
    sizeStart.mouseX = e.clientX;
    sizeStart.mouseY = e.clientY;
    window.addEventListener("mousemove", onResize);
    window.addEventListener("mouseup", stopResize);
  }

  function onResize(e: MouseEvent) {
    props.image.width = Math.round(
      Math.min(
        Math.max(
          sizeStart.width + (e.clientX - sizeStart.mouseX) / props.scale,
          10,
        ),
        props.screen.width - props.image.x_pos,
      ),
    );
    props.image.height = Math.round(
      Math.min(
        Math.max(
          sizeStart.height + (e.clientY - sizeStart.mouseY) / props.scale,
          10,
        ),
        props.screen.height - props.image.y_pos,
      ),
    );
  }

  function stopResize() {
    window.removeEventListener("mousemove", onResize);
    window.removeEventListener("mouseup", stopResize);
    onResizeEnd();
  }

  return { startDrag, startResize };
}
