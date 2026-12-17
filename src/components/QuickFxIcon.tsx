import React from "react";
import { Platform } from "react-native";

interface QuickFxIconProps {
  size?: number;
  color: string;
}

const GLOBE_AND_FX_PATHS = [
  // Globe equator + meridian curves
  "M 7.4 12 H 16.6",
  "M 12 7.4 C 13.5 8.8 13.5 15.2 12 16.6",
  "M 12 7.4 C 10.5 8.8 10.5 15.2 12 16.6",
  // Top clockwise exchange arc + arrowhead
  "M 7.5 4.0 A 9.2 9.2 0 0 1 21.0 10.2",
  "M 18.8 9.2 L 21.0 10.4 L 21.7 7.9",
  // Bottom clockwise exchange arc + arrowhead
  "M 16.5 20.0 A 9.2 9.2 0 0 1 3.0 13.8",
  "M 5.2 14.8 L 3.0 13.6 L 2.3 16.1",
  // Mini $ top-left
  "M 4.1 2.7 V 7.5",
  "M 5.2 3.7 C 5.2 3.0 3.0 3.0 3.0 4.0 C 3.0 4.9 5.2 4.9 5.2 5.9 C 5.2 6.8 3.0 6.8 3.0 6.0",
  // Mini € bottom-right
  "M 21.1 17.3 A 1.8 1.8 0 1 0 21.1 20.3",
  "M 18.0 18.4 H 20.2",
  "M 18.0 19.3 H 20.0",
];

// Custom globe + circular currency-exchange vector icon matching CategoryIcon's Web/native SVG split.
export function QuickFxIcon({ size = 16, color }: QuickFxIconProps) {
  if (Platform.OS === "web") {
    return React.createElement(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        "data-icon": "quick-fx",
      },
      React.createElement("circle", {
        cx: 12,
        cy: 12,
        r: 4.6,
        stroke: color,
        strokeWidth: 1.75,
      }),
      ...GLOBE_AND_FX_PATHS.map((d, i) =>
        React.createElement("path", {
          key: i,
          d,
          stroke: color,
          strokeWidth: i >= 7 ? 1.5 : 1.75,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        }),
      ),
    );
  }

  const { default: Svg, Circle, Path } =
    require("react-native-svg") as typeof import("react-native-svg");
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle
        cx={12}
        cy={12}
        r={4.6}
        stroke={color}
        strokeWidth={1.75}
      />
      {GLOBE_AND_FX_PATHS.map((d, i) => (
        <Path
          key={i}
          d={d}
          stroke={color}
          strokeWidth={i >= 7 ? 1.5 : 1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
