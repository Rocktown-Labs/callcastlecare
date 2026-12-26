import type { ImageSource } from "expo-image";

import type { ServiceId } from "@/lib/catalog";

import crewImage from "../../assets/images/hero-workers-bg.jpg";
import laundryImage from "../../assets/images/laundry-pickup-van.png";
import lawnImage from "../../assets/images/lawn-care-rider-night.png";
import windowImage from "../../assets/images/window-washing-tile.png";

export { default as heroImage } from "../../assets/images/hero-workers-bg.jpg";
export { default as logoImage } from "../../assets/images/logo.png";

export const serviceImages: Record<ServiceId, ImageSource | number> = {
  laundry: laundryImage,
  lawncare: lawnImage,
  // No pressure washing photo in the app yet; the crew shot is a stand-in.
  "pressure-washing": crewImage,
  "window-washing": windowImage,
};
