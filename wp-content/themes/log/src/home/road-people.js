/**
 * The people of the road (road-scene.js): the scale figures of an architect's drawing, a few of them, at dusk. Someone
 * walks home with a bag, two go side by side, a dog is taken out, two sit over a coffee, a bicycle goes by.
 *
 * Each is one flat card that faces down the road, like the trees, and the figure on it is drawn in its shader from round
 * strokes in metres: so it stays sharp when the drive passes close, it walks with the clock that moves the traffic, and
 * all of them together are one draw call. No faces: they are the scale of the place, not portraits.
 */

export const WALK = 132; // metres of road the walkers fill, round and round, from a little behind the drive

/** What a card shows. WALKER to CYCLIST move along the road; the rest stay where they are. */
export const WALKER = 0, COAT = 1, DOG = 2, CYCLIST = 3, STANDING = 4, WINDOW = 5, TABLE = 6, WAVER = 7;

export const PEOPLE_V = /* glsl */ `
  attribute vec4 aWho;  // what it is, where in its step, metres a second (away from the drive is under zero), height against 1.7 m
  attribute vec3 aTop, aLow, aSize; // what they wear; the card's size
  uniform float uTime;
  varying vec3 vP, vTop, vLow; varying vec2 vAt; varying vec4 vWho; varying float vSide, vFade;
  void main() {
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vFade = 1.0;
    if (aWho.z != 0.0) {
      float ahead = mod(cameraPosition.z - w.z - aWho.z * uTime, ${WALK.toFixed(1)}) - 8.0;
      w.z = cameraPosition.z - ahead;
      vFade = smoothstep(${(WALK - 8).toFixed(1)}, ${(WALK - 30).toFixed(1)}, ahead);
    }
    vP = vec3(w.x, abs(w.y), w.z); vTop = aTop; vLow = aLow; vWho = aWho;
    vSide = sign(instanceMatrix[3].x);
    vAt = vec2(position.x * aSize.x, position.y * aSize.y) / aWho.w;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const peopleShader = (AIR) => /* glsl */ `
  uniform vec3 uSkin, uHair, uShoe, uLamp, uTail;
  varying vec3 vP, vTop, vLow; varying vec2 vAt; varying vec4 vWho; varying float vSide, vFade;
  ${AIR}
  /** A round stroke from a to b, ra thick at one end and rb at the other. */
  float rod(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return length(p - a - d * h) - mix(ra, rb, h); }
  float egg(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return (length(q) - 1.0) * min(r.x, r.y); }
  float px; vec3 ink; float cover, hail = 0.0; // hail: a hand that is up, and waves
  /** Lay one shape of the figure over what is there. */
  void put(float d, vec3 c) { float a = clamp(0.5 - d / px, 0.0, 1.0); ink = mix(ink, c, a); cover = max(cover, a); }

  /** Seen from the front or from behind, walking: hips that sway, a foot that lifts, arms that answer it. */
  void walker(vec2 p, float step_, bool back, bool coat, float id, float still) {
    float s = sin(step_) * still, sway = 0.016 * s; p.y -= 0.014 * abs(cos(step_)) * still;
    vec2 q = p; q.x -= sway;
    bool longHair = fract(id * 7.7) > 0.5;
    for (float k = -1.0; k < 2.0; k += 2.0) {
      float lift = max(0.0, s * k);
      vec2 foot = vec2(k * 0.082, 0.05 + 0.17 * lift), knee = vec2(k * 0.092, 0.49 + 0.05 * lift);
      vec3 leg = coat ? mix(uHair, vLow, 0.35) : vLow; leg *= 1.0 - 0.28 * lift;
      put(rod(p, vec2(k * 0.082 + sway, 0.88), knee, 0.082, 0.062), leg);
      put(rod(p, knee, foot, 0.06, 0.044), leg);
      put(egg(p, foot + vec2(k * 0.012, -0.008), vec2(0.056, 0.05)), uShoe);
    }
    for (float k = -1.0; k < 2.0; k += 2.0) { // the arms, a little behind the body's own edge
      float swing = -s * k, up = k > 0.0 ? hail : 0.0, wag = 0.13 * sin(uTime * 7.5);
      vec2 elbow = mix(vec2(k * 0.232, 1.09), vec2(0.36, 1.47), up), hand = mix(vec2(k * 0.212, 0.87 + 0.05 * swing), vec2(0.4 + wag, 1.74), up);
      put(rod(q, vec2(k * 0.185, 1.33), elbow, 0.052, 0.044), vTop * 0.84);
      put(rod(q, elbow, hand, 0.043, 0.032), vTop * 0.84);
      put(egg(q, hand + mix(vec2(-k * 0.002, -0.05), vec2(0.03 * wag, 0.055), up), vec2(0.036, 0.05)), uSkin * 0.9);
    }
    // The body: shoulders, waist, and a coat or a skirt that falls to the knee.
    float hem = coat ? 0.52 : 0.84, y = q.y;
    float w = y > 1.3 ? 0.198 * sqrt(max(0.0, 1.0 - pow((y - 1.3) / 0.172, 2.0))) : mix(0.146, 0.198, smoothstep(1.04, 1.3, y));
    if (y < 1.04) w = coat ? mix(0.232, 0.146, smoothstep(0.5, 1.04, y)) : mix(0.166, 0.146, smoothstep(0.84, 1.0, y));
    put(max(abs(q.x) - w, max(hem - y, y - 1.472)), vTop);
    if (coat) put(max(abs(abs(q.x) - 0.002) - 0.004, max(hem - y, y - 1.36)), vTop * (back ? 1.0 : 0.6));
    put(rod(q, vec2(0.0, 1.45), vec2(0.0, 1.55), 0.046, 0.044), uSkin * (back && longHair ? 0.4 : 0.8));
    put(egg(q, vec2(0.0, 1.62), vec2(0.078, 0.104)), uSkin);
    vec3 hair = mix(uHair, uSkin * 0.62, fract(id * 3.3) * fract(id * 3.3));
    if (back) { put(egg(q, vec2(0.0, 1.636), vec2(0.09, 0.1)), hair); if (longHair) put(rod(q, vec2(0.0, 1.62), vec2(0.0, 1.45), 0.088, 0.072), hair); }
    else { put(max(egg(q, vec2(0.0, 1.638), vec2(0.09, 0.102)), 1.655 + 0.03 * cos(q.x * 24.0) - q.y), hair); if (longHair) for (float k = -1.0; k < 2.0; k += 2.0) put(rod(q, vec2(k * 0.078, 1.64), vec2(k * 0.082, 1.47), 0.022, 0.026), hair); }
    if (fract(id * 5.1) > 0.55) { // a bag on the shoulder, or in the hand
      if (fract(id * 9.7) > 0.5) { put(abs(rod(q, vec2(-0.14, 1.42), vec2(0.17, 0.98), 0.0, 0.0)) - 0.008, vLow * 0.7); put(max(abs(q.x - 0.21) - 0.075, abs(q.y - 0.92) - 0.1), vLow * 0.8); }
      else put(max(abs(q.x + 0.225) - 0.085, abs(q.y - 0.6) - 0.13), mix(uSkin, vTop, 0.3));
    }
  }

  void dog(vec2 p, float step_) {
    for (float k = -1.0; k < 2.0; k += 2.0) { float lift = max(0.0, sin(step_ * 1.7) * k); put(rod(p, vec2(k * 0.055, 0.3), vec2(k * 0.05, 0.03 + 0.07 * lift), 0.03, 0.02), uHair * 1.3); }
    put(egg(p, vec2(0.0, 0.34), vec2(0.095, 0.12)), mix(uHair, uSkin, 0.4));
    put(rod(p, vec2(0.0, 0.42), vec2(0.035 * sin(step_ * 2.4), 0.55), 0.018, 0.01), mix(uHair, uSkin, 0.4));
    put(egg(p, vec2(0.0, 0.49), vec2(0.066, 0.066)), mix(uHair, uSkin, 0.32));
    for (float k = -1.0; k < 2.0; k += 2.0) put(egg(p, vec2(k * 0.055, 0.53), vec2(0.024, 0.042)), uHair);
  }

  void cyclist(vec2 p, float step_, bool back, float id) {
    put(rod(p, vec2(0.0, 0.03), vec2(0.0, 0.66), 0.022, 0.022), uShoe);
    put(rod(p, vec2(0.0, 0.6), vec2(0.0, 1.0), 0.016, 0.016), uShoe * 1.6);
    for (float k = -1.0; k < 2.0; k += 2.0) {
      float turn = 0.11 * sin(step_) * k; vec2 foot = vec2(k * 0.12, 0.3 + turn), knee = vec2(k * 0.165, 0.68 + turn * 0.55);
      put(rod(p, vec2(k * 0.09, 0.95), knee, 0.08, 0.062), vLow); put(rod(p, knee, foot, 0.058, 0.042), vLow * 0.86); put(egg(p, foot, vec2(0.055, 0.04)), uShoe);
      put(rod(p, vec2(k * 0.17, 1.36), vec2(k * 0.27, 1.14), 0.05, 0.042), vTop * 0.84); put(rod(p, vec2(k * 0.27, 1.14), vec2(k * 0.24, 1.0), 0.04, 0.03), vTop * 0.84);
    }
    put(rod(p, vec2(-0.27, 1.0), vec2(0.27, 1.0), 0.014, 0.014), uShoe);
    float y = p.y, w = y > 1.3 ? 0.19 * sqrt(max(0.0, 1.0 - pow((y - 1.3) / 0.18, 2.0))) : mix(0.15, 0.19, smoothstep(0.95, 1.3, y));
    put(max(abs(p.x) - w, max(0.9 - y, y - 1.48)), vTop);
    put(rod(p, vec2(0.0, 1.46), vec2(0.0, 1.56), 0.045, 0.045), uSkin * 0.8);
    put(egg(p, vec2(0.0, 1.62), vec2(0.078, 0.104)), uSkin);
    put(max(egg(p, vec2(0.0, 1.655), vec2(0.105, 0.1)), (back ? 1.6 : 1.655) - p.y), mix(uShoe, vTop, 0.6)); // a helmet
  }

  /** Seen from the side, looking to +x: standing before a window. */
  void aside(vec2 p, float id) {
    put(rod(p, vec2(-0.02, 0.88), vec2(-0.07, 0.06), 0.08, 0.045), vLow * 0.8); put(rod(p, vec2(0.0, 0.88), vec2(0.05, 0.06), 0.082, 0.046), vLow);
    put(rod(p, vec2(-0.08, 0.035), vec2(0.02, 0.035), 0.036, 0.03), uShoe); put(rod(p, vec2(0.04, 0.035), vec2(0.15, 0.03), 0.038, 0.03), uShoe);
    put(rod(p, vec2(-0.01, 1.31), vec2(0.0, 0.9), 0.118, 0.108), vTop);
    put(rod(p, vec2(-0.02, 1.32), vec2(-0.05, 1.06), 0.052, 0.046), vTop * 0.8); put(rod(p, vec2(-0.05, 1.06), vec2(0.13, 0.98), 0.044, 0.034), vTop * 0.8);
    put(rod(p, vec2(0.0, 1.42), vec2(0.015, 1.54), 0.046, 0.044), uSkin * 0.8);
    put(egg(p, vec2(0.025, 1.62), vec2(0.084, 0.104)), uSkin); put(egg(p, vec2(0.106, 1.6), vec2(0.018, 0.02)), uSkin);
    vec3 hair = mix(uHair, uSkin * 0.6, fract(id * 3.3) * 0.5);
    put(max(egg(p, vec2(0.0, 1.64), vec2(0.1, 0.1)), p.x - 0.045 - 0.5 * max(0.0, p.y - 1.66)), hair);
    if (fract(id * 7.7) > 0.4) put(rod(p, vec2(-0.05, 1.62), vec2(-0.075, 1.42), 0.055, 0.045), hair);
  }

  /** Two over a coffee: a round table seen from the side, and a small light on it. */
  void table(vec2 p, float id) {
    for (float k = -1.0; k < 2.0; k += 2.0) {
      vec2 q = vec2(p.x * k, p.y); vec3 top = k > 0.0 ? vTop : vLow * 1.25, low = k > 0.0 ? vLow : vTop * 0.45;
      put(rod(q, vec2(0.92, 0.44), vec2(0.98, 0.9), 0.014, 0.014), uShoe * 1.5); put(rod(q, vec2(0.6, 0.44), vec2(0.94, 0.44), 0.018, 0.018), uShoe * 1.5);
      put(rod(q, vec2(0.9, 0.44), vec2(0.94, 0.0), 0.011, 0.011), uShoe * 1.5); put(rod(q, vec2(0.63, 0.44), vec2(0.6, 0.0), 0.011, 0.011), uShoe * 1.5);
      float nod = 0.012 * sin(uTime * 0.8 + id * 40.0 + k * 1.7);
      put(rod(q, vec2(0.79, 0.54), vec2(0.42, 0.55), 0.088, 0.064), low); put(rod(q, vec2(0.42, 0.55), vec2(0.45, 0.08), 0.06, 0.042), low * 0.9);
      put(rod(q, vec2(0.46, 0.035), vec2(0.36, 0.03), 0.036, 0.028), uShoe);
      put(rod(q, vec2(0.79, 0.58), vec2(0.755 + nod, 1.0), 0.115, 0.122), top);
      put(rod(q, vec2(0.75 + nod, 1.02), vec2(0.56, 0.84), 0.05, 0.042), top * 0.82); put(rod(q, vec2(0.56, 0.84), vec2(0.31, 0.79), 0.038, 0.028), top * 0.82);
      put(rod(q, vec2(0.75 + nod, 1.12), vec2(0.735 + nod, 1.22), 0.045, 0.043), uSkin * 0.8);
      put(egg(q, vec2(0.715 + nod * 1.6, 1.3), vec2(0.083, 0.103)), uSkin); put(egg(q, vec2(0.634 + nod * 1.6, 1.285), vec2(0.017, 0.02)), uSkin);
      vec3 hair = mix(uHair, uSkin * 0.6, fract(id * (k > 0.0 ? 3.3 : 8.1)) * 0.6);
      put(max(egg(q, vec2(0.74 + nod * 1.6, 1.325), vec2(0.1, 0.1)), 0.69 - q.x - 0.5 * max(0.0, q.y - 1.34)), hair);
      if (k > 0.0) put(rod(q, vec2(0.79 + nod, 1.3), vec2(0.82, 1.1), 0.055, 0.045), hair);
      put(max(abs(q.x - 0.24) - 0.026, abs(q.y - 0.765) - 0.03), uLamp * 0.55);
    }
    put(rod(p, vec2(-0.34, 0.72), vec2(0.34, 0.72), 0.016, 0.016), uShoe * 2.4); put(rod(p, vec2(0.0, 0.7), vec2(0.0, 0.03), 0.016, 0.016), uShoe * 1.5); put(rod(p, vec2(-0.17, 0.015), vec2(0.17, 0.015), 0.014, 0.014), uShoe * 1.5);
  }

  void main() {
    float d = length(vP - cameraPosition);
    px = max(fwidth(vAt.x), fwidth(vAt.y)) + 1e-5; ink = vec3(0.0); cover = 0.0;
    float kind = vWho.x, id = vWho.y, step_ = uTime * 5.6 + id * 6.283;
    bool back = vWho.z < 0.0 || (vWho.z == 0.0 && fract(id * 4.3) > 0.5);
    vec2 p = vAt; vec3 shine = vec3(0.0);
    if (kind < 1.5) walker(p, step_, back, kind > 0.5, id, 1.0);
    else if (kind < 2.5) { put(rod(p, vec2(-0.02, 0.86), vec2(0.36, 0.44), 0.006, 0.006), uShoe * 2.0); dog(p - vec2(0.38, 0.0), step_); walker(p + vec2(0.24, 0.0), step_, back, false, id, 1.0); }
    else if (kind < 3.5) { cyclist(p, uTime * 7.0 + id * 6.283, back, id); float r = length(p - vec2(0.0, back ? 0.78 : 0.94)); shine = (back ? uTail : uLamp) * (smoothstep(0.034, 0.026, r) + 0.5 * exp(-r * r * 160.0)); }
    else if (kind < 4.5) walker(p, 0.7, back, fract(id * 6.1) > 0.6, id, 0.0);
    else if (kind < 5.5) aside(vec2(p.x * vSide, p.y), id);
    else if (kind > 6.5) { hail = smoothstep(50.0, 42.0, d) * smoothstep(4.0, 8.0, d); walker(p, 0.7 + 0.25 * sin(uTime * 7.5), false, false, id, 0.5 * hail); }
    else { table(p, id); float r = length(p - vec2(0.0, 0.79)); shine = uLamp * (smoothstep(0.03, 0.02, r) + 0.42 * exp(-r * r * 26.0)); }
    float a = max(cover, clamp(max(shine.r, shine.g), 0.0, 1.0)) * vFade;
    if (a < 0.02) discard;
    // The shops light the side that is to them, the lamps the head and the shoulders, and the sky is behind it all.
    float half_ = kind > 5.5 && kind < 6.5 ? 0.9 : 0.24, to = clamp(0.5 + 0.5 * p.x / half_ * vSide, 0.0, 1.0);
    vec3 c = uDay * ink * (0.3 + 0.16 * smoothstep(0.6, 1.7, p.y)) + uWarm * ink * (0.95 * to * to * min(1.0, lit(vP.z)) + 1.05 * lamps(vP) * (0.45 + 0.55 * smoothstep(0.5, 1.6, p.y)));
    c = haze(c, vP - cameraPosition) + shine * exp(-d * 0.012);
    gl_FragColor = vec4(c, a);
  }
`;
