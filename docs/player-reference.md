# Player movement reference

The user selected [Stanford Simulator](https://stanfordsimulator.com/) for movement feel and animation. Our voxel shapes, clothes and colors stay unchanged. The user specifically requested animated idle motion, smoother transitions into walking, and captured mouse steering without holding a button.

Independent live Chrome observation on November 30, 2026: W moves camera-forward; A moves camera-left while the body turns left and camera direction stays fixed. The body retains its heading after release. Space produces a hop with a distinct airborne limb pose. The camera follows with a stable horizon and the avatar below center.

Exact speeds, acceleration, turn easing and animation timing were not measured. The new motion is an original approximation based on these observed behaviors. No shipped Stanford code, models or animation clips are imported.

The official [Three.js FPS example](https://github.com/mrdoob/three.js/blob/dev/examples/games_fps.html) demonstrates time-based acceleration and damping under the [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE). [Ecctrl](https://github.com/pmndrs/ecctrl) uses separate movement and animation states, also MIT, but introduces React Three Fiber and Rapier; this project retains its current Three.js runtime without those dependencies.
