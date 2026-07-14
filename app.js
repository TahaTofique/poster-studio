// Import AI Background Removal dynamically to prevent startup failure in unsupported browsers or offline mode
let removeBackground = null;
let aiInitialized = false;

// Global App State
const state = {
  originalImage: null,   // Raw image loaded by user
  processedImage: null,  // Image after AI BG removal or fallback processing
  productWidth: 0,
  productHeight: 0,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  
  // Custom templates mapping
  categoryConfigs: {
    cosmetics: {
      defaultFont: 'Playfair Display',
      brand: 'AURA BEAUTY',
      title: 'GLOWING SERUM',
      tagline: 'Infused with organic rose extracts for natural daily hydration.',
      colorBrand: '#c8a27d',
      colorTitle: '#ffffff',
      colorTagline: '#e5dcd5',
      colorBg1: '#fdf5ef',
      colorBg2: '#eadacf',
      bgType: 'radial',
      align: 'top-center',
      particles: true,
      shapes: true,
      shadowOffsetY: 40,
      shadowBlur: 35,
      shadowOpacity: 30,
      backglowToggle: true,
      colorBackglow: '#ffffff',
      backglowBlur: 100,
      reflection: true
    },
    tech: {
      defaultFont: 'Syncopate',
      brand: 'HYPERX DESIGN',
      title: 'CHRONO SHIELD',
      tagline: 'Supercharged computing power. Absolute thermal liquid cooling.',
      colorBrand: '#8b5cf6',
      colorTitle: '#06b6d4',
      colorTagline: '#a1a1aa',
      colorBg1: '#0b0f19',
      colorBg2: '#020408',
      bgType: 'radial',
      align: 'bottom-center',
      particles: true,
      shapes: true,
      shadowOffsetY: 50,
      shadowBlur: 45,
      shadowOpacity: 60,
      backglowToggle: true,
      colorBackglow: '#06b6d4',
      backglowBlur: 120,
      reflection: true
    },
    fashion: {
      defaultFont: 'Oswald',
      brand: 'E L É M E N T',
      title: 'CLASSIC TRENCH',
      tagline: 'Tailored for timeless elegance. Autumn Collection 2026.',
      colorBrand: '#71717a',
      colorTitle: '#18181b',
      colorTagline: '#52525b',
      colorBg1: '#fafaf9',
      colorBg2: '#f5f5f4',
      bgType: 'linear-vertical',
      align: 'editorial-left',
      particles: false,
      shapes: false,
      shadowOffsetY: 60,
      shadowBlur: 40,
      shadowOpacity: 25,
      backglowToggle: false,
      colorBackglow: '#ffffff',
      backglowBlur: 60,
      reflection: false
    },
    food: {
      defaultFont: 'Outfit',
      brand: 'ARTISANAL ROAST',
      title: 'DARK BREW',
      tagline: 'Slow-steeped for 18 hours. Smooth finish, bold notes.',
      colorBrand: '#e2d4c9',
      colorTitle: '#f59e0b',
      colorTagline: '#d4af37',
      colorBg1: '#251508',
      colorBg2: '#0b0602',
      bgType: 'radial',
      align: 'split-top-bottom',
      particles: true,
      shapes: true,
      shadowOffsetY: 35,
      shadowBlur: 30,
      shadowOpacity: 50,
      backglowToggle: true,
      colorBackglow: '#f59e0b',
      backglowBlur: 90,
      reflection: true
    },
    sports: {
      defaultFont: 'Oswald',
      brand: 'VORTEX X-FORCE',
      title: 'KINETIC ALPHA',
      tagline: 'Unleash explosive energy return. Break speed barriers.',
      colorBrand: '#ffffff',
      colorTitle: '#ffd700',
      colorTagline: '#d1d5db',
      colorBg1: '#111318',
      colorBg2: '#000000',
      bgType: 'radial',
      align: 'bottom-center',
      particles: true,
      shapes: true,
      shadowOffsetY: 45,
      shadowBlur: 30,
      shadowOpacity: 70,
      backglowToggle: true,
      colorBackglow: '#ffd700',
      backglowBlur: 140,
      reflection: true
    }
  }
};

// Canvas references
let canvas, ctx;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  initCanvas();
  initAccordions();
  initEventListeners();
  loadAIAsync(); // Lazy load the AI model in background
  
  // Set default values based on starting category
  applyCategoryPreset('cosmetics');
});

// Setup canvas high-DPI
function initCanvas() {
  canvas = document.getElementById('poster-canvas');
  ctx = canvas.getContext('2d');
  
  // Support drag gestures directly on the canvas to position product
  canvas.addEventListener('mousedown', startProductDrag);
  canvas.addEventListener('mousemove', dragProduct);
  window.addEventListener('mouseup', endProductDrag);
  
  // Touch Support for mobile
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) startProductDrag(e.touches[0]);
  });
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1) dragProduct(e.touches[0]);
  });
  window.addEventListener('touchend', endProductDrag);
}

// Collapsible UI panels logic
function initAccordions() {
  const headers = document.querySelectorAll('.accordion-header');
  headers.forEach(header => {
    header.addEventListener('click', () => {
      const currentItem = header.parentElement;
      const isActive = currentItem.classList.contains('active');
      
      // Close all
      document.querySelectorAll('.accordion-item').forEach(item => {
        item.classList.remove('active');
      });
      
      // Toggle current
      if (!isActive) {
        currentItem.classList.add('active');
      }
    });
  });
}

// Event Bindings
function initEventListeners() {
  // Image Uploading
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('product-upload');
  
  dropzone.addEventListener('click', () => fileInput.click());
  
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });
  
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleProductFile(e.dataTransfer.files[0]);
    }
  });
  
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleProductFile(e.target.files[0]);
    }
  });

  // Category and Preset Customization
  const categories = document.querySelectorAll('input[name="category"]');
  categories.forEach(radio => {
    radio.addEventListener('change', (e) => {
      applyCategoryPreset(e.target.value);
    });
  });

  // Slider bindings (Automatically update label values + Redraw)
  const sliders = [
    { id: 'img-scale', suffix: 'x' },
    { id: 'img-x', suffix: 'px' },
    { id: 'img-y', suffix: 'px' },
    { id: 'img-rotation', suffix: '°' },
    { id: 'img-brightness', suffix: '%' },
    { id: 'img-contrast', suffix: '%' },
    { id: 'img-saturation', suffix: '%' },
    { id: 'shadow-intensity', suffix: '%' },
    { id: 'shadow-offset-y', suffix: 'px' },
    { id: 'shadow-blur', suffix: 'px' },
    { id: 'backglow-blur', suffix: 'px' }
  ];

  sliders.forEach(slider => {
    const el = document.getElementById(slider.id);
    const valEl = document.getElementById(`val-${slider.id}`);
    if (el && valEl) {
      el.addEventListener('input', (e) => {
        valEl.textContent = `${e.target.value}${slider.suffix}`;
        drawPoster();
      });
    }
  });

  // Text Inputs
  const textInputs = ['text-brand', 'text-title', 'text-tagline', 'text-badge', 'text-cta'];
  textInputs.forEach(id => {
    document.getElementById(id).addEventListener('input', drawPoster);
  });

  // Colors
  const colorPickers = [
    'color-brand', 'color-title', 'color-tagline', 'color-badge-text', 
    'color-badge-bg', 'color-cta-text', 'color-cta-bg', 
    'color-bg-1', 'color-bg-2', 'color-bg-solid', 'color-backglow'
  ];
  colorPickers.forEach(id => {
    document.getElementById(id).addEventListener('input', drawPoster);
  });

  // Selects & Toggles
  const inputsToRedraw = [
    'canvas-ratio', 'font-select', 'text-alignment', 'gradient-type', 'blend-mode',
    'ai-bg-toggle', 'backglow-toggle', 'reflection-toggle', 
    'particles-toggle', 'shapes-toggle', 'vignette-toggle'
  ];
  inputsToRedraw.forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener('change', () => {
      // Toggle custom visibility rules on selection changes
      if (id === 'ai-bg-toggle') {
        const toggleChecked = el.checked;
        document.getElementById('blend-mode-container').style.display = toggleChecked ? 'none' : 'block';
        processUploadedImage(); // re-process image when toggle changes
      }
      if (id === 'backglow-toggle') {
        document.getElementById('backglow-controls').style.display = el.checked ? 'block' : 'none';
      }
      if (id === 'canvas-ratio') {
        updateCanvasAspect();
      }
      drawPoster();
    });
  });

  // Background Options (Tab buttons)
  const bgTypeBtns = document.querySelectorAll('.bg-option-btn');
  bgTypeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      bgTypeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const type = btn.getAttribute('data-bg');
      document.getElementById('gradient-inputs').style.display = (type === 'gradient') ? 'block' : 'none';
      document.getElementById('solid-inputs').style.display = (type === 'solid') ? 'block' : 'none';
      
      drawPoster();
    });
  });

  // Gradient preset items
  const gradPresets = document.querySelectorAll('.grad-preset');
  gradPresets.forEach(preset => {
    preset.addEventListener('click', () => {
      gradPresets.forEach(p => p.classList.remove('active'));
      preset.classList.add('active');
      
      const c1 = preset.getAttribute('data-c1');
      const c2 = preset.getAttribute('data-c2');
      
      document.getElementById('color-bg-1').value = c1;
      document.getElementById('color-bg-2').value = c2;
      
      drawPoster();
    });
  });

  // Actions
  document.getElementById('btn-toggle-guides').addEventListener('click', (e) => {
    const guides = document.getElementById('canvas-guides');
    const btn = e.currentTarget;
    guides.classList.toggle('active');
    btn.classList.toggle('active');
  });

  document.getElementById('btn-reset').addEventListener('click', resetSliders);
  document.getElementById('btn-download').addEventListener('click', downloadPoster);
}

// Background loading of AI engine
async function loadAIAsync() {
  updateAIStatus('Initializing AI...', 'yellow');
  try {
    const module = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
    removeBackground = module.removeBackground;
    aiInitialized = true;
    updateAIStatus('AI Engine: Ready', 'green');
  } catch (error) {
    console.warn('AI Background removal download failed, activating fallback blend modes.', error);
    updateAIStatus('Fallback Active (offline/unsupported)', 'yellow');
    
    // Disable AI option by default and force blend mode menu visible
    const aiToggle = document.getElementById('ai-bg-toggle');
    aiToggle.checked = false;
    document.getElementById('blend-mode-container').style.display = 'block';
  }
}

function updateAIStatus(text, colorClass) {
  const dot = document.querySelector('.status-dot');
  const txt = document.getElementById('ai-status-text');
  dot.className = `status-dot ${colorClass}`;
  txt.textContent = text;
}

// Aspect ratio adjustments
function updateCanvasAspect() {
  const wrapper = document.querySelector('.canvas-wrapper');
  const ratio = document.getElementById('canvas-ratio').value;
  
  wrapper.className = 'canvas-wrapper'; // reset
  
  if (ratio === 'portrait') {
    canvas.width = 1080;
    canvas.height = 1350;
  } else if (ratio === 'square') {
    wrapper.classList.add('square');
    canvas.width = 1080;
    canvas.height = 1080;
  } else if (ratio === 'story') {
    wrapper.classList.add('story');
    canvas.width = 1080;
    canvas.height = 1920;
  }
  drawPoster();
}

// Handle category switches and defaults
function applyCategoryPreset(categoryKey) {
  const config = state.categoryConfigs[categoryKey];
  if (!config) return;
  
  // Set Font Select
  document.getElementById('font-select').value = config.defaultFont;
  
  // Set Copy & Colors
  document.getElementById('text-brand').value = config.brand;
  document.getElementById('color-brand').value = config.colorBrand;
  
  document.getElementById('text-title').value = config.title;
  document.getElementById('color-title').value = config.colorTitle;
  
  document.getElementById('text-tagline').value = config.tagline;
  document.getElementById('color-tagline').value = config.colorTagline;
  
  document.getElementById('color-bg-1').value = config.colorBg1;
  document.getElementById('color-bg-2').value = config.colorBg2;
  document.getElementById('gradient-type').value = config.bgType;
  
  document.getElementById('text-alignment').value = config.align;
  
  // Feature flags
  document.getElementById('particles-toggle').checked = config.particles;
  document.getElementById('shapes-toggle').checked = config.shapes;
  document.getElementById('backglow-toggle').checked = config.backglowToggle;
  document.getElementById('color-backglow').value = config.colorBackglow;
  document.getElementById('backglow-blur').value = config.backglowBlur;
  document.getElementById('reflection-toggle').checked = config.reflection;
  
  // Shadow depth
  document.getElementById('shadow-offset-y').value = config.shadowOffsetY;
  document.getElementById('shadow-blur').value = config.shadowBlur;
  document.getElementById('shadow-intensity').value = config.shadowOpacity;
  
  // Update slider label labels values
  document.getElementById('val-shadow-offset-y').textContent = `${config.shadowOffsetY}px`;
  document.getElementById('val-shadow-blur').textContent = `${config.shadowBlur}px`;
  document.getElementById('val-shadow-intensity').textContent = `${config.shadowOpacity}%`;
  document.getElementById('val-backglow-blur').textContent = `${config.backglowBlur}px`;
  
  // Sync backdrop buttons
  document.querySelectorAll('.bg-option-btn').forEach(btn => {
    if (btn.getAttribute('data-bg') === 'gradient') btn.click();
  });
  
  // Re-sync background preset styling indicators
  document.querySelectorAll('.grad-preset').forEach(preset => {
    if (preset.getAttribute('data-c1') === config.colorBg1 && preset.getAttribute('data-c2') === config.colorBg2) {
      preset.classList.add('active');
    } else {
      preset.classList.remove('active');
    }
  });

  drawPoster();
}

// Reset adjustments
function resetSliders() {
  document.getElementById('img-scale').value = '1.0';
  document.getElementById('img-x').value = '0';
  document.getElementById('img-y').value = '0';
  document.getElementById('img-rotation').value = '0';
  document.getElementById('img-brightness').value = '100';
  document.getElementById('img-contrast').value = '100';
  document.getElementById('img-saturation').value = '100';
  
  // Update value labels
  document.getElementById('val-img-scale').textContent = '1.0x';
  document.getElementById('val-img-x').textContent = '0px';
  document.getElementById('val-img-y').textContent = '0px';
  document.getElementById('val-img-rotation').textContent = '0°';
  document.getElementById('val-img-brightness').textContent = '100%';
  document.getElementById('val-img-contrast').textContent = '100%';
  document.getElementById('val-img-saturation').textContent = '100%';
  
  drawPoster();
}

// File loading
function handleProductFile(file) {
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      state.originalImage = img;
      
      // Hide empty state
      document.getElementById('empty-state-overlay').classList.add('hidden');
      
      // Auto open Step 4 Accordion to guide user to adjustments
      document.querySelectorAll('.accordion-item').forEach(item => item.classList.remove('active'));
      document.querySelectorAll('.accordion-item')[3].classList.add('active');
      
      // Process
      processUploadedImage();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

// AI processing layer
async function processUploadedImage() {
  if (!state.originalImage) return;

  const aiToggle = document.getElementById('ai-bg-toggle');
  
  if (aiToggle.checked && aiInitialized && removeBackground) {
    // Show AI progress overlay
    showAILoader(true);
    updateAILoadingProgress(0, 'Initializing AI removal...');
    
    try {
      // Remove Background client-side
      const processedBlob = await removeBackground(state.originalImage.src, {
        progress: (key, current, total) => {
          const percent = Math.round((current / total) * 100);
          updateAILoadingProgress(percent, `AI engine: ${percent}%`);
        }
      });
      
      // Load processed image
      const processedUrl = URL.createObjectURL(processedBlob);
      const processedImg = new Image();
      processedImg.onload = () => {
        state.processedImage = processedImg;
        state.productWidth = processedImg.naturalWidth || 600;
        state.productHeight = processedImg.naturalHeight || 600;
        showAILoader(false);
        drawPoster();
      };
      processedImg.src = processedUrl;
      
    } catch (err) {
      console.error('AI background removal execution failed', err);
      showAILoader(false);
      alert('AI Background removal encountered an error. Falling back to normal rendering.');
      
      // Force toggle off and fallback
      aiToggle.checked = false;
      document.getElementById('blend-mode-container').style.display = 'block';
      useFallbackImage();
    }
  } else {
    // No AI - fallback path
    useFallbackImage();
  }
}

function useFallbackImage() {
  state.processedImage = state.originalImage;
  state.productWidth = state.originalImage.naturalWidth || 600;
  state.productHeight = state.originalImage.naturalHeight || 600;
  drawPoster();
}

function showAILoader(show) {
  const overlay = document.getElementById('ai-loading-overlay');
  if (show) {
    overlay.classList.add('active');
  } else {
    overlay.classList.remove('active');
  }
}

function updateAILoadingProgress(percent, text) {
  document.getElementById('ai-loading-text').textContent = text;
  document.getElementById('ai-progress-fill').style.width = `${percent}%`;
  document.getElementById('ai-progress-fill').textContent = `${percent}%`;
}

// Drag & drop on canvas controllers
function startProductDrag(e) {
  if (!state.processedImage) return;
  
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  
  // Calculate click coordinates in canvas space
  const mouseX = (e.clientX - rect.left) * scaleX;
  const mouseY = (e.clientY - rect.top) * scaleY;
  
  // Get current translation values
  const imgX = parseInt(document.getElementById('img-x').value);
  const imgY = parseInt(document.getElementById('img-y').value);
  const centerX = canvas.width / 2 + imgX;
  const centerY = canvas.height / 2 + imgY;
  
  // Check if click is close to the product center
  const dist = Math.sqrt((mouseX - centerX)**2 + (mouseY - centerY)**2);
  const scale = parseFloat(document.getElementById('img-scale').value);
  const productBoundary = Math.max(state.productWidth, state.productHeight) * scale * 0.45;
  
  if (dist < productBoundary) {
    state.isDragging = true;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    canvas.style.cursor = 'grabbing';
  }
}

function dragProduct(e) {
  if (!state.isDragging) return;
  
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  
  const deltaX = (e.clientX - state.dragStartX) * scaleX;
  const deltaY = (e.clientY - state.dragStartY) * scaleY;
  
  const imgXEl = document.getElementById('img-x');
  const imgYEl = document.getElementById('img-y');
  
  let newX = parseInt(imgXEl.value) + deltaX;
  let newY = parseInt(imgYEl.value) + deltaY;
  
  // Clamp boundaries to sliders
  newX = Math.max(-400, Math.min(400, newX));
  newY = Math.max(-400, Math.min(400, newY));
  
  imgXEl.value = newX;
  imgYEl.value = newY;
  
  document.getElementById('val-img-x').textContent = `${Math.round(newX)}px`;
  document.getElementById('val-img-y').textContent = `${Math.round(newY)}px`;
  
  state.dragStartX = e.clientX;
  state.dragStartY = e.clientY;
  
  drawPoster();
}

function endProductDrag() {
  if (state.isDragging) {
    state.isDragging = false;
    canvas.style.cursor = 'default';
  }
}

// ----------------------------------------------------
// CANVAS RENDERING ENGINE
// ----------------------------------------------------
function drawPoster() {
  if (!canvas || !ctx) return;
  
  // 1. Clear Canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // 2. Fetch parameters
  const category = document.querySelector('input[name="category"]:checked').value;
  const bgStyle = document.querySelector('.bg-option-btn.active').getAttribute('data-bg');
  
  const colorBg1 = document.getElementById('color-bg-1').value;
  const colorBg2 = document.getElementById('color-bg-2').value;
  const colorBgSolid = document.getElementById('color-bg-solid').value;
  const gradientType = document.getElementById('gradient-type').value;
  
  const particlesEnabled = document.getElementById('particles-toggle').checked;
  const shapesEnabled = document.getElementById('shapes-toggle').checked;
  const vignetteEnabled = document.getElementById('vignette-toggle').checked;
  
  // 3. Render Background Backdrop
  renderBackground(bgStyle, colorBg1, colorBg2, colorBgSolid, gradientType, category);
  
  // 4. Render Background Geometric Shapes
  if (shapesEnabled) {
    renderBackdropShapes(category);
  }
  
  // If no product is uploaded, stop here (background only is shown in empty state)
  if (!state.processedImage) {
    renderTextElements(category); // draw text placeholder for empty canvas
    return;
  }
  
  // Image positional parameters
  const imgScale = parseFloat(document.getElementById('img-scale').value);
  const imgX = parseInt(document.getElementById('img-x').value);
  const imgY = parseInt(document.getElementById('img-y').value);
  const imgRotation = parseInt(document.getElementById('img-rotation').value);
  
  const posX = canvas.width / 2 + imgX;
  const posY = canvas.height / 2 + imgY;
  
  // Image tuning filters
  const brightness = document.getElementById('img-brightness').value;
  const contrast = document.getElementById('img-contrast').value;
  const saturation = document.getElementById('img-saturation').value;
  
  // Backlight glow
  const backglowEnabled = document.getElementById('backglow-toggle').checked;
  const colorBackglow = document.getElementById('color-backglow').value;
  const backglowBlur = parseInt(document.getElementById('backglow-blur').value);
  
  // Reflection & Floor Shadows
  const reflectionEnabled = document.getElementById('reflection-toggle').checked;
  const shadowIntensity = parseInt(document.getElementById('shadow-intensity').value) / 100;
  const shadowOffsetY = parseInt(document.getElementById('shadow-offset-y').value);
  const shadowBlur = parseInt(document.getElementById('shadow-blur').value);
  
  // Calculate drawing sizes maintaining aspect ratio
  const aspect = state.productWidth / state.productHeight;
  const sizeLimit = canvas.width * 0.65; // target width
  let drawW = sizeLimit;
  let drawH = sizeLimit / aspect;
  
  // If height overflows, resize
  if (drawH > canvas.height * 0.65) {
    drawH = canvas.height * 0.65;
    drawW = drawH * aspect;
  }
  
  // Apply scaling multiplier
  drawW *= imgScale;
  drawH *= imgScale;
  
  // 5. Draw backlight glow behind product
  if (backglowEnabled) {
    const glowGrad = ctx.createRadialGradient(posX, posY, 0, posX, posY, backglowBlur);
    glowGrad.addColorStop(0, hexToRgba(colorBackglow, 0.4));
    glowGrad.addColorStop(0.5, hexToRgba(colorBackglow, 0.12));
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    
    ctx.save();
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(posX, posY, backglowBlur, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  
  // 6. Draw floor shadow under product
  if (shadowIntensity > 0) {
    const shadowY = posY + (drawH / 2) + shadowOffsetY;
    const shadowW = drawW * 0.75;
    const shadowH = drawW * 0.12; // compressed vertical height
    
    const shadowGrad = ctx.createRadialGradient(posX, shadowY, 0, posX, shadowY, shadowBlur);
    shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${shadowIntensity})`);
    shadowGrad.addColorStop(0.4, `rgba(0, 0, 0, ${shadowIntensity * 0.5})`);
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(posX, shadowY, shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();
    ctx.restore();
  }
  
  // 7. Draw product reflection
  if (reflectionEnabled) {
    ctx.save();
    const reflY = posY + drawH + shadowOffsetY;
    ctx.translate(posX, reflY);
    ctx.scale(1, -0.4); // Compress mirror image vertically
    ctx.rotate(-imgRotation * Math.PI / 180);
    
    // Draw flipped product with low transparency
    ctx.globalAlpha = 0.12;
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.drawImage(state.processedImage, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    
    // Linear fade overlay for reflection to fade out
    const fadeGrad = ctx.createLinearGradient(0, posY + drawH/2, 0, posY + drawH/2 + 250);
    fadeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    fadeGrad.addColorStop(0.6, hexToRgba(colorBg2, 0.8));
    fadeGrad.addColorStop(1, colorBg2);
    
    ctx.save();
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(0, posY + drawH/2 - 2, canvas.width, 350);
    ctx.restore();
  }
  
  // 8. Draw main product image
  ctx.save();
  ctx.translate(posX, posY);
  ctx.rotate(imgRotation * Math.PI / 180);
  
  // Apply image tuning filter
  ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
  
  // Blend Mode Support if AI is turned off
  const aiToggle = document.getElementById('ai-bg-toggle');
  if (!aiToggle.checked) {
    ctx.globalCompositeOperation = document.getElementById('blend-mode').value;
  }
  
  ctx.drawImage(state.processedImage, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  
  // Reset Composite Operation
  ctx.globalCompositeOperation = 'source-over';
  
  // 9. Draw Foreground particles / overlays
  if (particlesEnabled) {
    renderParticles(category);
  }
  
  // 10. Draw Studio Vignette Overlay
  if (vignetteEnabled) {
    const vigGrad = ctx.createRadialGradient(
      canvas.width/2, canvas.height/2, canvas.width * 0.4,
      canvas.width/2, canvas.height/2, canvas.width * 0.8
    );
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(1, 'rgba(5, 5, 8, 0.45)');
    
    ctx.save();
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  
  // 11. Draw Text Typography overlays
  renderTextElements(category);
}

// Background Drawing Layer
function renderBackground(style, c1, c2, cSolid, gradType, category) {
  if (style === 'solid') {
    ctx.fillStyle = cSolid;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else if (style === 'gradient') {
    let grad;
    if (gradType === 'radial') {
      grad = ctx.createRadialGradient(
        canvas.width/2, canvas.height * 0.55, 50,
        canvas.width/2, canvas.height * 0.55, canvas.height * 0.7
      );
    } else if (gradType === 'linear-vertical') {
      grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    } else { // linear-diagonal
      grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    }
    
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    // Theme Special Backdrops
    if (category === 'tech') {
      // Tech grid background
      ctx.fillStyle = '#05070c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      const gridGlow = ctx.createRadialGradient(
        canvas.width/2, canvas.height/2, 100,
        canvas.width/2, canvas.height/2, canvas.width
      );
      gridGlow.addColorStop(0, 'rgba(139, 92, 246, 0.15)');
      gridGlow.addColorStop(1, 'rgba(6, 182, 212, 0.02)');
      ctx.fillStyle = gridGlow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw grid lines
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.07)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    } else if (category === 'sports') {
      // Sports carbon dark angle
      ctx.fillStyle = '#111317';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = '#07080a';
      ctx.beginPath();
      ctx.moveTo(0, canvas.height * 0.4);
      ctx.lineTo(canvas.width, canvas.height * 0.2);
      ctx.lineTo(canvas.width, canvas.height);
      ctx.lineTo(0, canvas.height);
      ctx.closePath();
      ctx.fill();
    } else if (category === 'cosmetics') {
      // Soft organic spotlight
      const grad = ctx.createRadialGradient(
        canvas.width/2, canvas.height * 0.5, 0,
        canvas.width/2, canvas.height * 0.5, canvas.height * 0.65
      );
      grad.addColorStop(0, '#fdfaf6');
      grad.addColorStop(0.7, '#f4e7dd');
      grad.addColorStop(1, '#dfcfc1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (category === 'food') {
      // Warm chalk vignette
      const grad = ctx.createRadialGradient(
        canvas.width/2, canvas.height/2, 100,
        canvas.width/2, canvas.height/2, canvas.height * 0.65
      );
      grad.addColorStop(0, '#3e2413');
      grad.addColorStop(1, '#0e0602');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      // Fashion studio backdrop
      ctx.fillStyle = '#f2f0eb';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
}

// Background Halo/Geometric Elements
function renderBackdropShapes(category) {
  ctx.save();
  if (category === 'cosmetics') {
    // Delicate soft warm circle
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height * 0.52, canvas.width * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();
    
    // Thin gold circle border
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height * 0.52, canvas.width * 0.34, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(200, 162, 125, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (category === 'tech') {
    // Digital circle HUD
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, canvas.width * 0.28, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, canvas.width * 0.3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.15)';
    ctx.lineWidth = 3;
    ctx.setLineDash([15, 35]); // Tech dashed outline
    ctx.stroke();
    
    // Glowing tech dots
    ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI / 4) + 0.1;
      const x = canvas.width/2 + Math.cos(angle) * canvas.width * 0.28;
      const y = canvas.height/2 + Math.sin(angle) * canvas.width * 0.28;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (category === 'sports') {
    // Aggressive slanted hazard polygon
    ctx.fillStyle = 'rgba(255, 215, 0, 0.04)';
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.15, 0);
    ctx.lineTo(canvas.width * 0.85, 0);
    ctx.lineTo(canvas.width * 0.7, canvas.height);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();
    ctx.fill();
    
    // Warning strip dashes
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.08)';
    ctx.lineWidth = 12;
    ctx.setLineDash([40, 20]);
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.25, 0);
    ctx.lineTo(canvas.width * 0.95, canvas.height);
    ctx.stroke();
  } else if (category === 'food') {
    // Sunburst / Spotlight halo
    ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height * 0.55, canvas.width * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Floating Foreground Elements
function renderParticles(category) {
  ctx.save();
  if (category === 'cosmetics') {
    // 1. Draw Sparks / Stars
    drawSparkleStar(canvas.width * 0.25, canvas.height * 0.32, 15);
    drawSparkleStar(canvas.width * 0.78, canvas.height * 0.28, 10);
    drawSparkleStar(canvas.width * 0.15, canvas.height * 0.65, 8);
    drawSparkleStar(canvas.width * 0.82, canvas.height * 0.72, 12);
    
    // 2. Draw Soft floating green eucalyptus leaves
    drawLeaf(canvas.width * 0.18, canvas.height * 0.22, 45, 30, -0.4, 'rgba(125, 143, 115, 0.35)');
    drawLeaf(canvas.width * 0.85, canvas.height * 0.45, 55, 38, 0.8, 'rgba(125, 143, 115, 0.25)');
    drawLeaf(canvas.width * 0.22, canvas.height * 0.82, 40, 28, 1.2, 'rgba(125, 143, 115, 0.4)');
  } else if (category === 'tech') {
    // Technical glowing data coordinates
    ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.font = '500 12px monospace';
    ctx.fillText('SYS.LOC // 540.675', canvas.width * 0.08, canvas.height * 0.88);
    ctx.fillText('PWR.ENG // HIGH_EFF', canvas.width * 0.78, canvas.height * 0.88);
    
    // Draw crosshair corners
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.25)';
    ctx.lineWidth = 1.5;
    const size = 15;
    const margin = 40;
    
    // Top-Left corner crosshair
    ctx.beginPath(); ctx.moveTo(margin, margin + size); ctx.lineTo(margin, margin); ctx.lineTo(margin + size, margin); ctx.stroke();
    // Top-Right corner crosshair
    ctx.beginPath(); ctx.moveTo(canvas.width - margin, margin + size); ctx.lineTo(canvas.width - margin, margin); ctx.lineTo(canvas.width - margin - size, margin); ctx.stroke();
    // Bottom-Left
    ctx.beginPath(); ctx.moveTo(margin, canvas.height - margin - size); ctx.lineTo(margin, canvas.height - margin); ctx.lineTo(margin + size, canvas.height - margin); ctx.stroke();
    // Bottom-Right
    ctx.beginPath(); ctx.moveTo(canvas.width - margin, canvas.height - margin - size); ctx.lineTo(canvas.width - margin, canvas.height - margin); ctx.lineTo(canvas.width - margin - size, canvas.height - margin); ctx.stroke();
    
    // Floating glowing neon square nodes
    ctx.fillStyle = 'rgba(6, 182, 212, 0.6)';
    ctx.fillRect(canvas.width * 0.22, canvas.height * 0.28, 6, 6);
    ctx.fillStyle = 'rgba(217, 70, 239, 0.6)';
    ctx.fillRect(canvas.width * 0.75, canvas.height * 0.32, 5, 5);
  } else if (category === 'sports') {
    // Dynamic lightning sparks or slash particles
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
    ctx.lineWidth = 3;
    drawSlashLine(canvas.width * 0.1, canvas.height * 0.3, 120, -0.6);
    drawSlashLine(canvas.width * 0.8, canvas.height * 0.2, 90, -0.6);
    drawSlashLine(canvas.width * 0.85, canvas.height * 0.6, 110, -0.6);
  } else if (category === 'food') {
    // Floating gold coffee bean shapes or sparks
    ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
    ctx.beginPath(); ctx.arc(canvas.width * 0.2, canvas.height * 0.3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(canvas.width * 0.8, canvas.height * 0.25, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(canvas.width * 0.15, canvas.height * 0.75, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Helpers for Drawing Visual FX
function drawSparkleStar(cx, cy, size) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLeaf(x, y, w, h, angle, fillColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fillColor;
  
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w/2, -h/2, w, 0);
  ctx.quadraticCurveTo(w/2, h/2, 0, 0);
  ctx.closePath();
  ctx.fill();
  
  // Center vein line
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.stroke();
  ctx.restore();
}

function drawSlashLine(x, y, length, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, 0);
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------
// TYPOGRAPHY DRAWING ENGINE
// ----------------------------------------------------
function renderTextElements(category) {
  ctx.save();
  
  // Fetch values
  const brand = document.getElementById('text-brand').value.toUpperCase();
  const title = document.getElementById('text-title').value.toUpperCase();
  const tagline = document.getElementById('text-tagline').value;
  const alignment = document.getElementById('text-alignment').value;
  const fontGlobal = document.getElementById('font-select').value;
  
  const colorBrand = document.getElementById('color-brand').value;
  const colorTitle = document.getElementById('color-title').value;
  const colorTagline = document.getElementById('color-tagline').value;
  
  // Draw floating discount badge (Sticker) if text is present
  const badgeText = document.getElementById('text-badge').value;
  if (badgeText.trim() !== '') {
    renderBadgeSticker(badgeText);
  }

  // Draw CTA Action Button if text is present
  const ctaText = document.getElementById('text-cta').value;
  if (ctaText.trim() !== '') {
    renderCTAButton(ctaText);
  }

  // Choose Font Sizing & Typography styles
  let fontTitle = `800 68px '${fontGlobal}', sans-serif`;
  let fontBrand = `600 17px '${fontGlobal}', sans-serif`;
  let fontTagline = `italic 300 20px 'Montserrat', sans-serif`;
  
  if (fontGlobal === 'Playfair Display') {
    fontTitle = `700 72px 'Playfair Display', serif`;
    fontBrand = `italic 500 18px 'Playfair Display', serif`;
    fontTagline = `italic 300 22px 'Playfair Display', serif`;
  } else if (fontGlobal === 'Syncopate') {
    fontTitle = `700 48px 'Syncopate', sans-serif`;
    fontBrand = `700 15px 'Syncopate', sans-serif`;
    fontTagline = `300 17px 'Montserrat', sans-serif`;
  } else if (fontGlobal === 'Oswald') {
    fontTitle = `800 80px 'Oswald', sans-serif`;
    fontBrand = `500 20px 'Oswald', sans-serif`;
    fontTagline = `300 20px 'Montserrat', sans-serif`;
  }

  // Apply default text shadows for visibility
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;
  
  if (category === 'tech') {
    ctx.shadowColor = 'rgba(6, 182, 212, 0.4)';
    ctx.shadowBlur = 15;
  }
  
  // 12. Position & Draw Copy based on Alignment Selector
  if (alignment === 'top-center') {
    // Center Align top
    ctx.textAlign = 'center';
    
    // Brand
    ctx.font = fontBrand;
    ctx.fillStyle = colorBrand;
    ctx.fillText(brand, canvas.width / 2, 130);
    
    // Product Title
    ctx.font = fontTitle;
    ctx.fillStyle = colorTitle;
    ctx.fillText(title, canvas.width / 2, 205);
    
    // Tagline (Wrapped)
    ctx.font = fontTagline;
    ctx.fillStyle = colorTagline;
    drawTextWrapped(ctx, tagline, canvas.width / 2, 255, canvas.width * 0.7, 30);
    
  } else if (alignment === 'bottom-center') {
    // Center Align Bottom
    ctx.textAlign = 'center';
    
    // Tagline (Wrapped at bottom, draw first so it is behind Title conceptually)
    ctx.font = fontTagline;
    ctx.fillStyle = colorTagline;
    const textHeight = drawTextWrapped(ctx, tagline, canvas.width / 2, canvas.height - 180, canvas.width * 0.7, 28);
    
    // Title
    ctx.font = fontTitle;
    ctx.fillStyle = colorTitle;
    ctx.fillText(title, canvas.width / 2, canvas.height - 215);
    
    // Brand
    ctx.font = fontBrand;
    ctx.fillStyle = colorBrand;
    ctx.fillText(brand, canvas.width / 2, canvas.height - 295);
    
  } else if (alignment === 'split-top-bottom') {
    // Brand at the top, Title & Tagline at bottom
    ctx.textAlign = 'center';
    
    // Brand
    ctx.font = fontBrand;
    ctx.fillStyle = colorBrand;
    ctx.fillText(brand, canvas.width / 2, 120);
    
    // Title Bottom
    ctx.font = fontTitle;
    ctx.fillStyle = colorTitle;
    ctx.fillText(title, canvas.width / 2, canvas.height - 200);
    
    // Tagline Bottom
    ctx.font = fontTagline;
    ctx.fillStyle = colorTagline;
    drawTextWrapped(ctx, tagline, canvas.width / 2, canvas.height - 145, canvas.width * 0.7, 28);
    
  } else if (alignment === 'editorial-left') {
    // Left-aligned newspaper/editorial style
    ctx.textAlign = 'left';
    const leftMargin = canvas.width * 0.12;
    
    // Brand
    ctx.font = fontBrand;
    ctx.fillStyle = colorBrand;
    ctx.fillText(brand, leftMargin, 140);
    
    // Product Title
    ctx.font = fontTitle;
    ctx.fillStyle = colorTitle;
    ctx.fillText(title, leftMargin, 215);
    
    // Tagline
    ctx.font = fontTagline;
    ctx.fillStyle = colorTagline;
    drawTextWrapped(ctx, tagline, leftMargin, 270, canvas.width * 0.65, 30);
  }
  
  ctx.restore();
}

// Wrapped Text Helper
function drawTextWrapped(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  const lines = [];
  
  for (let n = 0; n < words.length; n++) {
    let testLine = line + words[n] + ' ';
    let metrics = ctx.measureText(testLine);
    let testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      lines.push(line);
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  lines.push(line);
  
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i].trim(), x, y + (i * lineHeight));
  }
  return lines.length * lineHeight;
}

// Render Promo Stamp/Badge
function renderBadgeSticker(text) {
  ctx.save();
  
  // Custom Positioning of badge sticker: Top right
  const badgeX = canvas.width * 0.82;
  const badgeY = canvas.height * 0.42;
  const badgeRadius = 60;
  
  const bgBadge = document.getElementById('color-badge-bg').value;
  const textBadge = document.getElementById('color-badge-text').value;
  
  // Drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 6;
  
  // Tilt angle slightly for sticker vibe
  ctx.translate(badgeX, badgeY);
  ctx.rotate(-15 * Math.PI / 180);
  
  // Outer circle
  ctx.fillStyle = bgBadge;
  ctx.beginPath();
  ctx.arc(0, 0, badgeRadius, 0, Math.PI * 2);
  ctx.fill();
  
  // Inner dash ring border
  ctx.strokeStyle = textBadge;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, badgeRadius - 6, 0, Math.PI * 2);
  ctx.stroke();
  
  // Text inside badge
  ctx.shadowColor = 'transparent'; // no shadow for badge text
  ctx.fillStyle = textBadge;
  ctx.font = "800 15px 'Montserrat', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Check if multiple words, split to fit
  const words = text.split(' ');
  if (words.length > 1) {
    ctx.fillText(words[0].toUpperCase(), 0, -10);
    ctx.fillText(words.slice(1).join(' ').toUpperCase(), 0, 10);
  } else {
    ctx.fillText(text.toUpperCase(), 0, 0);
  }
  
  ctx.restore();
}

// Render Call-to-action button overlay
function renderCTAButton(text) {
  ctx.save();
  
  // CTA is positioned at bottom center
  const btnX = canvas.width / 2;
  const btnY = canvas.height - 85;
  
  const bgCTA = document.getElementById('color-cta-bg').value;
  const textCTA = document.getElementById('color-cta-text').value;
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  
  ctx.translate(btnX, btnY);
  
  // Compute text width
  ctx.font = "700 16px 'Outfit', sans-serif";
  const textWidth = ctx.measureText(text.toUpperCase()).width;
  const btnW = textWidth + 50;
  const btnH = 46;
  
  // Rounded Box
  ctx.fillStyle = bgCTA;
  ctx.beginPath();
  ctx.roundRect(-btnW/2, -btnH/2, btnW, btnH, 8);
  ctx.fill();
  
  // Arrow icon inside button
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = textCTA;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase() + '  →', 0, 1);
  
  ctx.restore();
}

// Helper colors
function hexToRgba(hex, alpha) {
  hex = hex.replace('#', '');
  let r, g, b;
  if (hex.length === 3) {
    r = parseInt(hex.charAt(0) + hex.charAt(0), 16);
    g = parseInt(hex.charAt(1) + hex.charAt(1), 16);
    b = parseInt(hex.charAt(2) + hex.charAt(2), 16);
  } else {
    r = parseInt(hex.substring(0, 2), 16);
    g = parseInt(hex.substring(2, 4), 16);
    b = parseInt(hex.substring(4, 6), 16);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Export canvas as PNG
function downloadPoster() {
  if (!state.originalImage) {
    alert('Please upload a product photo first.');
    return;
  }
  
  // Re-render poster without helper guide lines
  const guides = document.getElementById('canvas-guides');
  const wasGuidesActive = guides.classList.contains('active');
  guides.classList.remove('active');
  drawPoster();
  
  // Save as file download
  const link = document.createElement('a');
  const timestamp = new Date().toISOString().slice(0, 10);
  const title = document.getElementById('text-title').value || 'product';
  const cleanTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
  
  link.download = `polished-poster-${cleanTitle}-${timestamp}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
  
  // Re-enable guides if they were active
  if (wasGuidesActive) {
    guides.classList.add('active');
  }
}
