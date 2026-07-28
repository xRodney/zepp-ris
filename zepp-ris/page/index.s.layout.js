import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";

import {
  TITLE_COLOR,
  STOP_NAME_COLOR,
  STOP_DISTANCE_COLOR,
  CARD_BG_COLOR,
  LINE_COLOR,
  DIRECTION_COLOR,
  ETA_COLOR,
} from "../utils/config/constants";
import { DEVICE_WIDTH, DEVICE_HEIGHT } from "../utils/config/device";

const TITLE_HEIGHT = px(56);
const DEBUG_HEIGHT = px(24);

export const TITLE_TEXT = {
  x: 0,
  y: px(8),
  w: DEVICE_WIDTH,
  h: px(36),
  text: "Nearby Stops",
  text_size: px(30),
  color: TITLE_COLOR,
  align_h: hmUI.align.CENTER_H,
};

export const DEBUG_TEXT = {
  x: 0,
  y: TITLE_HEIGHT,
  w: DEVICE_WIDTH,
  h: DEBUG_HEIGHT,
  text_size: px(16),
  color: 0xffcc00,
  align_h: hmUI.align.CENTER_H,
  text_style: hmUI.text_style.WRAP,
};

export const LIST_AREA = {
  x: 0,
  y: TITLE_HEIGHT + DEBUG_HEIGHT,
  w: DEVICE_WIDTH,
  h: DEVICE_HEIGHT - TITLE_HEIGHT - DEBUG_HEIGHT,
};

export const ROW_STYLE = {
  sideInset: px(16),
  headerHeight: px(36),
  rowHeight: px(50),
  rowSpacing: px(6),
  stopNameColor: STOP_NAME_COLOR,
  stopDistanceColor: STOP_DISTANCE_COLOR,
  cardBgColor: CARD_BG_COLOR,
  lineColor: LINE_COLOR,
  directionColor: DIRECTION_COLOR,
  etaColor: ETA_COLOR,
};
