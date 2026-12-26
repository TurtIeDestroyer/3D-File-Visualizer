// Short, non-musical Foley effects. Generate the noise locally on first interaction.
let context, noise;
const toggle = document.querySelector("#sound");
let enabled = localStorage.sound !== "off";
function update() {
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.title = enabled
    ? "Mute interaction sounds"
    : "Enable interaction sounds";
  toggle.setAttribute("aria-label", toggle.title);
}
update();
toggle.onclick = () => {
  enabled = !enabled;
  localStorage.sound = enabled ? "on" : "off";
  update();
  if (enabled) play();
};
export function play(effect = "tap") {
  if (!enabled || !window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    noise = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * 0.24),
      context.sampleRate,
    );
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (context.state === "suspended") context.resume().catch(() => {});
  const t = context.currentTime;
  const soft = effect === "slide";
  function brush(delay, length, freq, volume) {
    const src = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      amp = context.createGain();
    src.buffer = noise;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq, t + delay);
    filter.frequency.exponentialRampToValueAtTime(
      freq * 0.34,
      t + delay + length,
    );
    filter.Q.value = soft ? 1 : 4;
    amp.gain.setValueAtTime(0, t + delay);
    amp.gain.linearRampToValueAtTime(
      volume,
      t + delay + (soft ? 0.032 : 0.002),
    );
    amp.gain.exponentialRampToValueAtTime(0.0001, t + delay + length);
    src.connect(filter).connect(amp).connect(context.destination);
    src.start(t + delay);
    src.stop(t + delay + length);
  }
  if (soft) brush(0, 0.21, 3100, 0.095);
  else {
    brush(0, 0.063, 1400 + Math.random() * 240, 0.18);
    brush(0.009, 0.1, 520, 0.15);
  }
}
document.addEventListener(
  "click",
  (e) => {
    const button = e.target.closest("button");
    if (!button || button === toggle || button.closest("#pages,#tiers")) return;
    play();
  },
  true,
);
