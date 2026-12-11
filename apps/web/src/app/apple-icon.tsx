import { renderAppIcon } from "@/features/core/pwa/utils/renderAppIcon";

// iOS home-screen icon. iOS rounds the corners itself and fills transparency with black.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const AppleIcon = () => {
  return renderAppIcon(size.width);
};

export default AppleIcon;
