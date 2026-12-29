// Smooth edges for weak laptop chips: the browser's own way (4 samples a pixel) costs them a third of the frame. Here the scene is drawn once,
// then a small filter looks along each hard edge and blends across it.
import * as THREE from 'three';
export function smoothEdges(renderer) {
  const target = new THREE.WebGLRenderTarget(4, 4, { stencilBuffer: false, generateMipmaps: false }); target.isXRRenderTarget = true; target.texture.colorSpace = THREE.SRGBColorSpace; target.texture.internalFormat = 'RGBA8'; // finished colours go in, as if it were the screen
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture }, e: { value: new THREE.Vector2() } }, vertexShader: 'in vec3 position; out vec2 u; void main(){ u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: /* glsl */`
    precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; uniform vec2 e; float l(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
    void main(){ vec3 m = texture(t, u).rgb; float a = l(texture(t, u + e * vec2(-0.5, -0.5)).rgb), b = l(texture(t, u + e * vec2(0.5, -0.5)).rgb), c = l(texture(t, u + e * vec2(-0.5, 0.5)).rgb), d = l(texture(t, u + e * vec2(0.5, 0.5)).rgb), q = l(m), lo = min(q, min(min(a, b), min(c, d))), hi = max(q, max(max(a, b), max(c, d)));
      if (hi - lo < max(0.07, hi * 0.16)) { o = vec4(m, 1.0); return; }
      vec2 g = vec2((c + d) - (a + b), (a + c) - (b + d)); g = vec2(-g.x, -g.y); g /= max(min(abs(g.x), abs(g.y)) + (a + b + c + d) * 0.03, 1e-4); g = clamp(g, -7.0, 7.0) * e;
      vec3 x = 0.5 * (texture(t, u - g * 0.1667).rgb + texture(t, u + g * 0.1667).rgb), y = x * 0.5 + 0.25 * (texture(t, u - g * 0.5).rgb + texture(t, u + g * 0.5).rgb); float w = l(y); o = vec4(w < lo || w > hi ? x : y, 1.0); }` });
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat), room = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; room.add(quad); const size = new THREE.Vector2(); 
  return { target, draw(scene, camera) { renderer.getDrawingBufferSize(size); if (target.width !== size.x || target.height !== size.y) { target.setSize(size.x, size.y); mat.uniforms.e.value.set(1 / size.x, 1 / size.y); } renderer.setRenderTarget(target); renderer.render(scene, camera); const { calls, triangles } = renderer.info.render; renderer.setRenderTarget(null); renderer.render(room, cam); this.calls = calls + 1; this.triangles = triangles; } };
}
