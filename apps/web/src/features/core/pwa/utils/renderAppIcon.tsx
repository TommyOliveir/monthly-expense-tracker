import type { CSSProperties } from "react";
import { ImageResponse } from "next/og";
import { APP_COLORS } from "@/shared/theme/colors";

interface IPoint {
  x: number;
  y: number;
}

/** A rounded bar from `from` to `to`, its ends capped past both points. */
function barBetween(
  from: IPoint,
  to: IPoint,
  thickness: number,
): CSSProperties {
  const length = Math.hypot(to.x - from.x, to.y - from.y) + thickness;
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return {
    position: "absolute",
    width: length,
    height: thickness,
    left: (from.x + to.x) / 2 - length / 2,
    top: (from.y + to.y) / 2 - thickness / 2,
    borderRadius: thickness * 0.3,
    background: APP_COLORS.background,
    transform: `rotate(${angle}deg)`,
  };
}

/**
 * Brand mark: a teal "kwarta" (money) coin with a K, on the cream background.
 * The background is full-bleed and the coin stays inside the central 60%, so
 * the same image works as a regular icon, an Apple touch icon and a maskable icon.
 */
export function renderAppIcon(size: number): ImageResponse {
  const coinSize = Math.round(size * 0.58);
  const ringWidth = Math.max(2, Math.round(size * 0.03));
  const innerRingSize = Math.round(coinSize * 0.76);
  const innerRingWidth = Math.max(1, Math.round(size * 0.012));
  // The K, drawn instead of typed: the bundled OG font has no bold weight.
  const letterHeight = coinSize * 0.44;
  const letterWidth = letterHeight * 0.74;
  const stroke = coinSize * 0.12;
  const joint = { x: stroke * 0.9, y: letterHeight / 2 };

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: APP_COLORS.background,
      }}
    >
      <div
        style={{
          width: coinSize,
          height: coinSize,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          background: APP_COLORS.brand,
          border: `${ringWidth}px solid ${APP_COLORS.brandDeep}`,
        }}
      >
        <div
          style={{
            width: innerRingSize,
            height: innerRingSize,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "50%",
            border: `${innerRingWidth}px solid rgba(250, 245, 236, 0.45)`,
          }}
        >
          <div
            style={{
              position: "relative",
              display: "flex",
              width: letterWidth,
              height: letterHeight,
              // Optical centering: the arms make the K look left-heavy.
              marginLeft: stroke * 0.25,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: stroke,
                height: letterHeight,
                borderRadius: stroke * 0.3,
                background: APP_COLORS.background,
              }}
            />
            <div
              style={barBetween(
                joint,
                { x: letterWidth - stroke / 2, y: stroke / 2 },
                stroke,
              )}
            />
            <div
              style={barBetween(
                joint,
                { x: letterWidth - stroke / 2, y: letterHeight - stroke / 2 },
                stroke,
              )}
            />
          </div>
        </div>
      </div>
    </div>,
    { width: size, height: size },
  );
}
