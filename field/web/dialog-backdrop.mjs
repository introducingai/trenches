// Native modal backdrops deliver their pointer events to the dialog itself.
// Check both ends of the press so selecting text or dragging out keeps it open.
export function dismissOnBackdrop(dialog) {
  const outside = event => {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
  };
  let startedOutside = false;
  dialog.addEventListener('pointerdown', event => {
    startedOutside = event.isPrimary && event.button === 0 && outside(event);
  });
  dialog.addEventListener('pointercancel', () => { startedOutside = false; });
  dialog.addEventListener('close', () => { startedOutside = false; });
  dialog.addEventListener('click', event => {
    const dismiss = startedOutside && event.button === 0 && outside(event);
    startedOutside = false;
    if (dismiss) dialog.close();
  });
}
