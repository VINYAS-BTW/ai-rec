"use client";

import Gallery from "./Gallery";
import Picker from "./Picker";
import Plaza from "./Plaza";
import Scene from "./Scene";
import Shelf from "./Shelf";
import Station from "./Station";

/** How the camera sees each station. */
const VIEWS = {
  plaza: { fit: [14, 7.6], from: [0, 0.42, 1] },
  gallery: { fit: [8.6, 10], from: [0, 0.3, 1] },
  picker: { fit: [10.4, 8.6], from: [0, 0.62, 1] },
  shelf: { fit: [10, 9], from: [0, 0.45, 1] },
};

/** The 3D side of the app: one station per step, on one stage. */
export default function Stage({ station, label, plaza, gallery, picker, shelf, className }) {
  return (
    <Scene label={label} view={VIEWS[station]} className={className}>
      <Station active={station === "plaza"}>
        <Plaza {...plaza} />
      </Station>
      <Station active={station === "gallery"}>
        <Gallery {...gallery} />
      </Station>
      <Station active={station === "picker"}>
        <Picker {...picker} />
      </Station>
      <Station active={station === "shelf"}>
        <Shelf {...shelf} />
      </Station>
    </Scene>
  );
}
