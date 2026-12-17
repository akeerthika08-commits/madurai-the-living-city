import gsap from 'gsap';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createCameraMotion(camera, controls) {
  let tl = null;

  function cancel() {
    if (tl) { tl.kill(); tl = null; }
  }

  // Interruptible: always kills the previous tween first.
  function flyTo({ position, target }, { duration = 1.1 } = {}) {
    cancel();
    if (reducedMotion()) {
      camera.position.set(position.x, position.y, position.z);
      controls.target.set(target.x, target.y, target.z);
      controls.update();
      return;
    }
    tl = gsap.timeline({
      defaults: { duration, ease: 'power3.inOut', overwrite: 'auto' },
      onUpdate: () => controls.update(),
      onComplete: () => { tl = null; },
    });
    tl.to(camera.position, { x: position.x, y: position.y, z: position.z }, 0)
      .to(controls.target, { x: target.x, y: target.y, z: target.z }, 0);
  }

  return { flyTo, cancel, dispose: cancel, reducedMotion };
}

export { reducedMotion };
