/* Keyboard + mouse controls.
   Keyboard: Up/Down pitch, Left/Right bank, Shift throttle up,
   Ctrl throttle down, P pause, Enter confirm, M mute, R restart.
   Mouse: move to steer and pitch, hold left button for throttle boost. */
'use strict';

var Input = {
  keys: {},
  mouseX: 0.5,      // 0..1 across the canvas
  mouseY: 0.5,
  mouseDown: false,
  mouseUsed: false,
  init: function (canvas) {
    var self = this;
    window.addEventListener('keydown', function (e) {
      self.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']
        .indexOf(e.code) >= 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { self.keys[e.code] = false; });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouseX = clamp((e.clientX - r.left) / r.width, 0, 1);
      self.mouseY = clamp((e.clientY - r.top) / r.height, 0, 1);
      self.mouseUsed = true;
    });
    canvas.addEventListener('mousedown', function () { self.mouseDown = true; });
    window.addEventListener('mouseup', function () { self.mouseDown = false; });
  },
  pressed: function (code) {
    if (this.keys[code]) { this.keys[code] = false; return true; }
    return false;
  },
  // Normalised control vector for the flight model: steer -1..1,
  // pitch -1..1 (positive = climb), throttle nudges.
  read: function () {
    var steer = 0, pitch = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) steer -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) steer += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) pitch += 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) pitch -= 1;
    if (this.mouseUsed && !this.keys['ArrowLeft'] && !this.keys['ArrowRight'] &&
        !this.keys['KeyA'] && !this.keys['KeyD']) {
      steer = clamp((this.mouseX - 0.5) * 2.4, -1, 1);
    }
    if (this.mouseUsed && !this.keys['ArrowUp'] && !this.keys['ArrowDown'] &&
        !this.keys['KeyW'] && !this.keys['KeyS']) {
      pitch = clamp((0.5 - this.mouseY) * 2.2, -1, 1);
    }
    return {
      steer: steer,
      pitch: pitch,
      throttleUp: !!(this.keys['ShiftLeft'] || this.keys['ShiftRight'] ||
        this.mouseDown),
      throttleDown: !!(this.keys['ControlLeft'] || this.keys['ControlRight'])
    };
  }
};
