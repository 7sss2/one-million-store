/* Tiny full-screen fragment-shader runner for the concept spikes.
   mountShader(canvas, fragSource, { fallback }) — uniforms: u_res, u_time, u_mouse (0..1). */
(function (root) {
  "use strict";
  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  root.mountShader = function (canvas, frag, opts) {
    var gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) { canvas.classList.add("no-gl"); return; }
    var prog = gl.createProgram();
    try {
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, "precision highp float;uniform vec2 u_res;uniform float u_time;uniform vec2 u_mouse;" + frag));
      gl.linkProgram(prog);
    } catch (err) {
      canvas.classList.add("no-gl");
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, "u_res");
    var uTime = gl.getUniformLocation(prog, "u_time");
    var uMouse = gl.getUniformLocation(prog, "u_mouse");
    var mouse = [0.5, 0.5], target = [0.5, 0.5];
    var scale = Math.min(root.devicePixelRatio || 1, (opts && opts.maxDpr) || 1.5);
    var still = root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var visible = true;

    function resize() {
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    root.addEventListener("resize", resize);
    root.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      target = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(canvas);
    resize();

    var start = performance.now();
    function frame(now) {
      mouse[0] += (target[0] - mouse[0]) * 0.04;
      mouse[1] += (target[1] - mouse[1]) * 0.04;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, still ? 12 : (now - start) / 1000);
      gl.uniform2f(uMouse, mouse[0], mouse[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) requestAnimationFrame(function loop(t) { if (visible) frame(t); else requestAnimationFrame(loop); });
    }
    requestAnimationFrame(frame);
  };

  /* Fill [data-products] with cards from window.OM_PRODUCTS by id list. */
  root.conceptCards = function (el, ids, render) {
    var all = root.OM_PRODUCTS || [];
    el.innerHTML = ids.map(function (id) {
      var p = all.find(function (x) { return x.id === id; });
      return p ? render(p) : "";
    }).join("");
  };
  root.fmt = function (v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸"; };
})(this);
