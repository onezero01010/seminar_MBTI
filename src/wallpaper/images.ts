import walkUrl from "../assets/wallpaper-walk.jpg";
import type { TemplateId } from "./options";

/** 코드로 그리지 않고 그림 파일(1080×1920)을 배경으로 쓰는 템플릿 */
const imageUrls: Partial<Record<TemplateId, string>> = {
  walk: walkUrl,
};

const loaded = new Map<TemplateId, HTMLImageElement>();
const loading = new Map<TemplateId, Promise<void>>();

export function isImageTemplate(template: TemplateId) {
  return template in imageUrls;
}

/** 이미 불러온 그림. 아직이면 undefined. */
export function getTemplateImage(template: TemplateId) {
  return loaded.get(template);
}

/** 템플릿 그림을 한 번만 불러온다. 실패하면 다음에 다시 시도한다. */
export function ensureTemplateImage(template: TemplateId): Promise<void> {
  const url = imageUrls[template];
  if (!url) return Promise.resolve();
  let promise = loading.get(template);
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        loaded.set(template, image);
        resolve();
      };
      image.onerror = () => {
        loading.delete(template);
        reject(new Error("template image failed to load"));
      };
      image.src = url;
    });
    loading.set(template, promise);
  }
  return promise;
}
