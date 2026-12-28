/**
 * The mountain, with weather. The photo stands still. Clouds drift over its sky, held back by
 * a mask of the sky, and mist passes in front of the peak. The styles are in globals.css.
 */
export function Wallpaper() {
  return (
    <div aria-hidden className="wallpaper absolute inset-0 overflow-hidden">
      <div className="wall-sky">
        <i className="drift" data-kind="shade" />
        <i className="drift" data-kind="clouds" />
      </div>
      <div className="wall-mist">
        <i className="drift" data-kind="fog" />
      </div>
    </div>
  );
}
