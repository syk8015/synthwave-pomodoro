// Canvas background animation: Space starfield + Synthwave perspective grid

export function initVisuals(canvas) {
  const ctx = canvas.getContext('2d');
  let animationFrameId;
  let isTimerRunning = false;
  
  // Settings
  let stars = [];
  const starCount = 100;
  let gridOffset = 0;
  let baseSpeed = 0.5;
  let targetSpeed = 0.5;
  let currentSpeed = 0.5;

  // Handle Resize
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initStars();
  }

  // Initialize Stars (Space Dust)
  function initStars() {
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random(),
        speedX: (Math.random() - 0.5) * 0.1,
        speedY: (Math.random() - 0.5) * 0.1,
        color: Math.random() > 0.5 ? '#00f0ff' : '#ff007f'
      });
    }
  }

  // Set Speed based on timer state
  function setSpeedState(running) {
    isTimerRunning = running;
    targetSpeed = running ? 2.5 : 0.5;
  }

  // Main Draw Loop
  function draw() {
    // Smoothly interpolate speed
    currentSpeed += (targetSpeed - currentSpeed) * 0.05;

    // Clear with a dark space gradient (semi-transparent for trail effect)
    const gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height)
    );
    gradient.addColorStop(0, '#0c0721');
    gradient.addColorStop(0.5, '#05030f');
    gradient.addColorStop(1, '#020106');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Stars
    stars.forEach(star => {
      // Move stars slightly
      star.x += star.speedX * (currentSpeed * 2);
      star.y += star.speedY * (currentSpeed * 2);

      // Wrap around
      if (star.x < 0) star.x = canvas.width;
      if (star.x > canvas.width) star.x = 0;
      if (star.y < 0) star.y = canvas.height;
      if (star.y > canvas.height) star.y = 0;

      // Twinkle opacity
      star.opacity += (Math.random() - 0.5) * 0.05;
      if (star.opacity < 0.2) star.opacity = 0.2;
      if (star.opacity > 1) star.opacity = 1;

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = star.color;
      ctx.globalAlpha = star.opacity;
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Draw Synthwave Grid at the bottom
    drawGrid();

    animationFrameId = requestAnimationFrame(draw);
  }

  function drawGrid() {
    const horizon = canvas.height * 0.65;
    const gridHeight = canvas.height - horizon;

    if (gridHeight <= 0) return;

    ctx.strokeStyle = 'rgba(255, 0, 127, 0.12)';
    ctx.lineWidth = 1.5;

    // 1. Draw Perspective Lines (vertical-ish)
    const lineCount = 30;
    const vanX = canvas.width / 2; // vanishing point X
    const vanY = horizon;          // vanishing point Y

    for (let i = 0; i <= lineCount; i++) {
      const ratio = i / lineCount;
      // Map ratio to bottom width (-2x canvas width to 3x canvas width for wide perspective angle)
      const bottomX = -canvas.width + (ratio * canvas.width * 3);

      // Create glowing cyan grid lines
      ctx.beginPath();
      ctx.moveTo(vanX, vanY);
      ctx.lineTo(bottomX, canvas.height);

      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.15)' : 'rgba(255, 0, 127, 0.15)';
      ctx.stroke();
    }

    // 2. Draw Horizontal Lines (moving down)
    gridOffset += currentSpeed * 0.5;
    if (gridOffset >= 40) {
      gridOffset = 0;
    }

    const horizCount = 15;
    for (let i = 0; i < horizCount; i++) {
      // Exponential spacing to simulate 3D perspective depth
      const rawY = (i / horizCount) * 40 + gridOffset; 
      const normalizedY = (rawY % 40) / 40; // 0 to 1

      // Map [0, 1] to horizon -> canvas height using exponential curve
      const y = horizon + Math.pow(normalizedY, 2.2) * gridHeight;

      // Glow opacity increases as the line gets closer to the viewer (bottom)
      const opacity = normalizedY * 0.25;
      
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.strokeStyle = `rgba(255, 0, 127, ${opacity})`;
      ctx.stroke();
    }

    // Draw Horizon Glow line
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(canvas.width, horizon);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00f0ff';
    ctx.stroke();
    
    // Reset shadow values for other drawing
    ctx.shadowBlur = 0;
  }

  // Setup
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  draw();

  // Cleanup handler
  return {
    destroy: () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    },
    setSpeedState
  };
}
