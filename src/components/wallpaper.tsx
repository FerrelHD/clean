/**
 * The sky behind the lock screen, the desktop and the devices. The clouds only drift on the lock
 * screen: elsewhere glass lies on top, which would blur them again on every frame. The styles are
 * in globals.css.
 */
export function Wallpaper() {
  return (
    <div aria-hidden className="wallpaper absolute inset-0">
      <div className="clouds clouds-thin" />
      <div className="clouds" />
    </div>
  );
}
