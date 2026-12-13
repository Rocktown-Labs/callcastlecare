import type { ImageSource } from "expo-image";

import type { ServiceId } from "@/lib/catalog";

import laundryImage from "../../assets/images/laundry-pickup-van.png";
import lawnImage from "../../assets/images/lawn-care-rider-night.png";
import windowImage from "../../assets/images/window-washing-hero.png";

export { default as heroImage } from "../../assets/images/hero-workers-bg.jpg";
export { default as logoImage } from "../../assets/images/logo.png";

export const serviceImages: Record<ServiceId, ImageSource | number> = {
  laundry: laundryImage,
  lawncare: lawnImage,
  "window-washing": windowImage,
};
