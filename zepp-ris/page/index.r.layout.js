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

const TITLE_HEIGHT = px(64);
const DEBUG_HEIGHT = px(28);

export const TITLE_TEXT = {
  x: 0,
  y: px(10),
  w: DEVICE_WIDTH,
  h: px(40),
  text: "Nearby Stops",
  text_size: px(32),
  color: TITLE_COLOR,
  align_h: hmUI.align.CENTER_H,
};

export const DEBUG_TEXT = {
  x: 0,
  y: TITLE_HEIGHT,
  w: DEVICE_WIDTH,
  h: DEBUG_HEIGHT,
  text_size: px(18),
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
  sideInset: px(24),
  headerHeight: px(40),
  rowHeight: px(56),
  rowSpacing: px(6),
  stopNameColor: STOP_NAME_COLOR,
  stopDistanceColor: STOP_DISTANCE_COLOR,
  cardBgColor: CARD_BG_COLOR,
  lineColor: LINE_COLOR,
  directionColor: DIRECTION_COLOR,
  etaColor: ETA_COLOR,
};
