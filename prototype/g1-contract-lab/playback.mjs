// Display cadence only. A late callback never advances more than one week.
export function playback(clock, advance) {
  let pending = null;
  function pause() {
    if (pending !== null) clock.clearTimeout(pending.id);
    pending = null;
  }
  function play(speed) {
    if (speed !== 1 && speed !== 4) throw new RangeError('Expected speed 1 or 4');
    pause();
    const ticket = {};
    pending = ticket;
    function schedule() {
      ticket.id = clock.setTimeout(() => {
        if (pending !== ticket) return;
        try {
          const frame = advance();
          if (pending !== ticket) return;
          if (frame.result) pause();
          else schedule();
        } catch (error) {
          pause();
          throw error;
        }
      }, 1000 / speed);
    }
    schedule();
  }
  return { play, pause, get running() { return pending !== null; } };
}
