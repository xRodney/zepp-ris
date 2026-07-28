import * as hmUI from "@zos/ui";
import { Geolocation } from "@zos/sensor";
import { BasePage } from "@zeppos/zml/base-page";
import {
  TITLE_TEXT,
  DEBUG_TEXT,
  LIST_AREA,
  ROW_STYLE,
} from "zosLoader:./index.[pf].layout.js";

const GPS_TIMEOUT_MS = 8000;
const GPS_DIAG_INTERVAL_MS = 1000;

function renderRows(stops) {
  const widgets = [];
  let y = LIST_AREA.y;

  stops.forEach((stop) => {
    widgets.push(
      hmUI.createWidget(hmUI.widget.TEXT, {
        x: ROW_STYLE.sideInset,
        y,
        w: LIST_AREA.w - ROW_STYLE.sideInset * 2,
        h: ROW_STYLE.headerHeight,
        text: `${stop.name}  ${stop.distanceMeters} m`,
        text_size: 26,
        color: ROW_STYLE.stopNameColor,
        align_h: hmUI.align.LEFT,
        align_v: hmUI.align.CENTER_V,
      })
    );
    y += ROW_STYLE.headerHeight + ROW_STYLE.rowSpacing;

    stop.departures.forEach((dep) => {
      widgets.push(
        hmUI.createWidget(hmUI.widget.FILL_RECT, {
          x: LIST_AREA.x,
          y,
          w: LIST_AREA.w,
          h: ROW_STYLE.rowHeight,
          color: ROW_STYLE.cardBgColor,
        })
      );
      widgets.push(
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: ROW_STYLE.sideInset,
          y,
          w: LIST_AREA.w - ROW_STYLE.sideInset * 2,
          h: ROW_STYLE.rowHeight,
          text: `${dep.line}   ${dep.direction}`,
          text_size: 24,
          color: ROW_STYLE.directionColor,
          align_h: hmUI.align.LEFT,
          align_v: hmUI.align.CENTER_V,
        })
      );
      widgets.push(
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: LIST_AREA.x,
          y,
          w: LIST_AREA.w - ROW_STYLE.sideInset,
          h: ROW_STYLE.rowHeight,
          text: dep.eta,
          text_size: 24,
          color: ROW_STYLE.etaColor,
          align_h: hmUI.align.RIGHT,
          align_v: hmUI.align.CENTER_V,
        })
      );

      y += ROW_STYLE.rowHeight + ROW_STYLE.rowSpacing;
    });
  });

  return widgets;
}

Page(
  BasePage({
    state: {
      rowWidgets: [],
      geolocation: null,
      hasFix: false,
      gpsDiagTimer: null,
    },
    build() {
      hmUI.createWidget(hmUI.widget.TEXT, TITLE_TEXT);
      this.showDebug("locating...");
      this.locate();
    },
    locate() {
      const geo = new Geolocation();
      this.state.geolocation = geo;

      const isUsable = (lat, lon) =>
        Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);

      // Status 'A' means an accurate fix, but a 'V' reading can still carry a usable
      // last-known/coarse position — use whichever coordinates look real, regardless of status.
      // Keeps listening for the page's whole lifetime, refreshing departures on every update
      // so the list stays current as the wearer moves (not just a one-shot fix).
      const tryUseFix = () => {
        const lat = geo.getLatitude();
        const lon = geo.getLongitude();
        if (!isUsable(lat, lon)) return false;
        this.state.hasFix = true;
        if (this.state.gpsDiagTimer) {
          clearInterval(this.state.gpsDiagTimer);
          this.state.gpsDiagTimer = null;
        }
        this.fetchDepartures({ lat, lon });
        return true;
      };

      geo.onChange(() => {
        tryUseFix();
      });
      geo.start();

      // Raw sensor readout on screen so we can see exactly what the sensor reports
      // (enabled/status/coordinates) without relying on logs.
      this.state.gpsDiagTimer = setInterval(() => {
        if (this.state.hasFix) return;
        this.showDebug(
          `en=${geo.getEnabled()} st=${geo.getStatus()} lat=${geo.getLatitude()} lon=${geo.getLongitude()}`
        );
      }, GPS_DIAG_INTERVAL_MS);

      setTimeout(() => {
        if (this.state.hasFix) return; // already got and used a fix via onChange
        // Try once more directly in case a fix landed without firing onChange, then
        // show something now (default location) — the diagnostic interval and onChange
        // keep running/listening so we can see the raw sensor state and react if a fix lands late.
        if (!tryUseFix()) {
          this.fetchDepartures(null);
        }
      }, GPS_TIMEOUT_MS);
    },
    fetchDepartures(coords) {
      this.request({
        method: "GET_DEPARTURES",
        lat: coords ? coords.lat : undefined,
        lon: coords ? coords.lon : undefined,
      })
        .then((data) => {
          const { stops = [], debug = "" } = data;
          this.showDebug(debug);
          this.safeRender(stops);
        })
        .catch((err) => {
          this.showDebug(`request failed: ${err}`);
          this.safeRender([]);
        });
    },
    showDebug(text) {
      if (this.state.debugWidget) {
        this.state.debugWidget.setProperty(hmUI.prop.TEXT, text);
      } else {
        this.state.debugWidget = hmUI.createWidget(hmUI.widget.TEXT, {
          ...DEBUG_TEXT,
          text,
        });
      }
    },
    safeRender(stops) {
      try {
        this.state.rowWidgets.forEach((widget) => hmUI.deleteWidget(widget));
        this.state.rowWidgets = renderRows(stops);
      } catch (err) {
        this.showDebug(`render failed: ${err}`);
      }
    },
    onDestroy() {
      this.state.rowWidgets = [];
      this.state.debugWidget = null;
      if (this.state.gpsDiagTimer) {
        clearInterval(this.state.gpsDiagTimer);
        this.state.gpsDiagTimer = null;
      }
      if (this.state.geolocation) {
        this.state.geolocation.stop();
      }
    },
  })
);
