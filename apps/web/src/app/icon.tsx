import {
  MANIFEST_ICON_SIZES,
  type ManifestIconSize,
} from "@/shared/constants/appMetadata";
import { renderAppIcon } from "@/features/core/pwa/utils/renderAppIcon";

interface IIconProps {
  id: Promise<string | number>;
}

export function generateImageMetadata() {
  return MANIFEST_ICON_SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

function toIconSize(id: string | number): ManifestIconSize {
  const size = Number(id);
  return MANIFEST_ICON_SIZES.find((iconSize) => iconSize === size) ?? 512;
}

const Icon = async ({ id }: IIconProps) => {
  return renderAppIcon(toIconSize(await id));
};

export default Icon;
